#!/usr/bin/env node
/**
 * Visual QA screenshots for WEB evening collection across phone/tablet/desktop viewports.
 * Writes artifacts/evening-web-visual-qa/gallery.html (mobile / tablet / desktop sections).
 */
import fs from 'node:fs'
import path from 'node:path'
import { chromium, webkit } from '@playwright/test'

const BASE = process.env.GNH_E2E_BASE_URL || 'http://127.0.0.1:5173'
const OUT = path.resolve('artifacts/evening-web-visual-qa')
const DOCS = path.resolve('docs/qa/evening-web-visual')
const SECRET = process.env.VITE_WEB_DEV_LOGIN_SECRET || 'local-e2e-dev-secret-not-for-prod'

const VIEWPORTS = [
  { name: 'phone-320x568', width: 320, height: 568, band: 'mobile' },
  { name: 'phone-375x667', width: 375, height: 667, band: 'mobile' },
  { name: 'phone-390x844', width: 390, height: 844, band: 'mobile' },
  { name: 'phone-402x874', width: 402, height: 874, band: 'mobile' },
  { name: 'phone-430x932', width: 430, height: 932, band: 'mobile' },
  { name: 'tablet-768x1024', width: 768, height: 1024, band: 'tablet' },
  { name: 'tablet-1024x768', width: 1024, height: 768, band: 'tablet' },
  { name: 'laptop-1280x720', width: 1280, height: 720, band: 'desktop' },
  { name: 'laptop-1366x768', width: 1366, height: 768, band: 'desktop' },
  { name: 'desktop-1440x900', width: 1440, height: 900, band: 'desktop' },
  { name: 'desktop-1920x1080', width: 1920, height: 1080, band: 'desktop' },
]

const ROUTES = [
  { id: 'hub', path: '/evening-under-the-tree', wait: '.evening-collection' },
  { id: 'hub-sound-off', path: '/evening-under-the-tree', wait: '.evening-collection__sound', action: 'mute-sound' },
  { id: 'mystery', path: '/new-year-mystery', wait: '.nym' },
  { id: 'snowflake', path: '/last-snowflake', wait: '.lsf' },
  { id: 'year-review', path: '/year-review', wait: '.yr' },
  {
    id: 'year-review-next',
    path: '/year-review#/year-review/friends/15',
    wait: '.yr-next, .yr-primary',
  },
  { id: 'catalog-cover', path: '/games', wait: 'a.hero-game-card[href="/evening-under-the-tree"]' },
]

fs.mkdirSync(OUT, { recursive: true })

async function dismissOverlays(page) {
  for (let i = 0; i < 3; i++) {
    let closed = false
    for (const name of [/Позже/i, /Понятно/i, /Отказаться/i]) {
      const btn = page.getByRole('button', { name })
      if (await btn.first().isVisible().catch(() => false)) {
        await btn.first().click({ force: true }).catch(() => {})
        closed = true
        await page.waitForTimeout(120)
      }
    }
    const link = page.getByText(/Позже/i).first()
    if (await link.isVisible().catch(() => false)) {
      await link.click({ force: true }).catch(() => {})
      closed = true
    }
    if (!closed) break
  }
}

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
      localStorage.setItem('gnh_web_install_banner_dismissed', '1')
    })
    await page.request
      .post(`${BASE}/api/web/auth/dev-login`, {
        data: { telegramId: 900002, secret: SECRET, displayName: 'Visual QA' },
      })
      .catch(() => {})
    await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded', timeout: 30_000 })
    await dismissOverlays(page)
    for (const route of ROUTES) {
      const file = `${engineName}__${route.id}__${vp.name}.png`
      try {
        await page.goto(`${BASE}${route.path}`, { waitUntil: 'domcontentloaded', timeout: 30_000 })
        await dismissOverlays(page)
        await page.waitForSelector(route.wait, { timeout: 20_000 })
        if (route.action === 'mute-sound') {
          const sound = page.locator('.evening-collection__sound')
          const pressed = await sound.getAttribute('aria-pressed')
          if (pressed === 'true') await sound.click().catch(() => {})
          await page.waitForTimeout(200)
        }
        if (route.id === 'year-review') {
          const cover = page.locator('.yr-cover-cta, a.yr-feature').first()
          if (await cover.isVisible().catch(() => false)) {
            await cover.click().catch(() => {})
            await page.waitForTimeout(350)
          }
        }
        if (route.id === 'year-review-next') {
          await page.evaluate(() => {
            window.location.hash = '#/year-review/friends/15'
          })
          await page.waitForSelector('.yr-next, [data-premium-next]', { timeout: 10_000 })
          await page.waitForTimeout(300)
        }
        if (route.id === 'catalog-cover') {
          const card = page.locator(route.wait)
          await card.scrollIntoViewIfNeeded()
          await page.waitForTimeout(300)
          await card.screenshot({ path: path.join(OUT, file) })
        } else {
          await page.waitForTimeout(450)
          await page.screenshot({ path: path.join(OUT, file), fullPage: true })
        }
        results.push({
          ok: true,
          file,
          route: route.id,
          viewport: vp.name,
          band: vp.band,
          engine: engineName,
        })
      } catch (error) {
        results.push({
          ok: false,
          file,
          route: route.id,
          viewport: vp.name,
          band: vp.band,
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
  all.push({
    ok: false,
    file: '-',
    route: '-',
    viewport: '-',
    band: '-',
    engine: 'webkit',
    error: String(e),
  })
}

const fails = all.filter((r) => !r.ok)
const bands = ['mobile', 'tablet', 'desktop']
const games = [
  'hub',
  'hub-sound-off',
  'mystery',
  'snowflake',
  'year-review',
  'year-review-next',
  'catalog-cover',
]

const sections = bands
  .map((band) => {
    const gameBlocks = games
      .map((g) => {
        const group = all
          .filter((r) => r.ok && r.band === band && r.route === g)
          .map(
            (r) =>
              `<figure class="card" data-game="${r.route}" data-device="${r.viewport}" data-engine="${r.engine}">
  <img src="${r.file}" alt="${r.engine} ${r.route} ${r.viewport}" loading="lazy" />
  <figcaption>${r.engine} · ${r.viewport}</figcaption>
</figure>`,
          )
          .join('\n')
        return `<h3 id="${band}-${g}">${g}</h3><div class="grid">${group || '<p class="fail">no shots</p>'}</div>`
      })
      .join('\n')
    return `<h2 id="${band}">${band}</h2>\n${gameBlocks}`
  })
  .join('\n')

const html = `<!doctype html>
<html lang="ru">
<meta charset="utf-8" />
<title>Evening WEB visual QA</title>
<style>
  body{font:14px/1.4 system-ui,sans-serif;margin:24px;background:#140f1f;color:#f6eefc}
  h1{font-size:28px} h2{margin-top:36px;border-bottom:1px solid #5a3f73;padding-bottom:8px}
  h3{margin-top:20px;color:#e8d7f7}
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
  <p>Compared against Mini App tip <code>2b5d4fc</code>. Isolation: EveningWebIsolation.css + immersive paths.</p>
  <nav>
    <a href="#mobile">Mobile</a><a href="#tablet">Tablet</a><a href="#desktop">Desktop</a>
  </nav>
  ${sections}
  <h2>Failures</h2>
  <ul class="fail">${fails.map((f) => `<li>${f.engine} ${f.route} ${f.viewport}: ${f.error || 'unknown'}</li>`).join('') || '<li>none</li>'}</ul>
</body>`

fs.writeFileSync(path.join(OUT, 'gallery.html'), html)
fs.writeFileSync(
  path.join(OUT, 'summary.json'),
  JSON.stringify({ ok: fails.length === 0, total: all.length, fails }, null, 2),
)

fs.mkdirSync(DOCS, { recursive: true })
fs.mkdirSync(path.join(DOCS, 'shots'), { recursive: true })
for (const r of all.filter((x) => x.ok)) {
  fs.copyFileSync(path.join(OUT, r.file), path.join(DOCS, 'shots', r.file))
}
fs.writeFileSync(path.join(DOCS, 'gallery.html'), html.replaceAll('src="', 'src="shots/'))
fs.writeFileSync(
  path.join(DOCS, 'summary.json'),
  JSON.stringify({ ok: fails.length === 0, total: all.length, fails }, null, 2),
)

console.log(
  JSON.stringify(
    { out: OUT, docs: DOCS, ok: fails.length === 0, shots: all.filter((r) => r.ok).length, fails: fails.length },
    null,
    2,
  ),
)
