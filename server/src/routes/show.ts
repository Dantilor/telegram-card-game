import { pool } from '../db.js'
import express, { type Request } from 'express'
import { createRequire } from 'node:module'
import { verifyInitData } from '../telegram/verifyInitData.js'

async function canHost(req: Request) {
  const token = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN || ''
  let id: number
  try {
    id = verifyInitData(req.get('x-telegram-init-data') || '', token).telegram_id
  } catch { return false }
  const { getLatestActiveUntil } = await import('../services/subscriptions.js')
  const until = await getLatestActiveUntil(id)
  return until != null && until > new Date()
}

const actions = new Set([
  'create', 'join', 'progress', 'look', 'poll', 'leave', 'ready', 'profile', 'kick',
  'settings', 'transfer', 'start', 'cancel', 'reset', 'rulesReady', 'play', 'finishTrial', 'finishEvent',
])

export function showRouter(checkPremium = canHost, database = pool) {
  const dispatch = createRequire(import.meta.url)('../../ne-po-pravilam/show/rooms.cjs').using(database)
  const router = express.Router()
  const attempts = new Map<string, number>()
  setInterval(() => attempts.clear(), 60000).unref()
  router.post('/', async (req, res, next) => {
    res.set('Cache-Control','private, no-store')
    const body = req.body
    if (!req.is('application/json') || !body || !actions.has(body.action) ||
        JSON.stringify(body).length > 4096 ||
        !['create','progress'].includes(body.action) && !/^\d{6}$/.test(body.code))
      return res.status(400).json({error:'Проверьте код и данные игрока.'})
    if (['create','join','settings'].includes(body.action) &&
        (body.bot || body.bots || body.data?.bot || body.data?.bots || body.data?.settings?.bots))
      return res.status(400).json({error:'Для игры пригласите участников по коду комнаты.'})
    if (['look','join','create'].includes(body.action)) {
      const ip = req.ip || req.socket.remoteAddress || ''
      const count = (attempts.get(ip) || 0) + 1
      attempts.set(ip, count)
      if (count > 60) return res.status(429).json({error:'Слишком много попыток. Подождите минуту.'})
    }
    try {
      if (body.action === 'create' && !await checkPremium(req))
        return res.status(403).json({code:'PREMIUM_REQUIRED', error:'Premium нужен только для создания комнаты.'})
    } catch (e) { return next(e) }
    try {
      res.json(await dispatch(body))
    } catch (e) {
      if (e instanceof Error && e.constructor === Error && /^[А-ЯЁа-яё]/.test(e.message)) {
        res.status(400).json({error:e.message, ...(e.message.startsWith('Комната не найдена') ? {code:'ROOM_GONE'} : {})})
      } else {
        console.error('[mini-show]', e instanceof Error ? e.name : 'error')
        res.status(503).json({error:'Связь с комнатой временно недоступна. Повторите попытку.'})
      }
    }
  })
  return router
}
