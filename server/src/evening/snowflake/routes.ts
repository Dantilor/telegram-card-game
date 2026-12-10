import { Router, type Request, type Response } from 'express'
import type { PoolClient } from 'pg'
import { pool } from '../../db.js'
import { getUserPremiumWithDb } from '../../premiumStore.js'
import { verifyInitData } from '../../telegram/verifyInitData.js'
import {
  cleanupSnowflakeRooms,
  handleSnowflake,
  SnowflakeApiError,
  tickDueSnowflakeRounds,
  type SnowflakeBody,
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

function telegramIdFrom(req: Request): number | null {
  const raw = req.headers['x-telegram-init-data']
  const initData = typeof raw === 'string' ? raw.trim() : ''
  if (!initData) return null
  const botToken = process.env.TELEGRAM_BOT_TOKEN ?? process.env.BOT_TOKEN ?? ''
  if (!botToken) return null
  try {
    return verifyInitData(initData, botToken).telegram_id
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

router.post('/:op', async (req: Request, res: Response) => {
  try {
    const op = String(req.params.op ?? '')
    const body = (req.body ?? {}) as SnowflakeBody
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new SnowflakeApiError('Некорректный запрос.')
    }
    if (op === 'create' && !(await callerIsPremium(req))) {
      throw new SnowflakeApiError('Создать комнату можно только с Premium.', 403)
    }
    const result = await withTx((client) => handleSnowflake(client, op, body, telegramIdFrom(req)))
    res.setHeader('Cache-Control', 'no-store')
    res.status(200).json(result)
  } catch (error) {
    if (error instanceof SnowflakeApiError) {
      res.status(error.status).json({ error: error.message })
      return
    }
    console.error('[lsf]', error)
    res.status(500).json({ error: 'Ошибка сервера.' })
  }
})

setInterval(() => {
  void withTx(async (client) => {
    await tickDueSnowflakeRounds(client)
    await cleanupSnowflakeRooms(client)
  }).catch((error) => console.error('[lsf] tick', error))
}, 1000).unref?.()

export default router
