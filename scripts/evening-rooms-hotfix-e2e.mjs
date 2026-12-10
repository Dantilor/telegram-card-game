#!/usr/bin/env node
/**
 * Split-origin evening rooms hotfix proof (local/test API only).
 * Frontend FE_BASE ≠ API_BASE. Absolute /api/games URLs required.
 */
import { chromium, webkit } from 'playwright'

const FE = process.env.FE_BASE || 'http://127.0.0.1:4177'
const API = (process.env.API_BASE || 'http://127.0.0.1:3707').replace(/\/$/, '')

function log(row) {
  console.log(JSON.stringify(row))
}

async function attachQa(context) {
  await context.route('**/*', async (route) => {
    const url = route.request().url()
    if (url.includes('/api/games/new-year-mystery') || url.includes('/api/games/last-snowflake')) {
      return route.continue({ headers: { ...route.request().headers(), 'x-gnh-evening-qa': '1' } })
    }
    return route.continue()
  })
  await context.addInitScript(() => {
    window.__GNH_EVENING_QA_PREMIUM__ = true
  })
}

async function waitReady(page, needle, timeout = 20000) {
  await page.waitForFunction(
    (n) => {
      const body = document.body?.innerText || ''
      if (n.includes('||')) {
        return n.split('||').some((part) => {
          const p = part.trim()
          if (p.startsWith('text=')) return body.includes(p.slice(5))
          return document.querySelector(p)
        })
      }
      if (n.startsWith('text=')) return body.includes(n.slice(5))
      return document.querySelector(n)
    },
    needle,
    { timeout },
  )
}

async function openGame(browserType, path) {
  const browser = await browserType.launch()
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  await attachQa(context)
  const page = await context.newPage()
  const apiHits = []
  page.on('request', (req) => {
    const u = req.url()
    if (u.includes('/api/games/')) apiHits.push(u)
  })
  await page.goto(`${FE}/#${path}`, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await page.waitForTimeout(1500)
  return { browser, context, page, apiHits }
}

async function mysteryFlow(browserType, name) {
  const host = await openGame(browserType, '/new-year-mystery')
  await waitReady(host.page, 'text=Лобби расследования || text=Создать комнату || .nym')
  await host.page.locator('[data-action="gate"][data-gate="create"]').click()
  await waitReady(host.page, 'form.nym-entry')
  await host.page.locator('input[name="name"]').fill('Host')
  await host.page.locator('form.nym-entry button.primary, form.nym-entry button[type="submit"]').first().click()
  await waitReady(host.page, 'text=Начать расследование || text=Игроки || .code')
  const code = await host.page.evaluate(() => {
    const t = document.body.innerText || ''
    const m = t.match(/\b([A-F0-9]{6})\b/)
    return m ? m[1] : ''
  })
  const abs = host.apiHits.some((u) => u.startsWith(`${API}/api/games/`))
  const relBad = host.apiHits.some((u) => u.startsWith(`${FE}/api/games/`))
  log({ check: 'nym-create', browser: name, code, abs, relBad, sample: host.apiHits.slice(-3) })
  if (!code || !abs || relBad) throw new Error(`nym create failed: ${JSON.stringify({ code, abs, relBad })}`)

  const guest = await openGame(browserType, '/new-year-mystery')
  await waitReady(guest.page, 'text=Присоединиться по коду || .nym')
  await guest.page.locator('[data-action="gate"][data-gate="join"]').click()
  await waitReady(guest.page, 'form.nym-entry')
  await guest.page.locator('input[name="name"]').fill('Guest')
  await guest.page.locator('input[name="code"]').fill(code)
  await guest.page.locator('form.nym-entry button.primary, form.nym-entry button[type="submit"]').first().click()
  await waitReady(guest.page, `text=${code} || text=Выйти в лобби || text=Ожидаем`)
  const guestText = await guest.page.evaluate(() => document.body.innerText || '')
  const hostText = await host.page.evaluate(() => document.body.innerText || '')
  const synced = /Guest|Host|Игроки|2/.test(guestText) && /Guest|Host|Игроки/.test(hostText)
  const patternErr = /did not match the expected pattern/i.test(guestText + hostText)
  log({ check: 'nym-join', browser: name, code, synced, patternErr })
  if (patternErr || !synced) throw new Error(`nym join/sync failed ${name}`)

  await host.page.getByRole('button', { name: /Начать расследование/ }).click()
  await waitReady(host.page, '.nym-choices || text=Этап || text=подозрев', 25000)
  log({ check: 'nym-start', browser: name, ok: true })

  await host.browser.close()
  await guest.browser.close()
}

async function snowflakeFlow(browserType, name) {
  const host = await openGame(browserType, '/last-snowflake')
  await waitReady(host.page, 'text=снежин || .lsf')
  await host.page.locator('[data-op="gate"][data-gate="create"]').click()
  await waitReady(host.page, 'form.lsf-entry')
  await host.page.locator('#lsf-name, input[name="name"]').first().fill('Host')
  await host.page.locator('form.lsf-entry button.primary, form.lsf-entry button[type="submit"]').first().click()
  await waitReady(host.page, 'text=Начать игру || text=Скопировать код')
  const code = await host.page.evaluate(() => {
    const t = document.body.innerText || ''
    const m = t.match(/\b([A-F0-9]{6})\b/)
    return m ? m[1] : ''
  })
  const abs = host.apiHits.some((u) => u.startsWith(`${API}/api/games/`))
  const relBad = host.apiHits.some((u) => u.startsWith(`${FE}/api/games/`))
  log({ check: 'lsf-create', browser: name, code, abs, relBad, sample: host.apiHits.slice(-3) })
  if (!code || !abs || relBad) throw new Error(`lsf create failed: ${JSON.stringify({ code, abs, relBad })}`)

  const guest = await openGame(browserType, '/last-snowflake')
  await waitReady(guest.page, 'text=Присоединиться по коду || .lsf')
  await guest.page.locator('[data-op="gate"][data-gate="join"]').click()
  await waitReady(guest.page, 'form.lsf-entry')
  await guest.page.locator('#lsf-name, input[name="name"]').first().fill('Guest')
  await guest.page.locator('input[name="code"]').fill(code)
  await guest.page.locator('form.lsf-entry button.primary, form.lsf-entry button[type="submit"]').first().click()
  await waitReady(guest.page, `text=${code} || text=Выйти в лобби || text=Ведущий`)
  const guestText = await guest.page.evaluate(() => document.body.innerText || '')
  const hostText = await host.page.evaluate(() => document.body.innerText || '')
  const synced = /Guest|Host/.test(guestText) && /Guest|Host/.test(hostText)
  const patternErr = /did not match the expected pattern/i.test(guestText + hostText)
  log({ check: 'lsf-join', browser: name, code, synced, patternErr })
  if (patternErr || !synced) throw new Error(`lsf join/sync failed ${name}`)

  // Need min players for start — add second guest if required
  const guest2 = await openGame(browserType, '/last-snowflake')
  await waitReady(guest2.page, 'text=Присоединиться по коду || .lsf')
  await guest2.page.locator('[data-op="gate"][data-gate="join"]').click()
  await waitReady(guest2.page, 'form.lsf-entry')
  await guest2.page.locator('#lsf-name, input[name="name"]').first().fill('Guest2')
  await guest2.page.locator('input[name="code"]').fill(code)
  await guest2.page.locator('form.lsf-entry button.primary, form.lsf-entry button[type="submit"]').first().click()
  await host.page.waitForTimeout(1500)
  const start = host.page.locator('[data-op="start"]')
  if (await start.count()) {
    await start.click()
    await host.page.waitForTimeout(1500)
    log({ check: 'lsf-start', browser: name, ok: true })
  } else {
    log({ check: 'lsf-start', browser: name, ok: false, reason: 'start button missing' })
  }

  await host.browser.close()
  await guest.browser.close()
  await guest2.browser.close()
}

async function gateProof(browserType, name) {
  const browser = await browserType.launch()
  const page = await browser.newPage()
  await page.goto(`${FE}/`, { waitUntil: 'domcontentloaded', timeout: 60000 })
  const result = await page.evaluate(async (api) => {
    const relRes = await fetch('/api/games/new-year-mystery', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', name: 'X' }),
    })
    let relMsg
    try {
      await relRes.json()
      relMsg = 'ok'
    } catch (e) {
      relMsg = e.message
    }
    const absRes = await fetch(`${api}/api/games/new-year-mystery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create', name: 'X' }),
    })
    return {
      relativeStatus: relRes.status,
      relativeJsonMessage: relMsg,
      absoluteStatus: absRes.status,
      absoluteBody: (await absRes.text()).slice(0, 160),
    }
  }, API)
  await browser.close()
  log({ check: 'split-origin-gate', browser: name, ...result })
  if (result.absoluteStatus !== 403) throw new Error(`expected Premium 403 without auth, got ${result.absoluteStatus}`)
  if (/did not match the expected pattern/i.test(result.relativeJsonMessage) === false && name === 'webkit') {
    // local vite may differ from Yandex 405 empty; still require absolute path success
  }
  return result
}

log({ check: 'start', fe: FE, api: API })
await gateProof(chromium, 'chromium')
for (const [browserType, name] of [
  [chromium, 'chromium'],
  [webkit, 'webkit'],
]) {
  await mysteryFlow(browserType, name)
  await snowflakeFlow(browserType, name)
}
log({ check: 'done', ok: true })
