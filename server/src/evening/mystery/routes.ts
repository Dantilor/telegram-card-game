import { Router, type Request, type Response } from 'express'
import type { PoolClient } from 'pg'
import { pool } from '../../db.js'
import { callerIsPremium as callerIsPremiumAuth, optionalVerifiedTelegramId } from '../../auth/premiumCaller.js'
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

/**
 * WEB + Mini App Premium gate via resolveAuth (cookies/CSRF or Telegram initData).
 * Guests may join without identity; telegram_id is optional metadata only.
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as MysteryBody
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw new MysteryApiError('Неверный формат запроса.')
    }
    if (body.action === 'create' && !(await callerIsPremiumAuth(req))) {
      throw new MysteryApiError('Создать комнату можно только с Premium.', 403)
    }
    const telegramId = await optionalVerifiedTelegramId(req)
    const result = await withTx((client) => handleMystery(client, body, telegramId))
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
