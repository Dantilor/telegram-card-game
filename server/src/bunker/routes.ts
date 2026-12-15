import { Router, type Request, type Response } from 'express'
import type { PoolClient } from 'pg'
import { pool } from '../db.js'
import { verifyInitData } from '../telegram/verifyInitData.js'
import { getUserPremiumWithDb } from '../premiumStore.js'
import { cleanupExpiredBunkerRooms, Fault, handleBunker } from './pgPlay.js'

const router = Router()

async function withTx<T>(fn: (client: PoolClient) => Promise<T>) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    try {
      await client.query('ROLLBACK')
    } catch {
      // ignore
    }
    throw error
  } finally {
    client.release()
  }
}

async function callerIsPremium(req: Request) {
  const raw = req.headers['x-telegram-init-data']
  const initData = typeof raw === 'string' ? raw.trim() : ''
  if (!initData) return false
  const botToken = process.env.TELEGRAM_BOT_TOKEN ?? process.env.BOT_TOKEN ?? ''
  if (!botToken) return false
  try {
    const parsed = verifyInitData(initData, botToken)
    const status = await getUserPremiumWithDb(parsed.telegram_id)
    return status.premium
  } catch {
    return false
  }
}

async function bunkerHandler(req: Request, res: Response) {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new Fault('Некорректный запрос.')
    }
    if (JSON.stringify(body).length > 8192) {
      throw new Fault('Запрос слишком большой.', 413)
    }
    const param = String(req.params.op ?? '').trim()
    const type =
      param && param !== 'action'
        ? param === 'sync'
          ? String(body.type ?? 'sync')
          : param
        : String(body.type ?? '')
    if (!type) throw new Fault('Неверный запрос.')
    const localOpenCreate =
      process.env.GNH_LOCAL_DATABASE === '1' &&
      process.env.NODE_ENV !== 'production' &&
      process.env.GNH_PRODUCTION !== '1' &&
      process.env.GNH_PRODUCTION !== 'true'
    if (type === 'create' && !localOpenCreate && !(await callerIsPremium(req))) {
      throw new Fault('Создать комнату можно только с Premium.', 403)
    }
    const result = await withTx((client) => handleBunker(client, { ...body, type }))
    res.setHeader('Cache-Control', 'no-store')
    res.status(200).json(result)
  } catch (error) {
    if (error instanceof Fault) {
      const status = Number((error as Fault & { status?: number }).status) || 400
      res.status(status).json({ error: error.message })
      return
    }
    console.error('[bunker]', error)
    res.status(500).json({ error: 'Ошибка сервера' })
  }
}

/** Mini App. Create is Premium. Join/sync/actions free for room members. */
router.post('/', bunkerHandler)
router.post('/:op', bunkerHandler)

let cleanupWarned = false
setInterval(() => {
  void withTx((client) => cleanupExpiredBunkerRooms(client)).catch((error) => {
    const missing =
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === '42P01'
    if (missing && cleanupWarned) return
    cleanupWarned = true
    console.error('[bunker] cleanup', error)
  })
}, 60_000).unref?.()

export default router
