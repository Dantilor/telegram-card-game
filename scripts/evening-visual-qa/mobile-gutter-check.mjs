/**
 * Mobile gutter / overflow check for «Вечер под ёлкой» screens.
 * Usage: node scripts/evening-visual-qa/mobile-gutter-check.mjs
 */
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const ORIGIN = process.env.ORIGIN || 'http://127.0.0.1:4177'
const OUT = path.resolve('qa-artifacts/evening-visual-qa/screenshots')
const WIDTHS = [320, 360, 375, 390, 414, 430]
const HEIGHT = 844

fs.mkdirSync(OUT, { recursive: true })

async function measureOverflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement
    const body = document.body
    const scrollW = Math.max(doc.scrollWidth, body.scrollWidth)
    const clientW = doc.clientWidth
    const offenders = []
    for (const el of document.querySelectorAll('*')) {
      const r = el.getBoundingClientRect()
      if (r.width < 1 || r.height < 1) continue
      if (r.left < -1 || r.right > clientW + 1) {
        const cls = (el.className && String(el.className).slice?.(0, 80)) || el.tagName
        offenders.push({
          cls,
          left: Math.round(r.left),
          right: Math.round(r.right),
          w: Math.round(r.width),
        })
        if (offenders.length >= 8) break
      }
    }
    const yr = document.querySelector('.yr-question, .yr-play, .evening-collection__card')
    let edgeGap = null
    if (yr) {
      const r = yr.getBoundingClientRect()
      edgeGap = { left: Math.round(r.left), right: Math.round(clientW - r.right) }
    }
    const title = document.querySelector('.yr-play-title')
    let titleClip = null
    if (title) {
      const r = title.getBoundingClientRect()
      titleClip = {
        left: Math.round(r.left),
        text: title.textContent?.trim() || '',
        overflow: title.scrollWidth > title.clientWidth + 1,
      }
    }
    return {
      clientW,
      scrollW,
      overflowX: scrollW > clientW + 1,
      edgeGap,
      titleClip,
      offenders,
    }
  })
}

async function shot(page, name) {
  const file = path.join(OUT, name)
  await page.screenshot({ path: file, fullPage: false })
  return file
}

async function openYearPlay(page) {
  await page.goto(`${ORIGIN}/#/year-review`, { waitUntil: 'domcontentloaded', timeout: 30000 })
  await page.waitForSelector('.evening-host', { timeout: 15000 })
  // Wait for Year Review mount
  await page.waitForFunction(() => Boolean(window.YearReview), { timeout: 20000 }).catch(() => {})
  await page.waitForTimeout(600)
  // Click first deck if on categories, or navigate hash
  const deck = page.locator('.yr-deck').first()
  if (await deck.count()) {
    await deck.click()
  } else {
    await page.goto(`${ORIGIN}/#/year-review/friends/1`, { waitUntil: 'domcontentloaded' })
  }
  await page.waitForSelector('.yr-question, .yr-play', { timeout: 15000 })
  await page.waitForTimeout(400)
}

async function main() {
  const browser = await chromium.launch({ headless: true })
  const report = []

  for (const w of WIDTHS) {
    const context = await browser.newContext({
      viewport: { width: w, height: HEIGHT },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    })
    await context.addInitScript(() => {
      window.__GNH_EVENING_QA_PREMIUM__ = true
    })
    const page = await context.newPage()

    // Collection
    await page.goto(`${ORIGIN}/#/evening-under-the-tree`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.evening-collection', { timeout: 15000 })
    await page.waitForTimeout(350)
    const col = await measureOverflow(page)
    await shot(page, `after_collection_${w}.png`)
    report.push({ screen: 'collection', w, ...col })

    // Year Review play
    await openYearPlay(page)
    const play = await measureOverflow(page)
    await shot(page, `after_yr_play_${w}.png`)
    report.push({ screen: 'yr-play', w, ...play })

    // Sound button exists on collection
    await page.goto(`${ORIGIN}/#/evening-under-the-tree`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.evening-collection__sound', { timeout: 10000 })
    const sound = await page.locator('.evening-collection__sound')
    await sound.click()
    await page.waitForTimeout(500)
    const musicPlaying = await page.evaluate(() => {
      const a = document.querySelector('audio')
      // Audio element may not be in DOM — module holds it. Probe via preference + no throw.
      return localStorage.getItem('gnh-evening-collection-music')
    })
    report.push({ screen: 'music-toggle', w, pref: musicPlaying })

    // Home href
    const homeHref = await page.locator('a[aria-label="Домой"]').first().getAttribute('href')
    report.push({ screen: 'home-href', w, homeHref })

    await context.close()
  }

  // Back nav check on one width
  {
    const context = await browser.newContext({ viewport: { width: 390, height: HEIGHT }, deviceScaleFactor: 2 })
    const page = await context.newPage()
    await page.goto(`${ORIGIN}/#/year-review/friends/1`, { waitUntil: 'domcontentloaded' })
    await page.waitForSelector('.yr-play, .yr-question', { timeout: 20000 })
    await page.waitForTimeout(500)
    await page.locator('button[aria-label="Назад"]').click()
    await page.waitForTimeout(500)
    const hashAfter = await page.evaluate(() => location.hash)
    report.push({ screen: 'back-from-play', hashAfter })
    await shot(page, 'after_yr_back_from_play_390.png')
    await context.close()
  }

  const summaryPath = path.join(OUT, '..', 'mobile-gutter-report.json')
  fs.writeFileSync(summaryPath, JSON.stringify(report, null, 2))
  console.log('wrote', summaryPath)
  const bad = report.filter((r) => r.overflowX || (r.edgeGap && (r.edgeGap.left < 10 || r.edgeGap.right < 10)))
  console.log('overflow_or_tight_edges', bad.length)
  for (const b of bad) console.log(JSON.stringify(b))
  const okPlay = report.filter((r) => r.screen === 'yr-play' && !r.overflowX && r.edgeGap && r.edgeGap.left >= 12)
  console.log('yr_play_ok_widths', okPlay.map((r) => r.w))
  await browser.close()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
