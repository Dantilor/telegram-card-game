import { test, expect, type APIRequestContext } from '@playwright/test'
import { API_URL, BASE_URL, DEV_SECRET, USERS, newGuestContext } from './helpers'

async function apiLogin(api: APIRequestContext, telegramId: number, displayName: string) {
  const login = await api.post('/api/web/auth/dev-login', {
    data: { telegramId, secret: DEV_SECRET, displayName },
  })
  expect(login.ok(), await login.text()).toBeTruthy()
  const csrf = (await api.storageState()).cookies.find((c) => c.name === 'gnh_csrf')?.value
  expect(csrf, 'csrf').toBeTruthy()
  return csrf!
}

function assertEveningCode(code: string) {
  expect(code).toMatch(/^[A-F0-9]{6}$/)
}

async function dismissLegalSheet(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    sessionStorage.setItem('gnh_legal_sheet_closed', '1')
  })
  await page.goto(`${BASE_URL}/`)
  const later = page.getByRole('button', { name: /Позже/i })
  if (await later.isVisible().catch(() => false)) await later.click()
}

test.describe('Evening under the tree — WEB', () => {
  test('catalog hub + year-review categories render', async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('gnh_legal_sheet_closed', '1')
    })
    const login = await page.request.post(`${BASE_URL}/api/web/auth/dev-login`, {
      data: { telegramId: USERS.premium1m, secret: DEV_SECRET, displayName: 'Catalog Host' },
    })
    expect(login.ok()).toBeTruthy()
    await dismissLegalSheet(page)
    await page.goto(`${BASE_URL}/games`)
    await expect(page.getByRole('heading', { name: 'Вечер под ёлкой' }).or(page.getByText('Вечер под ёлкой').first())).toBeVisible({
      timeout: 20_000,
    })
    await page.getByRole('link', { name: /Вечер под ёлкой/i }).first().click()
    await expect(page).toHaveURL(/evening-under-the-tree/)
    await expect(page.locator('.evening-collection')).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole('link', { name: /Кто украл Новый год/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Последняя снежинка/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /Итоги года/ })).toBeVisible()

    await page.getByRole('link', { name: /Итоги года/ }).click()
    await expect(page).toHaveURL(/year-review/)
    await expect(page.locator('.yr-decks, .yr-section, .yr-cover').first()).toBeVisible({ timeout: 20_000 })
  })

  test('Mystery: WEB Premium create, free guest join, free host blocked', async ({ playwright }) => {
    const api = await playwright.request.newContext({ baseURL: API_URL })
    const csrf = await apiLogin(api, USERS.premium1m, 'Evening Host')

    const create = await api.post('/api/games/new-year-mystery', {
      headers: { 'X-CSRF-Token': csrf },
      data: { action: 'create', name: 'Host' },
    })
    expect(create.ok(), await create.text()).toBeTruthy()
    const created = await create.json()
    assertEveningCode(String(created.code))
    expect(created.token).toBeTruthy()
    expect(created.host).toBe(true)

    const guestApi = await playwright.request.newContext({ baseURL: API_URL })
    const join = await guestApi.post('/api/games/new-year-mystery', {
      data: { action: 'join', code: created.code, name: 'Guest' },
    })
    expect(join.ok(), await join.text()).toBeTruthy()
    const joined = await join.json()
    expect(joined.code).toBe(created.code)
    expect(joined.host).toBe(false)
    expect(joined.token).toBeTruthy()

    const state = await guestApi.post('/api/games/new-year-mystery', {
      data: { action: 'state', token: joined.token, code: created.code },
    })
    expect(state.ok(), await state.text()).toBeTruthy()

    const bad = await guestApi.post('/api/games/new-year-mystery', {
      data: { action: 'join', code: 'ZZZZZZ', name: 'Nope' },
    })
    expect(bad.status()).toBeGreaterThanOrEqual(400)

    const freeApi = await playwright.request.newContext({ baseURL: API_URL })
    const freeCsrf = await apiLogin(freeApi, USERS.free, 'Free Host')
    const blocked = await freeApi.post('/api/games/new-year-mystery', {
      headers: { 'X-CSRF-Token': freeCsrf },
      data: { action: 'create', name: 'Free' },
    })
    expect(blocked.status()).toBe(403)
    const body = await blocked.json()
    expect(String(body.error)).toMatch(/Premium/i)

    await guestApi.dispose()
    await freeApi.dispose()
    await api.dispose()
  })

  test('Snowflake: WEB Premium create + free guest join', async ({ playwright }) => {
    const api = await playwright.request.newContext({ baseURL: API_URL })
    const csrf = await apiLogin(api, USERS.premium1m, 'Snow Host')

    const create = await api.post('/api/games/last-snowflake/create', {
      headers: { 'X-CSRF-Token': csrf },
      data: { name: 'Host', avatar: 'fox' },
    })
    expect(create.ok(), await create.text()).toBeTruthy()
    const created = await create.json()
    assertEveningCode(String(created.view?.code))
    expect(created.token).toBeTruthy()

    const guestApi = await playwright.request.newContext({ baseURL: API_URL })
    const join = await guestApi.post('/api/games/last-snowflake/join', {
      data: { code: created.view.code, name: 'Guest', avatar: 'owl' },
    })
    expect(join.ok(), await join.text()).toBeTruthy()
    const joined = await join.json()
    expect(joined.view?.code).toBe(created.view.code)
    expect(joined.token).toBeTruthy()

    await guestApi.dispose()
    await api.dispose()
  })

  test('UI: Premium host opens mystery lobby via absolute API', async ({ browser }) => {
    const context = await browser.newContext()
    const page = await context.newPage()
    await page.addInitScript(() => {
      sessionStorage.setItem('gnh_legal_sheet_closed', '1')
    })
    const login = await page.request.post(`${BASE_URL}/api/web/auth/dev-login`, {
      data: { telegramId: USERS.premium1m, secret: DEV_SECRET, displayName: 'UI Host' },
    })
    expect(login.ok()).toBeTruthy()
    await page.goto(`${BASE_URL}/new-year-mystery`)
    const later = page.getByRole('button', { name: /Позже/i })
    if (await later.isVisible().catch(() => false)) await later.click()
    await expect(page.locator('.nym, .evening-host')).toBeVisible({ timeout: 25_000 })
    const createBtn = page.getByRole('button', { name: /Создать|создать комнату|Начать/i }).first()
    if (await createBtn.isVisible().catch(() => false)) {
      const nameInput = page.locator('input').first()
      if (await nameInput.isVisible().catch(() => false)) await nameInput.fill('UIHost')
      await createBtn.click()
      await expect(page.getByText(/код|игроки|лобби|комнат/i).first()).toBeVisible({ timeout: 15_000 })
    }
    await context.close()
  })

  test('independent guest browser can open join by code path', async ({ browser }) => {
    const host = await newGuestContext(browser)
    const guest = await newGuestContext(browser)
    const hostPage = await host.newPage()
    const guestPage = await guest.newPage()
    await guestPage.addInitScript(() => {
      sessionStorage.setItem('gnh_legal_sheet_closed', '1')
    })

    const login = await hostPage.request.post(`${BASE_URL}/api/web/auth/dev-login`, {
      data: { telegramId: USERS.lifetime, secret: DEV_SECRET, displayName: 'Life Host' },
    })
    expect(login.ok()).toBeTruthy()
    const csrf = (await host.cookies()).find((c) => c.name === 'gnh_csrf')?.value
    const create = await hostPage.request.post(`${API_URL}/api/games/new-year-mystery`, {
      headers: { 'X-CSRF-Token': csrf! },
      data: { action: 'create', name: 'LifeHost' },
    })
    expect(create.ok(), await create.text()).toBeTruthy()
    const { code } = await create.json()

    await guestPage.goto(`${BASE_URL}/new-year-mystery?room=${code}`)
    const later = guestPage.getByRole('button', { name: /Позже/i })
    if (await later.isVisible().catch(() => false)) await later.click()
    await expect(guestPage.locator('.nym, .evening-host')).toBeVisible({ timeout: 25_000 })

    await host.close()
    await guest.close()
  })
})
