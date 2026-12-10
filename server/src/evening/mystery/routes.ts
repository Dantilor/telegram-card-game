import { Router, type Request, type Response } from 'express'
import type { PoolClient } from 'pg'
import { pool } from '../../db.js'
import { getUserPremiumWithDb } from '../../premiumStore.js'
import { verifyInitData } from '../../telegram/verifyInitData.js'
import { cleanupMysteryRooms, handleMystery, MysteryApiError, type MysteryBody } from './engine.js'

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
      // ignore rollback errors
    }
    throw error
  } finally {
    client.release()
  }
}

function telegramIdFrom(req: Request): number | null {
  const raw = req.headers['x-telegram-init-data']
  const initData = typeof raw === 'string' ? raw.trim() : ''
  if (!initData) return null
  const botToken = process.env.TELEGRAM_BOT_TOKEN ?? process.env.BOT_TOKEN ?? ''
  if (!botToken) return null
  try {
    const parsed = verifyInitData(initData, botToken)
    return parsed.telegram_id
  } catch {
    return null
  }
}

function eveningQaBypass(req: Request) {
  // Local/test Playwright only: hybrid proxy hits API on loopback with QA header.
  // Never treat this as a production Premium grant.
  if (req.headers['x-gnh-evening-qa'] !== '1') return false
  const ip = String(req.socket.remoteAddress || '')
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1'
}

async function callerIsPremium(req: Request) {
  if (eveningQaBypass(req)) return true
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

router.post('/', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as MysteryBody
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new MysteryApiError('Неверный формат запроса.')
    }
    if (body.action === 'create' && !(await callerIsPremium(req))) {
      throw new MysteryApiError('Создать комнату можно только с Premium.', 403)
    }
    const result = await withTx((client) => handleMystery(client, body, telegramIdFrom(req)))
    res.setHeader('Cache-Control', 'no-store')
    res.status(200).json(result)
  } catch (error) {
    if (error instanceof MysteryApiError) {
      res.status(error.status).json({ error: error.message })
      return
    }
    console.error('[nym]', error)
    res.status(500).json({ error: 'Ошибка сервера.' })
  }
})

setInterval(() => {
  void withTx((client) => cleanupMysteryRooms(client)).catch((error) => {
    console.error('[nym] cleanup', error)
  })
}, 60_000).unref?.()

export default router
