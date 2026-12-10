#!/usr/bin/env node
/**
 * Read-only live integrity check for production Mini App on Yandex Object Storage.
 * Does not upload, delete, or mutate anything.
 *
 * Env:
 *   MINIAPP_WEBSITE_URL (default: production Yandex website)
 *   EXPECT_SOURCE_COMMIT (optional short/full sha)
 */
import {
  MINIAPP_PROD_API_ORIGIN,
  MINIAPP_PROD_STATIC_URL,
} from '../miniapp-production-config.mjs'

const website = String(process.env.MINIAPP_WEBSITE_URL || MINIAPP_PROD_STATIC_URL).replace(/\/?$/, '/')
const expectCommit = String(process.env.EXPECT_SOURCE_COMMIT || '').trim()

function fail(msg) {
  console.error('[yc-os-verify] FAIL:', msg)
  process.exit(1)
}

async function get(url) {
  const res = await fetch(url, {
    redirect: 'follow',
    headers: { 'User-Agent': 'gnh-yc-os-verify/1.0', Accept: '*/*' },
  })
  const text = await res.text()
  return {
    ok: res.ok,
    status: res.status,
    headers: Object.fromEntries(res.headers.entries()),
    text,
  }
}

async function getWithRetries(url, attempts = 4) {
  let lastErr = null
  for (let i = 0; i < attempts; i += 1) {
    try {
      const res = await get(url)
      if (res.status) return res
      lastErr = new Error(`HTTP ${res.status}`)
    } catch (err) {
      lastErr = err
    }
    await new Promise((r) => setTimeout(r, 400 * (i + 1)))
  }
  throw lastErr ?? new Error(`fetch failed for ${url}`)
}

const htmlRes = await getWithRetries(website)
if (!htmlRes.ok) fail(`index.html HTTP ${htmlRes.status}`)
const html = htmlRes.text
if (!/<html/i.test(html)) fail('index.html is not HTML')
if (/selcdn\.net/i.test(html)) fail('live HTML still references Selectel CDN')
if (/\/telegram-card-game\/assets\//.test(html)) fail('live HTML still uses GitHub Pages base path')

const jsMatch = html.match(/src="(\/assets\/index-[^"]+\.js)"/)
const cssMatch = html.match(/href="(\/assets\/index-[^"]+\.css)"/)
if (!jsMatch) fail('missing entry JS in HTML')
if (!cssMatch) fail('missing entry CSS in HTML')

const jsUrl = new URL(jsMatch[1], website).href
const cssUrl = new URL(cssMatch[1], website).href
const [jsRes, cssRes] = await Promise.all([getWithRetries(jsUrl), getWithRetries(cssUrl)])
if (!jsRes.ok) fail(`entry JS HTTP ${jsRes.status}`)
if (!cssRes.ok) fail(`entry CSS HTTP ${cssRes.status}`)
if (!jsRes.text.includes(MINIAPP_PROD_API_ORIGIN)) {
  fail(`entry JS missing production API origin ${MINIAPP_PROD_API_ORIGIN}`)
}

let deployInfo = null
try {
  const infoRes = await getWithRetries(new URL('deployment-info.json', website).href)
  if (infoRes.ok) {
    try {
      deployInfo = JSON.parse(infoRes.text)
    } catch {
      fail('deployment-info.json is not valid JSON')
    }
    if (expectCommit && deployInfo?.source_commit) {
      const a = String(deployInfo.source_commit)
      if (!(a === expectCommit || a.startsWith(expectCommit) || expectCommit.startsWith(a))) {
        fail(`source_commit mismatch: live=${a} expected=${expectCommit}`)
      }
    }
  }
} catch (err) {
  console.warn('[yc-os-verify] deployment-info.json unreachable:', err instanceof Error ? err.message : err)
}

let apiHealthStatus = null
try {
  const apiHealth = await getWithRetries(`${MINIAPP_PROD_API_ORIGIN}/api/health`, 5)
  apiHealthStatus = apiHealth.status
  if (!apiHealth.ok) {
    console.warn(`[yc-os-verify] API /api/health HTTP ${apiHealth.status} (static checks still OK)`)
  }
} catch (err) {
  console.warn(
    '[yc-os-verify] API health flaky/unreachable (static checks still OK):',
    err instanceof Error ? err.message : err
  )
}

console.log('[yc-os-verify] OK', {
  website,
  entryJs: jsMatch[1],
  entryCss: cssMatch[1],
  deploymentInfo: deployInfo,
  api: MINIAPP_PROD_API_ORIGIN,
  apiHealthStatus,
})
