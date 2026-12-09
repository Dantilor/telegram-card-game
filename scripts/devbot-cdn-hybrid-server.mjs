#!/usr/bin/env node
/**
 * Local hybrid origin+CDN simulator for DevBot QA (no production publish).
 *
 * - Document origin: http://127.0.0.1:ORIGIN_PORT/
 * - Fake CDN prefix: /__cdn__  → same files as /assets
 * - HTML: Selectel host rewritten to PUBLIC_ORIGIN/__cdn__ (or local origin)
 * - ?gnh_cdn_fail=1 or CDN_FAIL=1 → /__cdn__ returns 503 (exercises fallback)
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const ORIGIN_PORT = Number(process.env.ORIGIN_PORT || 4191)
const SELECTEL = 'https://aa4ae2ad-c230-42fc-955e-6af1d74ed427.selcdn.net'
const PUBLIC_ORIGIN = String(process.env.PUBLIC_ORIGIN || `http://127.0.0.1:${ORIGIN_PORT}`).replace(/\/$/, '')
const CDN_FAIL = process.env.CDN_FAIL === '1'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json',
}

function send(res, code, body, headers = {}) {
  res.writeHead(code, {
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    ...headers,
  })
  res.end(body)
}

function readFile(rel) {
  const fp = path.join(dist, rel)
  if (!fp.startsWith(dist) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) return null
  return fs.readFileSync(fp)
}

function cookies(req) {
  const raw = req.headers.cookie || ''
  return Object.fromEntries(
    raw
      .split(';')
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => {
        const i = p.indexOf('=')
        return i === -1 ? [p, ''] : [p.slice(0, i), decodeURIComponent(p.slice(i + 1))]
      }),
  )
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${ORIGIN_PORT}`)
  let pathname = decodeURIComponent(url.pathname)
  const jar = cookies(req)
  const forceFail =
    CDN_FAIL || url.searchParams.get('gnh_cdn_fail') === '1' || jar.gnh_cdn_fail === '1'

  if (pathname === '/__cdn_status') {
    return send(res, 200, JSON.stringify({ cdnFail: forceFail, publicOrigin: PUBLIC_ORIGIN }), {
      'Content-Type': 'application/json',
    })
  }

  // Fake CDN namespace
  if (pathname.startsWith('/__cdn__/')) {
    if (forceFail) return send(res, 503, 'cdn_simulated_down')
    pathname = pathname.slice('/__cdn__'.length) // /assets/...
  }

  // Evening games → local GNH API (Postgres). Legacy in-memory ports remain as fallback paths.
  const eveningApi =
    pathname === '/api/games/new-year-mystery' ||
    pathname.startsWith('/api/games/new-year-mystery/') ||
    pathname === '/api/games/last-snowflake' ||
    pathname.startsWith('/api/games/last-snowflake/')
  const eveningLegacy =
    pathname.startsWith('/__evening/mystery') || pathname.startsWith('/__evening/snowflake')
  if (eveningApi || eveningLegacy) {
    let target
    if (eveningApi) {
      const apiPort = Number(process.env.EVENING_API_PORT || process.env.PORT || 3707)
      target = `http://127.0.0.1:${apiPort}${pathname}${url.search}`
    } else {
      const mystery = pathname.startsWith('/__evening/mystery')
      const upstreamPort = mystery ? Number(process.env.MYSTERY_PORT || 45171) : Number(process.env.SNOWFLAKE_PORT || 45172)
      const prefix = mystery ? '/__evening/mystery' : '/__evening/snowflake'
      const upstreamPath = pathname.slice(prefix.length) || '/'
      target = `http://127.0.0.1:${upstreamPort}${upstreamPath}${url.search}`
    }
    if (req.method === 'OPTIONS') {
      return send(res, 204, '', {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, X-Telegram-Init-Data',
      })
    }
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', async () => {
      try {
        const body = Buffer.concat(chunks)
        const headers = { Accept: req.headers.accept || 'application/json' }
        if (req.headers['content-type']) headers['Content-Type'] = req.headers['content-type']
        if (req.headers['x-telegram-init-data']) {
          headers['X-Telegram-Init-Data'] = req.headers['x-telegram-init-data']
        }
        const upstream = await fetch(target, { method: req.method, headers, body: body.length ? body : undefined })
        const buf = Buffer.from(await upstream.arrayBuffer())
        const outHeaders = {
          'Content-Type': upstream.headers.get('content-type') || 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store',
        }
        res.writeHead(upstream.status, outHeaders)
        res.end(buf)
      } catch (err) {
        send(res, 502, JSON.stringify({ error: 'evening_upstream_down', detail: String(err?.message || err) }), {
          'Content-Type': 'application/json',
        })
      }
    })
    return
  }

  if (pathname === '/' || pathname === '') pathname = '/index.html'

  const buf = readFile(pathname.slice(1))
  if (!buf) return send(res, 404, 'not_found')

  const ext = path.extname(pathname)
  const extraHeaders = {}
  if (pathname === '/index.html' && url.searchParams.get('gnh_cdn_fail') === '1') {
    extraHeaders['Set-Cookie'] = 'gnh_cdn_fail=1; Path=/; SameSite=Lax'
  }
  if (pathname === '/index.html' && url.searchParams.get('gnh_cdn_fail') === '0') {
    extraHeaders['Set-Cookie'] = 'gnh_cdn_fail=; Path=/; Max-Age=0; SameSite=Lax'
  }

  if (ext === '.html' || ext === '.js' || ext === '.css') {
    let text = buf.toString('utf8')
    // Same-origin relative CDN prefix: works on 127.0.0.1 and on ngrok host.
    // Absolute PUBLIC_ORIGIN broke local CSS when HTML pointed at ngrok from localhost.
    const cdnPublic = '/__cdn__'
    text = text.split(SELECTEL).join(cdnPublic)
    // helper default empty → bake public fake CDN
    text = text.replace(
      /window\.__GNH_ASSET_CDN\s*=\s*[^;]+;/,
      `window.__GNH_ASSET_CDN = ${JSON.stringify(cdnPublic)};`,
    )
    return send(res, 200, text, { 'Content-Type': types[ext], ...extraHeaders })
  }

  return send(res, 200, buf, { 'Content-Type': types[ext] || 'application/octet-stream', ...extraHeaders })
})

server.listen(ORIGIN_PORT, '0.0.0.0', () => {
  console.log(
    JSON.stringify({
      ok: true,
      origin: `http://127.0.0.1:${ORIGIN_PORT}/`,
      publicOrigin: PUBLIC_ORIGIN,
      fakeCdnPrefix: '/__cdn__',
      cdnFail: CDN_FAIL,
      dist,
    }),
  )
})
