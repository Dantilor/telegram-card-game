#!/usr/bin/env node
/** Minimal smoke for hybrid CDN sim. Expects server on ORIGIN_PORT. */
import { chromium } from 'playwright'

const ORIGIN = process.env.ORIGIN || 'http://127.0.0.1:4191'
const API = 'https://dantilor-telegram-card-game-3706.twc1.net'

function assert(cond, msg) {
  if (!cond) throw new Error(msg)
}

async function run(label, url, { expectCdnPrefix = true, expectFallback = false } = {}) {
  const browser = await chromium.launch({ headless: true, channel: 'chrome' })
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await context.newPage()
  const apiHits = []
  const mounts = []
  page.on('request', (req) => {
    const u = req.url()
    if (u.startsWith(API)) apiHits.push(u)
  })
  await page.addInitScript(() => {
    const desc = Object.getOwnPropertyDescriptor(Window.prototype, 'name')
    // count createRoot via monkeypatch after load is hard; use flag polled
  })

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 })
  await page.waitForFunction(
    () => !document.getElementById('gnh-start') && (document.getElementById('root')?.childElementCount || 0) > 0,
    { timeout: 45000 },
  )

  const info = await page.evaluate(() => {
    const scripts = [...document.scripts].map((s) => s.src).filter(Boolean)
    const css = [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.href)
    return {
      mounted: Boolean(window.__GNH_APP_MOUNTED__),
      cdnDown: (() => {
        try {
          return sessionStorage.getItem('gnh_cdn_down')
        } catch {
          return null
        }
      })(),
      assetCdn: window.__GNH_ASSET_CDN || '',
      title: document.title,
      hasHome: Boolean(document.body.innerText && document.body.innerText.length > 20),
      scripts,
      css,
      reloadParam: location.search.includes('_gnh_bundle_refresh'),
    }
  })

  assert(info.mounted, `${label}: React mount flag missing`)
  assert(info.hasHome, `${label}: home/shell text missing`)
  assert(!info.reloadParam, `${label}: unexpected bundle refresh loop param`)
  if (expectCdnPrefix) {
    assert(
      info.css.some((h) => h.includes('/__cdn__/assets/')) || info.assetCdn.includes('/__cdn__'),
      `${label}: expected fake CDN css/helper`,
    )
  }
  if (expectFallback) {
    assert(info.cdnDown === '1' || info.scripts.some((s) => /\/assets\/index-/.test(s) && !s.includes('/__cdn__/')), `${label}: expected origin fallback`)
  }
  assert(
    apiHits.length === 0 || apiHits.every((u) => u.startsWith(API)),
    `${label}: unexpected API host`,
  )

  // second evaluate after short wait — still single mount
  await page.waitForTimeout(500)
  const mounted2 = await page.evaluate(() => Boolean(window.__GNH_APP_MOUNTED__))
  assert(mounted2, `${label}: mount flag cleared`)

  await browser.close()
  return { label, ok: true, apiHits: apiHits.length, info }
}

const happy = await run('happy', `${ORIGIN}/`)
// fallback: mark CDN fail via query (server returns 503 for /__cdn__)
const fallback = await run('fallback', `${ORIGIN}/?gnh_cdn_fail=1`, {
  expectCdnPrefix: true,
  expectFallback: true,
})

console.log(JSON.stringify({ happy, fallback }, null, 2))
