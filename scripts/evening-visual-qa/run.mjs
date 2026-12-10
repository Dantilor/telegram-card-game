#!/usr/bin/env node
/**
 * Local evening-games visual QA (Playwright).
 * Uses loopback X-GNH-Evening-QA create bypass on the test API only.
 * Does not touch production.
 */
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '../..')
const OUT = path.join(ROOT, 'qa-artifacts/evening-visual-qa')
const SHOTS = path.join(OUT, 'screenshots')
const BASE = process.env.EVENING_QA_BASE || 'http://127.0.0.1:4191'
const PRIMARY = { width: 390, height: 844 }
const VIEWPORTS = [
  { name: '320x568', width: 320, height: 568 },
  { name: '375x667', width: 375, height: 667 },
  { name: '390x844', width: 390, height: 844 },
  { name: '402x874', width: 402, height: 874 },
  { name: '430x932', width: 430, height: 932 },
]

const manifest = []
const findings = []
const unchecked = []

function ensureDirs() {
  fs.rmSync(SHOTS, { recursive: true, force: true })
  fs.mkdirSync(SHOTS, { recursive: true })
}

function slug(s) {
  return String(s)
    .toLowerCase()
    .replace(/[^a-z0-9а-яё]+/gi, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
}

async function attachQa(context, { premium = false } = {}) {
  await context.route('**/*', async (route) => {
    const req = route.request()
    const url = req.url()
    if (url.includes('/api/games/new-year-mystery') || url.includes('/api/games/last-snowflake')) {
      const headers = { ...req.headers(), 'x-gnh-evening-qa': '1' }
      return route.continue({ headers })
    }
    if (premium && (url.includes('/api/me') || url.includes('/api/premium-status') || url.includes('/api/subscription'))) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          isPremium: true,
          premium: true,
          activeUntil: '2099-01-01T00:00:00.000Z',
          premiumUntil: '2099-01-01T00:00:00.000Z',
        }),
      })
    }
    return route.continue()
  })
  if (premium) {
    await context.addInitScript(() => {
      try {
        sessionStorage.setItem(
          'tcg_premium_status',
          JSON.stringify({ data: { isPremium: true, activeUntil: '2099-01-01T00:00:00.000Z' }, ts: Date.now() }),
        )
        const raw = localStorage.getItem('tcg_state')
        const state = raw ? JSON.parse(raw) : {}
        state.premium = true
        localStorage.setItem('tcg_state', JSON.stringify(state))
      } catch {
        /* ignore */
      }
    })
  }
  // Emulate Telegram Mini App safe-area insets without full WebApp SDK.
  await context.addInitScript(() => {
    document.documentElement.style.setProperty('--sat', '47px')
    const style = document.createElement('style')
    style.textContent = `:root{--tg-safe-area-inset-top:47px;--tg-safe-area-inset-bottom:34px}`
    document.documentElement.appendChild(style)
  })
}

async function openGame(context, routePath, viewport = PRIMARY) {
  const page = await context.newPage()
  await page.setViewportSize(viewport)
  await page.goto(`${BASE}/#${routePath}`, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForTimeout(900)
  return page
}

async function waitReady(page, selectorOrFn, timeout = 25000) {
  if (typeof selectorOrFn === 'function') {
    await page.waitForFunction(selectorOrFn, { timeout })
    return
  }
  // Support "a || b" style lists without invalid CSS commas mixing text=.
  const parts = String(selectorOrFn)
    .split('||')
    .map((s) => s.trim())
    .filter(Boolean)
  const deadline = Date.now() + timeout
  let lastErr
  for (;;) {
    for (const part of parts) {
      try {
        if (part.startsWith('text=')) {
          await page.getByText(part.slice(5), { exact: false }).first().waitFor({ state: 'visible', timeout: 1500 })
          return
        }
        await page.waitForSelector(part, { timeout: 1500, state: 'visible' })
        return
      } catch (err) {
        lastErr = err
      }
    }
    if (Date.now() > deadline) throw lastErr || new Error(`waitReady timeout: ${selectorOrFn}`)
    await page.waitForTimeout(200)
  }
}

async function shot(page, meta) {
  const { game, stage, role, note = '', viewport = `${PRIMARY.width}x${PRIMARY.height}` } = meta
  const file = `${String(manifest.length + 1).padStart(3, '0')}_${slug(game)}_${slug(stage)}_${slug(role)}${note ? '_' + slug(note) : ''}_${viewport}.png`
  const full = path.join(SHOTS, file)
  await page.waitForTimeout(250)
  await page.screenshot({ path: full, fullPage: false })
  const metrics = await page.evaluate(() => {
    const doc = document.documentElement
    const body = document.body
    const overflowX = Math.max(doc.scrollWidth, body?.scrollWidth || 0) - window.innerWidth
    const nav = document.querySelector('.game-page__top')
    const navBox = nav?.getBoundingClientRect()
    const clipped = []
    for (const el of document.querySelectorAll('button, a.yr-button, .primary, h1, h2, .yr-cover, .invitation-head, .panel')) {
      const r = el.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) continue
      if (r.left < -2 || r.right > window.innerWidth + 2) clipped.push({ tag: el.tagName, text: (el.textContent || '').trim().slice(0, 40), left: r.left, right: r.right })
    }
    const topGap = (() => {
      const card = document.querySelector('.nym-app, .lsf .panel.lobby, .yr-cover, .evening-collection__list, .snow-hero')
      if (!card || !navBox) return null
      return Math.round(card.getBoundingClientRect().top - navBox.bottom)
    })()
    return {
      overflowX: Math.max(0, overflowX),
      topGap,
      clipped: clipped.slice(0, 8),
      title: document.title,
    }
  })
  const entry = { ...meta, file, viewport, metrics, url: page.url() }
  if (metrics.overflowX > 2) {
    findings.push({ severity: 'high', screen: file, issue: `horizontal overflow ${metrics.overflowX}px` })
  }
  if (metrics.clipped.length) {
    findings.push({ severity: 'med', screen: file, issue: `edge clipping suspects: ${metrics.clipped.map((c) => c.text || c.tag).join('; ')}` })
  }
  if (typeof metrics.topGap === 'number' && metrics.topGap > 120 && /lobby|menu|entry|join|create|catalog|cover/i.test(stage)) {
    findings.push({ severity: 'med', screen: file, issue: `large top gap after nav: ${metrics.topGap}px` })
  }
  manifest.push(entry)
  return entry
}

async function clickText(page, text, opts = {}) {
  const loc = page.getByRole(opts.role || 'button', { name: text })
  await loc.first().click({ timeout: opts.timeout || 15000 })
}

async function fillName(page, name, selectorCandidates) {
  for (const sel of selectorCandidates) {
    const el = page.locator(sel).first()
    if (await el.count()) {
      await el.fill(name)
      return
    }
  }
  throw new Error(`name input not found for ${name}`)
}

async function mysteryPlay(browser) {
  const hostCtx = await browser.newContext({ viewport: PRIMARY, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const p1Ctx = await browser.newContext({ viewport: PRIMARY, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await attachQa(hostCtx, { premium: true })
  await attachQa(p1Ctx, { premium: false })

  const host = await openGame(hostCtx, '/new-year-mystery')
  await waitReady(host, '.nym || text=Лобби расследования || text=ЛОББИ')
  await shot(host, { game: 'mystery', stage: 'menu', role: 'host' })

  await clickText(host, /Правила игры/)
  await host.waitForTimeout(400)
  await shot(host, { game: 'mystery', stage: 'rules', role: 'host' })
  await host.locator('[data-action="gate"][data-gate="menu"]').click()
  await host.waitForTimeout(300)

  await clickText(host, /Создать комнату/)
  await waitReady(host, 'form.nym-entry || input[name="name"]')
  await shot(host, { game: 'mystery', stage: 'create', role: 'host' })
  await fillName(host, 'ВедущийQA', ['input[name="name"]', '#nym-name', 'form.nym-entry input'])
  await host.locator('form.nym-entry button.primary, form.nym-entry button[type="submit"]').first().click()
  await waitReady(host, '.code || text=Начать расследование || text=Игроки')
  await shot(host, { game: 'mystery', stage: 'lobby-waiting', role: 'host' })

  const code = await host.locator('.code, [data-code]').first().innerText().catch(async () => {
    const t = await host.locator('body').innerText()
    const m = t.match(/\b[A-F0-9]{6}\b/)
    if (!m) throw new Error('mystery room code not found')
    return m[0]
  })
  const roomCode = code.replace(/\s+/g, '').slice(0, 6)

  const guest = await openGame(p1Ctx, '/new-year-mystery')
  await waitReady(guest, '.nym || text=Лобби расследования')
  await shot(guest, { game: 'mystery', stage: 'menu', role: 'guest' })
  await clickText(guest, /Присоединиться по коду/)
  await waitReady(guest, 'form.nym-entry')
  await shot(guest, { game: 'mystery', stage: 'join', role: 'guest' })
  await fillName(guest, 'ИгрокДлинноеИмяQA', ['input[name="name"]', 'form.nym-entry input[name="name"]'])
  const codeInput = guest.locator('input[name="code"]').first()
  if (await codeInput.count()) await codeInput.fill(roomCode)
  await guest.locator('form.nym-entry button.primary, form.nym-entry button[type="submit"]').first().click()
  await waitReady(guest, `text=${roomCode} || text=Выйти в лобби || text=Ожидаем`)
  await shot(guest, { game: 'mystery', stage: 'lobby-waiting', role: 'guest' })
  await shot(host, { game: 'mystery', stage: 'lobby-ready', role: 'host' })

  await host.getByRole('button', { name: /Начать расследование/ }).click()
  await waitReady(host, '.nym-choices || text=Этап || text=подозрев')
  await shot(host, { game: 'mystery', stage: 'stage-0', role: 'host' })
  await shot(guest, { game: 'mystery', stage: 'stage-0', role: 'guest' })

  // Server accepts ready only with correct answers on stages 1–3 (see case.ts).
  const correctByStage = {
    0: [0],
    1: [1],
    2: [0],
    3: [0, 2, 1],
    4: [3, 1, 3],
  }

  async function answerStage(page, stage, role) {
    const answers = correctByStage[stage] || [0]
    const groups = page.locator('.nym-choices fieldset')
    const count = await groups.count()
    if (!count) throw new Error(`mystery stage ${stage}: no choices for ${role}`)
    for (let g = 0; g < count; g++) {
      const value = String(answers[g] ?? 0)
      await groups.nth(g).locator(`input[type="radio"][value="${value}"]`).check({ force: true })
    }
    await page.locator('.nym-choices button.primary, form.nym-choices button').first().click()
    await page.waitForTimeout(700)
    await shot(page, { game: 'mystery', stage: `stage-${stage}-submitted`, role })
  }

  await answerStage(host, 0, 'host')
  await answerStage(guest, 0, 'guest')

  for (let stage = 1; stage <= 4; stage++) {
    await host.waitForTimeout(800)
    await waitReady(host, '.nym-choices || text=Этап || text=вердикт || text=Ключ взял', 20000)
    const onResults = await host.evaluate(() => document.querySelector('.nym-app')?.dataset?.screen === 'results')
    if (onResults) break
    for (const tab of ['board', 'people', 'personal']) {
      const btn = host.locator(`[data-action="tab"][data-tab="${tab}"]`)
      if (await btn.count()) {
        await btn.click()
        await host.waitForTimeout(200)
        await shot(host, { game: 'mystery', stage: `stage-${stage}-tab-${tab}`, role: 'host' })
      }
    }
    await shot(host, { game: 'mystery', stage: `stage-${stage}`, role: 'host' })
    await shot(guest, { game: 'mystery', stage: `stage-${stage}`, role: 'guest' })
    if (await host.locator('.nym-choices').count()) {
      await answerStage(host, stage, 'host')
      if (await guest.locator('.nym-choices').count()) await answerStage(guest, stage, 'guest')
    }
  }

  await waitReady(host, 'text=Ключ взял || text=Макс || [data-screen="results"]', 25000)
  await host.evaluate(() => document.querySelector('.evening-host__mount')?.scrollTo(0, 0))
  await guest.evaluate(() => document.querySelector('.evening-host__mount')?.scrollTo(0, 0))
  await host.waitForTimeout(250)
  await shot(host, { game: 'mystery', stage: 'results', role: 'host' })
  await shot(guest, { game: 'mystery', stage: 'results', role: 'guest' })
  // Keep a scrolled mid-results shot for long ending copy.
  await host.evaluate(() => document.querySelector('.evening-host__mount')?.scrollBy(0, 280))
  await host.waitForTimeout(200)
  await shot(host, { game: 'mystery', stage: 'results-scrolled', role: 'host' })

  // Viewport matrix on final + lobby-like menu reopen
  for (const vp of VIEWPORTS) {
    await host.setViewportSize(vp)
    await host.waitForTimeout(200)
    await shot(host, { game: 'mystery', stage: 'results', role: 'host', note: 'viewport', viewport: vp.name })
  }

  await hostCtx.close()
  await p1Ctx.close()
  return roomCode
}

async function snowflakePlay(browser) {
  const hostCtx = await browser.newContext({ viewport: PRIMARY, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const g1Ctx = await browser.newContext({ viewport: PRIMARY, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const g2Ctx = await browser.newContext({ viewport: PRIMARY, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await attachQa(hostCtx, { premium: true })
  await attachQa(g1Ctx)
  await attachQa(g2Ctx)

  const host = await openGame(hostCtx, '/last-snowflake')
  await waitReady(host, '.lsf || text=снежин')
  await shot(host, { game: 'snowflake', stage: 'menu', role: 'host' })
  await clickText(host, /Правила игры/)
  await host.waitForTimeout(350)
  await shot(host, { game: 'snowflake', stage: 'rules', role: 'host' })
  await host.locator('[data-op="gate"][data-gate="menu"]').click()

  await clickText(host, /Создать комнату/)
  await waitReady(host, 'form.lsf-entry')
  await shot(host, { game: 'snowflake', stage: 'create', role: 'host' })
  await fillName(host, 'HostSnow', ['#lsf-name', 'input[name="name"]'])
  await host.locator('.avatars .avatar, .avatars button').first().click().catch(() => {})
  await host.locator('form.lsf-entry button.primary').click()
  await waitReady(host, 'text=Подготовка || .code')
  await shot(host, { game: 'snowflake', stage: 'lobby-waiting', role: 'host' })
  const code = (await host.locator('.code').innerText()).trim()

  async function joinAs(ctx, name, role) {
    const page = await openGame(ctx, '/last-snowflake')
    await waitReady(page, '.lsf')
    await clickText(page, /Присоединиться по коду/)
    await waitReady(page, 'form.lsf-entry')
    await shot(page, { game: 'snowflake', stage: 'join', role })
    await fillName(page, name, ['#lsf-name', 'input[name="name"]'])
    await page.locator('input[name="code"]').fill(code)
    await page.locator('.avatars .avatar, .avatars button').nth(role === 'guest-a' ? 1 : 2).click().catch(() => {})
    await page.locator('form.lsf-entry button.primary').click()
    await waitReady(page, `text=${code}`)
    await shot(page, { game: 'snowflake', stage: 'lobby-waiting', role })
    return page
  }

  const g1 = await joinAs(g1Ctx, 'ЛисаQA', 'guest-a')
  const g2 = await joinAs(g2Ctx, 'МедведьОченьДлинноеИмя', 'guest-b')
  await shot(host, { game: 'snowflake', stage: 'lobby-ready', role: 'host' })

  await host.locator('[data-op="start"]').click()
  await waitReady(host, 'text=Раунд || text=Выбери действие || .actions')
  await shot(host, { game: 'snowflake', stage: 'round-1-pick', role: 'host' })
  await shot(g1, { game: 'snowflake', stage: 'round-1-pick', role: 'guest-a' })

  async function playRound(pages, round) {
    for (const { page, role, move } of pages) {
      await waitReady(page, '.actions || text=Ход принят || text=Выбыл || text=Выбери действие', 20000)
      if (await page.locator('.actions').count()) {
        if (move === 'attack') {
          await page.locator('[data-action="attack"], button.attack').first().click()
          await page.waitForTimeout(200)
          const target = page.locator('.target-card, .roster-target, [data-target]').first()
          if (await target.count()) await target.click()
        } else {
          await page.locator(`[data-action="${move}"], button.${move}`).first().click()
        }
        await page.locator('[data-op="move"]').click()
        await page.waitForTimeout(400)
      }
      await shot(page, { game: 'snowflake', stage: `round-${round}-submitted`, role })
    }
    // wait for results
    await waitReady(pages[0].page, 'text=Результаты раунда || text=Следующий раунд || text=ПОБЕДА || text=ИГРА ЗАВЕРШЕНА || text=Метель', 25000)
    for (const { page, role } of pages) {
      await shot(page, { game: 'snowflake', stage: `round-${round}-results`, role })
    }
    const hostPage = pages[0].page
    if (await hostPage.locator('[data-op="next"]').count()) {
      await hostPage.locator('[data-op="next"]').click()
      await hostPage.waitForTimeout(500)
    }
  }

  const trio = [
    { page: host, role: 'host', move: 'defend' },
    { page: g1, role: 'guest-a', move: 'save' },
    { page: g2, role: 'guest-b', move: 'attack' },
  ]

  for (let round = 1; round <= 10; round++) {
    const finished = await host.evaluate(() => /ИГРА ЗАВЕРШЕНА|ПОБЕДА|Последняя снежинка твоя/i.test(document.body.innerText || ''))
    if (finished && !(await host.locator('.actions').count())) {
      await shot(host, { game: 'snowflake', stage: 'finished', role: 'host' })
      await shot(g1, { game: 'snowflake', stage: 'finished', role: 'guest-a' })
      await shot(g2, { game: 'snowflake', stage: 'finished', role: 'guest-b' })
      break
    }
    await playRound(
      trio.map((t, i) => ({
        ...t,
        move: round % 3 === 0 ? 'attack' : i === 0 ? 'defend' : i === 1 ? 'save' : 'attack',
      })),
      round,
    )
    if (round === 1 || round === 5 || round === 10) {
      for (const vp of VIEWPORTS.slice(0, 3)) {
        await host.setViewportSize(vp)
        await shot(host, { game: 'snowflake', stage: `round-${round}-vp`, role: 'host', viewport: vp.name })
      }
      await host.setViewportSize(PRIMARY)
    }
  }

  await shot(host, { game: 'snowflake', stage: 'final', role: 'host' })
  await shot(g1, { game: 'snowflake', stage: 'final', role: 'guest-a' })
  await shot(g2, { game: 'snowflake', stage: 'final', role: 'guest-b' })

  await hostCtx.close()
  await g1Ctx.close()
  await g2Ctx.close()
}

async function yearReviewPlay(browser) {
  const ctx = await browser.newContext({ viewport: PRIMARY, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await attachQa(ctx)
  const page = await openGame(ctx, '/year-review')
  await waitReady(page, '.yr || text=Итоги')
  await shot(page, { game: 'year-review', stage: 'cover-categories', role: 'solo' })

  for (const vp of VIEWPORTS) {
    await page.setViewportSize(vp)
    await page.waitForTimeout(200)
    await shot(page, { game: 'year-review', stage: 'cover-categories', role: 'solo', note: 'viewport', viewport: vp.name })
  }
  await page.setViewportSize(PRIMARY)

  const decks = [
    { id: 'friends', title: /Для друзей/ },
    { id: 'couple', title: /Для пары/ },
    { id: 'family', title: /родител/i },
    { id: 'adult', title: /18\+/ },
  ]

  for (const deck of decks) {
    await page.goto(`${BASE}/#/year-review`, { waitUntil: 'domcontentloaded' })
    await waitReady(page, '.yr-decks, .yr-cover')
    await page.locator('a.yr-deck', { hasText: deck.title }).first().click()
    await page.waitForTimeout(500)
    if (deck.id === 'adult') {
      if (await page.getByRole('button', { name: /мне 18/ }).count()) {
        await shot(page, { game: 'year-review', stage: 'adult-gate', role: 'solo' })
        await page.getByRole('button', { name: /мне 18/ }).click()
        await page.waitForTimeout(400)
      }
    }
    await waitReady(page, '.yr-question, [data-question]')
    await shot(page, { game: 'year-review', stage: `${deck.id}-q1`, role: 'solo' })
    if (await page.locator('[data-favorite]').count()) {
      await page.locator('[data-favorite]').click()
      await page.waitForTimeout(200)
      await shot(page, { game: 'year-review', stage: `${deck.id}-favorited`, role: 'solo' })
    }
    await page.locator('a.yr-next, .yr-next').first().click()
    await page.waitForTimeout(350)
    await shot(page, { game: 'year-review', stage: `${deck.id}-q2`, role: 'solo' })
    // mid + near end sample
    for (let i = 0; i < 3; i++) {
      if (await page.locator('a.yr-next').count()) await page.locator('a.yr-next').first().click()
      await page.waitForTimeout(200)
    }
    await shot(page, { game: 'year-review', stage: `${deck.id}-mid`, role: 'solo' })
  }

  await page.goto(`${BASE}/#/year-review/favorites`, { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(600)
  await shot(page, { game: 'year-review', stage: 'favorites', role: 'solo' })

  await page.goto(`${BASE}/#/evening-under-the-tree`, { waitUntil: 'domcontentloaded' })
  await waitReady(page, '.evening-collection || text=ёлкой')
  await shot(page, { game: 'collection', stage: 'catalog', role: 'solo' })
  for (const vp of VIEWPORTS) {
    await page.setViewportSize(vp)
    await shot(page, { game: 'collection', stage: 'catalog', role: 'solo', note: 'viewport', viewport: vp.name })
  }

  await ctx.close()
}

function writeGallery() {
  const byGame = {}
  for (const item of manifest) {
    ;(byGame[item.game] ||= []).push(item)
  }
  const sections = Object.entries(byGame)
    .map(([game, items]) => {
      const cards = items
        .map(
          (it) => `<figure class="card" data-severity="${findings.some((f) => f.screen === it.file) ? 'warn' : 'ok'}">
  <a href="screenshots/${it.file}" target="_blank"><img src="screenshots/${it.file}" alt="${it.stage} ${it.role}" loading="lazy"></a>
  <figcaption>
    <strong>${it.stage}</strong> · ${it.role}
    <span>${it.viewport}${it.note ? ' · ' + it.note : ''}</span>
    <span class="meta">overflowX=${it.metrics.overflowX} topGap=${it.metrics.topGap ?? 'n/a'}</span>
  </figcaption>
</figure>`,
        )
        .join('\n')
      return `<section><h2>${game} <small>${items.length} screens</small></h2><div class="grid">${cards}</div></section>`
    })
    .join('\n')

  const findingsHtml = findings.length
    ? `<ul class="findings">${findings.map((f) => `<li data-sev="${f.severity}"><b>${f.severity}</b> ${f.screen}: ${f.issue}</li>`).join('')}</ul>`
    : '<p>Авто-метрики критичных overflow/clip не нашли (оценка скриншотов — в отчёте).</p>'

  const html = `<!doctype html>
<html lang="ru">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Evening games visual QA gallery</title>
<style>
  :root { color-scheme: light; font-family: ui-sans-serif, system-ui, sans-serif; }
  body { margin: 0; background: #f3efe6; color: #1d2a24; }
  header { padding: 24px 20px 8px; max-width: 1200px; margin: 0 auto; }
  h1 { margin: 0 0 8px; font-size: 1.6rem; }
  h2 { margin: 28px 20px 12px; max-width: 1200px; }
  h2 small { font-weight: 500; opacity: .65; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; padding: 0 20px 32px; max-width: 1200px; margin: 0 auto; }
  .card { margin: 0; background: #fffdf8; border: 1px solid #d9d0bf; border-radius: 14px; overflow: hidden; box-shadow: 0 8px 20px #0001; }
  .card[data-severity="warn"] { border-color: #c47b3b; }
  .card img { display: block; width: 100%; height: auto; background: #111; }
  figcaption { padding: 10px 12px 12px; display: grid; gap: 2px; font-size: 13px; }
  figcaption span { opacity: .72; }
  .meta { font-family: ui-monospace, monospace; font-size: 11px; }
  .findings { max-width: 1200px; margin: 0 auto 24px; padding: 0 20px; }
  .findings li[data-sev="high"] { color: #8b1e1e; }
  .findings li[data-sev="med"] { color: #8a4b12; }
</style>
<header>
  <h1>Evening games — visual QA gallery</h1>
  <p>Base ${BASE} · ${manifest.length} screens · generated ${new Date().toISOString()}</p>
  <p>Playwright desktop Chromium with mobile viewports. Not a physical device run.</p>
</header>
${findingsHtml}
${sections}
</html>`
  fs.writeFileSync(path.join(OUT, 'index.html'), html)
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ base: BASE, manifest, findings, unchecked }, null, 2))
}

async function main() {
  ensureDirs()
  console.log('[qa] base', BASE)
  const browser = await chromium.launch({ headless: true })
  try {
    console.log('[qa] mystery…')
    await mysteryPlay(browser)
    console.log('[qa] snowflake…')
    await snowflakePlay(browser)
    console.log('[qa] year-review + collection…')
    await yearReviewPlay(browser)
  } catch (err) {
    console.error('[qa] FAILED', err)
    findings.push({ severity: 'high', screen: 'runner', issue: String(err?.stack || err) })
    unchecked.push('Full flow interrupted — see findings')
  } finally {
    await browser.close()
    writeGallery()
    console.log('[qa] screens', manifest.length)
    console.log('[qa] findings', findings.length)
    console.log('[qa] gallery', path.join(OUT, 'index.html'))
  }
}

main()
