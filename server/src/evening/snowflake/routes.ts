import { Router, type Request, type Response } from 'express'
import type { PoolClient } from 'pg'
import { pool } from '../../db.js'
import { callerIsPremium as callerIsPremiumAuth, optionalVerifiedTelegramId } from '../../auth/premiumCaller.js'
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

/**
 * WEB + Mini App Premium gate via resolveAuth (cookies/CSRF or Telegram initData).
 * Guests may join without identity; telegram_id is optional metadata only.
 */
router.post('/:op', async (req: Request, res: Response) => {
  try {
    const op = String(req.params.op ?? '')
    const body = (req.body ?? {}) as SnowflakeBody
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new SnowflakeApiError('Некорректный запрос.')
    }
    if (op === 'create' && !(await callerIsPremiumAuth(req))) {
      throw new SnowflakeApiError('Создать комнату можно только с Premium.', 403)
    }
    const telegramId = await optionalVerifiedTelegramId(req)
    const result = await withTx((client) => handleSnowflake(client, op, body, telegramId))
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
