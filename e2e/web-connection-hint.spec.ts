import { expect, test, type Page } from '@playwright/test'

const plansPath = /\/api\/plans(?:\?|$)/
const plans = [{ id: 'web-90', title: '90 дней', priceRub: 499, durationDays: 90 }]

async function servePlans(page: Page, delayMs = 0) {
  await page.addInitScript(() => sessionStorage.setItem('gnh_legal_sheet_closed', '1'))
  await page.route(/\/api\/me(?:\?|$)/, route => route.fulfill({ json: { premium: false } }))
  await page.route(plansPath, async route => {
    if (delayMs) await new Promise(resolve => setTimeout(resolve, delayMs))
    await route.fulfill({ json: { ok: true, plans } })
  })
}

for (const width of [320, 390]) {
  test(`slow tariff request shows a dismissible mobile connection hint once at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await servePlans(page, 3500)
    const hint = page.getByRole('complementary', { name: 'Подсказка о соединении' })
    await Promise.all([page.waitForRequest(plansPath), page.goto('/premium')])
    await expect(hint).toHaveCount(0)
    await expect(hint.getByRole('status')).toContainText('Если включён VPN', { timeout: 6000 })

    const close = hint.getByRole('button', { name: 'Закрыть подсказку о соединении' })
    await expect(close).toBeInViewport({ ratio: 1 })
    const geometry = await hint.evaluate(el => ({
      left: el.getBoundingClientRect().left,
      right: el.getBoundingClientRect().right,
      overflow: el.scrollWidth - el.clientWidth,
    }))
    expect(geometry.left).toBeGreaterThanOrEqual(0)
    expect(geometry.right).toBeLessThanOrEqual(width)
    expect(geometry.overflow).toBeLessThanOrEqual(1)
    await close.focus()
    await close.press('Enter')
    await expect(hint).toHaveCount(0)

    await page.goto('/games')
    await Promise.all([page.waitForResponse(plansPath), page.goto('/premium')])
    await expect(hint).toHaveCount(0)
  })
}

test('quick tariff request does not show the connection hint', async ({ page }) => {
  await page.clock.install()
  await servePlans(page)
  await Promise.all([page.waitForResponse(plansPath), page.goto('/premium')])
  await page.clock.fastForward(4000)
  await expect(page.getByRole('complementary', { name: 'Подсказка о соединении' })).toHaveCount(0)
})
