import { expect, test } from '@playwright/test'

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
