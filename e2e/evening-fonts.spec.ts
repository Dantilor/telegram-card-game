import { expect, test } from '@playwright/test'
import { BASE_URL } from './helpers'

for (const game of [
  { path: '/new-year-mystery', root: '.nym', serif: 'Prata' },
  { path: '/last-snowflake', root: '.lsf', serif: 'PT Serif' },
]) {
  for (const network of ['unavailable', 'pending'] as const) {
    test(`${game.path} opens the guest lobby with ${network} Google Fonts`, async ({ page }) => {
      let releaseFont!: () => void
      const release = new Promise<void>((resolve) => { releaseFont = resolve })
      await page.route('https://fonts.googleapis.com/**', async (route) => {
        if (network === 'pending') await release
        await route.abort()
      })
      await page.addInitScript(() => sessionStorage.setItem('gnh_legal_sheet_closed', '1'))
      try {
        await page.goto(`${BASE_URL}${game.path}`, { waitUntil: 'domcontentloaded' })
        const lobby = page.locator(game.root)
        const join = lobby.getByRole('button', { name: 'Присоединиться по коду' })
        await expect(join).toBeVisible()
        const serif = await lobby.evaluate((node) => getComputedStyle(node).getPropertyValue('--serif'))
        expect(serif).toContain(game.serif)
        await join.click()
        await expect(lobby.getByRole('button', { name: 'Войти в комнату' })).toBeVisible()
      } finally {
        releaseFont()
        await page.unrouteAll({ behavior: 'wait' })
      }
    })
  }
}
