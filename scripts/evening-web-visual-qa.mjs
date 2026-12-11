#!/usr/bin/env node
/**
 * Visual QA screenshots for WEB evening collection across phone/tablet/desktop viewports.
 * Writes artifacts/evening-web-visual-qa/gallery.html
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium, webkit, firefox } from '@playwright/test'

const BASE = process.env.GNH_E2E_BASE_URL || 'http://127.0.0.1:5173'
const OUT = path.resolve('artifacts/evening-web-visual-qa')
const SECRET = process.env.VITE_WEB_DEV_LOGIN_SECRET || 'local-e2e-dev-secret-not-for-prod'

const VIEWPORTS = [
  { name: 'phone-320x568', width: 320, height: 568 },
  { name: 'phone-375x667', width: 375, height: 667 },
  { name: 'phone-390x844', width: 390, height: 844 },
  { name: 'phone-402x874', width: 402, height: 874 },
  { name: 'phone-430x932', width: 430, height: 932 },
  { name: 'tablet-768x1024', width: 768, height: 1024 },
  { name: 'tablet-1024x768', width: 1024, height: 768 },
  { name: 'laptop-1280x720', width: 1280, height: 720 },
  { name: 'laptop-1366x768', width: 1366, height: 768 },
  { name: 'desktop-1440x900', width: 1440, height: 900 },
  { name: 'desktop-1920x1080', width: 1920, height: 1080 },
]

const ROUTES = [
  { id: 'hub', path: '/evening-under-the-tree', wait: '.evening-collection' },
  { id: 'mystery', path: '/new-year-mystery', wait: '.nym' },
  { id: 'snowflake', path: '/last-snowflake', wait: '.lsf, .lsf-app, .winter-shell, .evening-host__game-root .lsf' },
  { id: 'year-review', path: '/year-review', wait: '.yr' },
]

fs.mkdirSync(OUT, { recursive: true })

async function shoot(browserType, engineName) {
  const browser = await browserType.launch({ headless: true })
  const results = []
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1,
    })
    const page = await context.newPage()
    await page.addInitScript(() => {
      sessionStorage.setItem('gnh_legal_sheet_closed', '1')
    })
    await page.request.post(`${BASE}/api/web/auth/dev-login`, {
      data: { telegramId: 900002, secret: SECRET, displayName: 'Visual QA' },
    })
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 30_000 })
    const later = page.getByRole('button', { name: /Позже/i })
    if (await later.isVisible().catch(() => false)) await later.click()
    for (const route of ROUTES) {
      const file = `${engineName}__${route.id}__${vp.name}.png`
      try {
        await page.goto(`${BASE}${route.path}`, { waitUntil: 'domcontentloaded', timeout: 30_000 })
        const laterAgain = page.getByRole('button', { name: /Позже/i })
        if (await laterAgain.isVisible().catch(() => false)) await laterAgain.click()
        await page.waitForSelector(route.wait, { timeout: 20_000 })
        await page.waitForTimeout(450)
        await page.screenshot({ path: path.join(OUT, file), fullPage: true })
        results.push({ ok: true, file, route: route.id, viewport: vp.name, engine: engineName })
      } catch (error) {
        results.push({
          ok: false,
          file,
          route: route.id,
          viewport: vp.name,
          engine: engineName,
          error: error instanceof Error ? error.message : String(error),
        })
      }
    }
    await context.close()
  }
  await browser.close()
  return results
}

const all = []
all.push(...(await shoot(chromium, 'chromium')))
try {
  all.push(...(await shoot(webkit, 'webkit')))
} catch (e) {
  all.push({ ok: false, file: '-', route: '-', viewport: '-', engine: 'webkit', error: String(e) })
}
try {
  // firefox skipped on this host
// all.push(...(await shoot(firefox, 'firefox')))
} catch (e) {
  all.push({ ok: false, file: '-', route: '-', viewport: '-', engine: 'firefox', error: String(e) })
}

const cards = all
  .filter((r) => r.ok)
  .map(
    (r) => `<figure class="card" data-game="${r.route}" data-device="${r.viewport}" data-engine="${r.engine}">
  <img src="${r.file}" alt="${r.engine} ${r.route} ${r.viewport}" loading="lazy" />
  <figcaption>${r.engine} · ${r.route} · ${r.viewport}</figcaption>
</figure>`,
  )
  .join('\n')

const fails = all.filter((r) => !r.ok)
const html = `<!doctype html>
<html lang="ru">
<meta charset="utf-8" />
<title>Evening WEB visual QA</title>
<style>
  body{font:14px/1.4 system-ui,sans-serif;margin:24px;background:#140f1f;color:#f6eefc}
  h1{font-size:28px} h2{margin-top:28px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px}
  .card{margin:0;background:#241833;border:1px solid #5a3f73;border-radius:14px;overflow:hidden}
  .card img{width:100%;display:block;background:#0c0812}
  figcaption{padding:10px 12px;font-size:12px;color:#e8d7f7}
  .fail{color:#ffb4b4}
  nav a{color:#d7b6ff;margin-right:12px}
</style>
<body>
  <h1>Вечер под ёлкой — WEB visual QA</h1>
  <p>Base: ${BASE}. Captured ${new Date().toISOString()}</p>
  <nav>
    <a href="#hub">Hub</a><a href="#mystery">Mystery</a><a href="#snowflake">Snowflake</a><a href="#year-review">Year review</a>
  </nav>
  ${['hub', 'mystery', 'snowflake', 'year-review']
    .map((g) => {
      const group = all
        .filter((r) => r.ok && r.route === g)
        .map(
          (r) => `<figure class="card"><img src="${r.file}" alt="" loading="lazy" /><figcaption>${r.engine} · ${r.viewport}</figcaption></figure>`,
        )
        .join('\n')
      return `<h2 id="${g}">${g}</h2><div class="grid">${group || '<p class="fail">no shots</p>'}</div>`
    })
    .join('\n')}
  <h2>Failures</h2>
  <ul class="fail">${fails.map((f) => `<li>${f.engine} ${f.route} ${f.viewport}: ${f.error || 'unknown'}</li>`).join('') || '<li>none</li>'}</ul>
</body>`

fs.writeFileSync(path.join(OUT, 'gallery.html'), html)
fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify({ ok: fails.length === 0, total: all.length, fails }, null, 2))
console.log(JSON.stringify({ out: OUT, ok: fails.length === 0, shots: all.filter((r) => r.ok).length, fails: fails.length }, null, 2))
