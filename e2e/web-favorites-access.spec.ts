import { expect, test } from '@playwright/test'

test('a free catalog favorite offers Premium without adding the game', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('gnh_legal_sheet_closed', '1'))
  await page.route(/\/api\/me(?:\?|$)/, route => route.fulfill({ json: { premium: false } }))
  await page.goto('/games')
  await page.getByRole('button', { name: 'В избранное — Битва умов' }).click()
  await expect(page.getByRole('heading', { name: 'Избранное с Premium' })).toBeVisible()
  expect(await page.evaluate(() => Object.keys(localStorage).some(key => key.startsWith('gnh_web_favorite_game:')))).toBe(false)
})

test('mobile favorites preserves saved questions and syncs saved games between tabs of the same account', async ({ context, page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  let account = 'favorite-collection-a'
  await context.route(/\/api\/web\/session\/(me|ensure)$/, route => route.fulfill({
    json: { ok: true, source: 'web', webAccountId: account, premium: { isPremium: true } },
  }))
  await context.route(/\/api\/me(?:\?|$)/, route => route.fulfill({ json: { premium: true, isLifetime: true } }))
  await context.addInitScript(() => {
    sessionStorage.setItem('gnh_legal_sheet_closed', '1')
    if (!localStorage.getItem('tcg_state')) localStorage.setItem('tcg_state', JSON.stringify({
      premium: true, favorites: { aboutUs: [0] }, progress: {},
    }))
  })

  await page.goto('/games')
  const second = await context.newPage()
  await second.goto('/favorites')
  const add = page.getByRole('button', { name: 'В избранное — Битва умов', exact: true })
  const launch = second.getByRole('link', { name: 'Играть — Битва умов', exact: true })
  await expect(add).toBeEnabled()
  await add.click()
  await expect(launch).toHaveAttribute('href', '/quiz')
  await expect(page.getByRole('button', { name: 'Убрать из избранного — Битва умов' })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('navigation', { name: 'Навигация на телефоне' }).getByRole('link', { name: 'Избранное' }).click()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Играть — Битва умов' })).toBeVisible()
  const oldQuestion = page.locator('.ws-saved-row a')
  await expect(oldQuestion).toHaveAttribute('href', '/play/aboutUs?from=favorites&q=0')
  const questionText = await oldQuestion.locator('span').innerText()
  await page.getByRole('button', { name: 'Назад', exact: true }).click()
  await expect(page).toHaveURL(/\/games$/)

  await launch.click()
  await expect(second).toHaveURL(/\/quiz$/)
  await second.getByRole('link', { name: 'Избранное', exact: true }).click()
  await second.getByRole('button', { name: 'Назад', exact: true }).click()
  await expect(second).toHaveURL(/\/quiz$/)
  await second.goBack()
  await second.getByRole('button', { name: 'Убрать из избранного — Битва умов', exact: true }).click()
  await expect(add).toHaveAttribute('aria-pressed', 'false')
  await second.locator('.ws-saved-row a').click()
  await expect(second.locator('.play-card__text')).toHaveText(questionText)
  await second.getByRole('button', { name: 'Назад', exact: true }).click()
  await second.locator('.ws-saved-row button').click()
  await expect(second.locator('.ws-saved-row')).toHaveCount(0)
  await second.goto('/play/aboutUs?from=favorites&q=0')
  await second.getByRole('button', { name: '⭐ В избранное', exact: true }).click()
  await second.getByRole('button', { name: 'Назад', exact: true }).click()
  await expect(second.locator('.ws-saved-row a span')).toHaveText(questionText)
  await add.click()
  account = 'favorite-collection-b'
  await second.reload()
  await expect(second.getByRole('link', { name: 'Выбрать игру' })).toBeVisible()
  await expect(launch).toHaveCount(0)
})

for (const premium of [true, false]) {
  test('direct favorites waits for the account before ' + (premium ? 'opening saved questions' : 'offering plans'), async ({ page }) => {
    let finish!: () => void
    const responseReady = new Promise<void>(resolve => { finish = resolve })
    await page.route(/\/api\/me(?:\?|$)/, async route => {
      await responseReady
      await route.fulfill({ json: { premium, isLifetime: premium, telegramId: null } })
    })
    await page.addInitScript(() => {
      localStorage.setItem('tcg_state', JSON.stringify({ premium: false, favorites: { aboutUs: [0] }, progress: {} }))
    })
    try {
      await page.goto('/favorites', { waitUntil: 'domcontentloaded' })
      await expect(page.getByText('Проверяем доступ…', { exact: true })).toBeVisible()
      await expect(page).toHaveURL(/\/favorites$/)
      await expect(page.locator('.ws-saved-row')).toHaveCount(0)
    } finally { finish() }
    if (premium) {
      await expect(page.locator('.ws-saved-row a')).toHaveAttribute('href', '/play/aboutUs?from=favorites&q=0')
      await expect(page).toHaveURL(/\/favorites$/)
    } else {
      await expect(page).toHaveURL(/\/premium\?focus=plans/)
    }
  })
}
