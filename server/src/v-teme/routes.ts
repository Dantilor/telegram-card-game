import { Router, type Request, type Response } from 'express'
import type { PoolClient } from 'pg'
import { pool } from '../db.js'
import { verifyInitData } from '../telegram/verifyInitData.js'
import { getUserPremiumWithDb } from '../premiumStore.js'
import {
  cleanupStaleVTemePlayers,
  handleVTeme,
  VTemeApiError,
  type VTemeBody,
} from './engine.js'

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

function bearerToken(req: Request) {
  const header = String(req.headers.authorization ?? '')
  return header.startsWith('Bearer ') ? header.slice('Bearer '.length) : ''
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

/** Optional verified telegram id — never from body. Guests may be anonymous. */
async function optionalVerifiedTelegramId(req: Request): Promise<number | null> {
  const raw = req.headers['x-telegram-init-data']
  const initData = typeof raw === 'string' ? raw.trim() : ''
  if (!initData) return null
  const botToken = process.env.TELEGRAM_BOT_TOKEN ?? process.env.BOT_TOKEN ?? ''
  if (!botToken) return null
  try {
    const parsed = verifyInitData(initData, botToken)
    return parsed.telegram_id ?? null
  } catch {
    return null
  }
}

/**
 * Mini App. Create is Premium (Telegram initData). Join is free.
 * Player token travels in the JSON body; guests may be anonymous.
 */
router.post('/:op', async (req: Request, res: Response) => {
  try {
    const op = String(req.params.op ?? '')
    const body = (req.body ?? {}) as VTemeBody
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new VTemeApiError('Некорректный запрос.')
    }
    if (JSON.stringify(body).length > 4096) {
      throw new VTemeApiError('Запрос слишком большой.', 413)
    }
    if (op === 'create' && !(await callerIsPremium(req))) {
      throw new VTemeApiError('Создать комнату можно только с Premium.', 403)
    }
    const token = typeof body.token === 'string' && body.token ? body.token : bearerToken(req)
    const telegramId = await optionalVerifiedTelegramId(req)
    const result = await withTx((client) => handleVTeme(client, op, { ...body, token }, telegramId))
    res.setHeader('Cache-Control', 'no-store')
    res.status(200).json(result)
  } catch (error) {
    if (error instanceof VTemeApiError) {
      res.status(error.status).json({ error: error.message })
      return
    }
    console.error('[vteme]', error)
    res.status(500).json({ error: 'Ошибка сервера' })
  }
})

let cleanupWarned = false
setInterval(() => {
  void withTx((client) => cleanupStaleVTemePlayers(client)).catch((error) => {
    const missing =
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === '42P01'
    if (missing && cleanupWarned) return
    cleanupWarned = true
    console.error('[vteme] cleanup', error)
  })
}, 60_000).unref?.()

export default router
