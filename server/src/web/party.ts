import express, { type Request } from 'express'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { callerIsPremium } from '../auth/premiumCaller.js'
import { readInitDataFromRequest } from '../auth/resolveAuth.js'

const root = fileURLToPath(new URL('../../web-party/', import.meta.url))
const actions = new Set([
  'create', 'join', 'progress', 'look', 'poll', 'leave', 'ready', 'profile', 'kick',
  'settings', 'transfer', 'start', 'cancel', 'reset', 'rulesReady', 'play', 'finishTrial', 'finishEvent',
])
const publicFile = /^(?:assets\/[\w.-]+\.webp|assets\/fonts\/[\w-]+\.woff2|theme\.css|(?:app|icons|covers|dates|cinema|preview)\.js)$/
const privateFile = /^(?:movies|activities|recipes|cinema-menu|collections|more-films|premieres|scenarios|video-library)\.js$/

async function webPremium(req: Request) {
  if (readInitDataFromRequest(req)) return false
  if (req.method === 'POST' && !req.get('x-csrf-token')?.trim()) return false
  return callerIsPremium(req)
}

// Loaded only on the same-origin WEB service. Paid modules never enter public/ or dist-web.
export function webPartyRouter() {
  const { dispatch } = createRequire(import.meta.url)('../../web-party/show/rooms.cjs')
  const router = express.Router()
  const attempts = new Map<string, number>()
  setInterval(() => attempts.clear(), 60000).unref()
  router.use('/leisure', async (req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff')
    const file = req.path.slice(1)
    if (!['GET','HEAD'].includes(req.method)) return res.sendStatus(405)
    if (!publicFile.test(file) && !privateFile.test(file)) return res.sendStatus(404)
    try {
      if (privateFile.test(file)) {
        res.vary('Cookie').set('Cache-Control', 'private, no-store')
        if (!await webPremium(req)) return res.sendStatus(403)
      } else res.set('Cache-Control', 'no-cache')
      res.sendFile(join(root, 'leisure', file))
    } catch (e) { next(e) }
  })
  router.post('/api/web/ne-po-pravilam', async (req, res, next) => {
    res.set('Cache-Control','private, no-store')
    const origin = req.get('origin')
    const expected = process.env.WEB_PUBLIC_ORIGIN?.trim().replace(/\/$/, '')
    if ((origin && origin !== expected && !['https://','http://'].some(s => s + req.get('host') === origin)) ||
        req.get('sec-fetch-site') === 'cross-site') return res.sendStatus(403)
    const body = req.body
    if (!req.is('application/json') || !body || !actions.has(body.action) ||
        JSON.stringify(body).length > 4096 ||
        !['create','progress'].includes(body.action) && !/^\d{6}$/.test(body.code))
      return res.status(400).json({error:'Проверьте код и данные игрока.'})
    if (['create','join'].includes(body.action) &&
        (body.bot || body.bots || body.data?.bot || body.data?.bots || body.data?.settings?.bots))
      return res.status(400).json({error:'Для игры пригласите участников по коду комнаты.'})
    if (['look','join','create'].includes(body.action)) {
      const ip = req.ip || req.socket.remoteAddress || ''
      const count = (attempts.get(ip) || 0) + 1
      attempts.set(ip, count)
      if (count > 60) return res.status(429).json({error:'Слишком много попыток. Подождите минуту.'})
    }
    try {
      if (body.action === 'create' && !await webPremium(req))
        return res.status(403).json({code:'PREMIUM_REQUIRED', error:'Premium нужен только для создания комнаты.'})
    } catch (e) { return next(e) }
    try {
      res.json(dispatch(body))
    } catch (e) {
      if (e instanceof Error && e.constructor === Error && /^[А-ЯЁа-яё]/.test(e.message)) {
        res.status(400).json({error:e.message})
      } else {
        console.error('[web-show]', e instanceof Error ? e.name : 'error')
        res.status(400).json({error:'Не удалось выполнить действие. Повторите попытку.'})
      }
    }
  })
  router.use('/show', express.static(join(root,'client'), {
    setHeaders(res, path) {
      res.setHeader('X-Robots-Tag','noindex')
      res.setHeader('X-Content-Type-Options','nosniff')
      res.setHeader('Cache-Control','no-cache')
      if (path.endsWith('.png') && !path.includes('/media/')) res.setHeader('Content-Type','image/webp')
    }
  }), (_req, res) => { res.sendStatus(404) })
  return router
}
