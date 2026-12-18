import { expect, test, type Page } from '@playwright/test'
import { BASE_URL, DEV_SECRET, USERS } from './helpers'

const games = ['bunker', 'v-teme', 'new-year-mystery', 'last-snowflake'] as const
type Game = typeof games[number]

async function prepare(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem('gnh_legal_sheet_closed', '1'))
}

async function login(page: Page, telegramId: number) {
  const login = await page.request.post(`${BASE_URL}/api/web/auth/dev-login`, {
    data: { telegramId, secret: DEV_SECRET, displayName: 'Ведущий' },
  })
  expect(login.ok(), await login.text()).toBeTruthy()
}

async function delayStatus(page: Page) {
  let release!: () => void
  const wait = new Promise<void>(resolve => { release = resolve })
  await page.route(/\/api\/me(?:\?|$)/, async route => {
    await wait
    // The guest context may already be closing after a successful join.
    await route.continue().catch(() => {})
  })
  return release
}

async function startCreating(page: Page, game: Game) {
  if (game === 'v-teme') {
    await page.locator('#name').fill('Ведущий')
    await page.locator('#name').press('Enter')
  } else {
    await page.getByRole('button', { name: /Создать комнату/ }).first().click()
  }
}

function gameResponse(page: Page, game: Game, player: string) {
  return page.waitForResponse(response => response.request().method() === 'POST'
    && new URL(response.url()).pathname.startsWith(`/api/games/${game}`)
    && response.request().postDataJSON()?.name === player)
}

for (const game of games) {
  test(`${game}: cold paid host creates once, guest joins with status still pending`, async ({ page, browser }) => {
    await prepare(page)
    await login(page, USERS.premium1m)
    const release = await delayStatus(page)
    await page.goto(`${BASE_URL}/${game}`)
    const created = gameResponse(page, game, 'Ведущий')
    const hostCreates: string[] = []
    page.on('request', request => {
      if (request.method() === 'POST' && request.url().includes(`/api/games/${game}`)
        && request.postDataJSON()?.name === 'Ведущий') hostCreates.push(request.url())
    })
    try {
      if (game === 'v-teme') {
        await startCreating(page, game)
        await page.keyboard.press('Enter')
      } else {
        await page.getByRole('button', { name: /Создать комнату/ }).first().dblclick()
      }
      await expect(page.getByRole('dialog', { name: 'Проверяем Premium' })).toBeVisible()
      expect(hostCreates).toHaveLength(0)
    } finally { release() }
    if (game !== 'v-teme') {
      await page.locator(game === 'bunker' ? '#nick' : 'input[name="name"]').fill('Ведущий')
      await page.getByRole('button', { name: /^Создать комнату/ }).last().click()
    }
    const response = await created
    expect(response.ok(), await response.text()).toBeTruthy()
    const body = await response.json()
    const code = (body.state ?? body.view ?? body).code
    expect(code).toMatch(/^[A-Z0-9]{6}$/)
    expect(hostCreates).toHaveLength(1)
    await expect(page).toHaveURL(new RegExp(`/${game}(?:\\?|$)`))

    const guest = await browser.newPage()
    await prepare(guest)
    const releaseGuest = await delayStatus(guest)
    try {
      await guest.goto(`${BASE_URL}/${game}?room=${code}`)
      const name = game === 'bunker' ? '#nick' : game === 'v-teme' ? '#name' : 'input[name="name"]'
      await guest.locator(name).fill('Гость')
      const joined = gameResponse(guest, game, 'Гость')
      await guest.getByRole('button', { name: /Войти в (комнату|игру)/ }).last().click()
      expect((await joined).ok()).toBeTruthy()
      await expect(guest.getByRole('dialog', { name: 'Проверяем Premium' })).toHaveCount(0)
    } finally {
      releaseGuest()
      await guest.close()
    }
  })

  test(`${game}: only confirmed free host sees tariffs`, async ({ page }) => {
    await prepare(page)
    await login(page, USERS.expired)
    const release = await delayStatus(page)
    await page.goto(`${BASE_URL}/${game}`)
    try {
      await startCreating(page, game)
      await expect(page.getByRole('dialog', { name: 'Проверяем Premium' })).toBeVisible()
    } finally { release() }
    await expect(page).toHaveURL(/\/premium\?focus=plans/)
  })
}

test('Unreachable Premium check can be retried in place', async ({ page }) => {
  await prepare(page)
  await login(page, USERS.premium1m)
  let fail = true
  await page.route(/\/api\/me(?:\?|$)/, route => fail
    ? route.fulfill({ status: 503, json: { error: 'temporarily unavailable' } })
    : route.continue())
  await page.goto(`${BASE_URL}/bunker`)
  await startCreating(page, 'bunker')
  await expect(page.getByRole('dialog', { name: 'Не удалось проверить Premium' })).toBeVisible()
  await page.getByRole('button', { name: 'Отмена' }).click()
  await expect(page.locator('#nick')).toHaveCount(0)
  await startCreating(page, 'bunker')
  fail = false
  await page.getByRole('button', { name: 'Повторить проверку' }).click()
  await expect(page.locator('#nick')).toBeVisible()
  await expect(page).toHaveURL(/\/bunker$/)
})
