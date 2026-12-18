import { test, expect, type Page } from '@playwright/test'
import { BASE_URL } from './helpers'

async function expectBottomNavigation(page: Page, bottomInset: number) {
  const nav = page.getByRole('navigation', { name: 'Навигация на телефоне' })
  await expect(nav).toBeVisible()
  await expect.poll(() => nav.evaluate(node => {
    const viewport = window.visualViewport
    // On iOS the initial layout viewport can itself end at the top of the gap.
    const standalone = window.matchMedia('(display-mode: standalone)').matches
    const bottom = standalone ? window.screen.height : (viewport ? viewport.offsetTop + viewport.height : window.innerHeight)
    return Math.abs(node.getBoundingClientRect().bottom - bottom)
  })).toBeLessThanOrEqual(1)
  const geometry = await nav.evaluate(node => ({
    controlsBottom: Math.max(...Array.from(node.querySelectorAll('a'), link => link.getBoundingClientRect().bottom)),
    barBottom: node.getBoundingClientRect().bottom,
    lastPixel: node.contains(document.elementFromPoint(window.innerWidth / 2, window.innerHeight - 1)),
  }))
  expect(geometry.barBottom - geometry.controlsBottom).toBeGreaterThanOrEqual(bottomInset - 1)
  expect(geometry.lastPixel).toBe(true)
}

test.describe('iPhone WEB navigation', () => {
  test.use({ viewport: { width: 402, height: 874 }, screen: { width: 402, height: 874 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 })

  for (const mode of ['standalone', 'browser'] as const) {
    test(`navigation reaches the viewport edge in ${mode} mode`, async ({ page, context, browserName }) => {
      await page.addInitScript(() => {
        sessionStorage.setItem('gnh_legal_sheet_closed', '1')
        localStorage.setItem('gnh_web_welcome_v1', '1')
      })
      // Chromium exposes device insets through CDP. WebKit supplies them on the device.
      const bottomInset = browserName === 'chromium' && mode === 'standalone' ? 34 : 0
      if (browserName === 'chromium') {
        const cdp = await context.newCDPSession(page)
        await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: mode }] })
        await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: bottomInset ? 62 : 0, bottom: bottomInset } })
      }
      for (const route of ['/', '/games', '/comics', '/profile', '/premium']) {
        await page.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded' })
        await expectBottomNavigation(page, bottomInset)
        const scroller = page.locator('.gnh-design > .pageScroll')
        await scroller.evaluate(node => { node.scrollTop = node.scrollHeight })
        await expectBottomNavigation(page, bottomInset)
      }
      await page.setViewportSize({ width: 874, height: 402 })
      await expect(page.getByRole('link', { name: 'Каталог', exact: true }).first()).toBeVisible()
      await page.setViewportSize({ width: 402, height: 874 })
      await expectBottomNavigation(page, bottomInset)
    })
  }
})
