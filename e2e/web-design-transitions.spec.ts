import { expect, test } from '@playwright/test'

for (const width of [1440, 768, 390, 320]) {
  test(`return from an online game, open favorites and change Premium plans at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width > 800 ? 1000 : 844 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/sled')
    const agreement = page.locator('.legal-choice')
    await agreement.waitFor()
    if (await agreement.isVisible()) await agreement.getByRole('button', { name: 'Принимаю соглашение' }).click()
    if (width <= 850) {
      await page.locator('.sled-nav').getByRole('button', { name: 'Назад' }).click()
      await expect(page).toHaveURL(/\/games$/)
    }
    await page.locator('header a[href="/premium"]:visible').click()
    await page.getByRole('link', { name: 'Профиль', exact: true }).click()
    const portrait = page.getByRole('button', { name: 'Сменить аватар' })
    await expect(portrait).toBeVisible()
    await expect.poll(() => portrait.evaluate(el => {
      const box = el.getBoundingClientRect()
      return Math.abs(box.height - box.width) < 1 && getComputedStyle(el).clipPath === 'none'
    })).toBe(true)
    await page.getByRole('button', { name: 'Помощь', exact: true }).click()
    await page.getByRole('button', { name: /Пропал Premium/ }).click()
    await expect(page.locator('.webHelpAnswer').first()).toBeVisible()

    const favorites = page.getByRole('link', { name: 'Избранное', exact: true })
    await favorites.focus()
    await favorites.press('Enter')
    const title = page.getByRole('heading', { name: 'Избранное с Premium', exact: true })
    await expect(title).toBeFocused()
    await expect(page.getByRole('link', { name: 'Premium', exact: true })).toHaveAttribute('aria-current', 'page')
    await page.getByRole('button', { name: 'Приостановить показ игр' }).click()
    await page.getByRole('button', { name: 'Следующая игра Premium' }).click()
    const caption = await page.locator('.filmCaption strong').innerText()
    const plan = page.locator('[data-action="select-plan"]').first()
    await plan.click()
    await expect(plan).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-action="choose-plan"]')).toHaveAttribute('data-plan', (await plan.getAttribute('data-plan'))!)
    await page.getByRole('button', { name: 'Увеличить компанию' }).click()
    await expect(page.locator('.gnh-stepper output')).toHaveText('7')
    await expect(page.locator('.filmCaption strong')).toHaveText(caption.replace(/\s+/g, ' '))
    await expect(page.getByRole('button', { name: 'Продолжить показ игр' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Во что сыграть' })).toBeVisible()
    await page.getByText('Вопросы о Premium', { exact: true }).scrollIntoViewIfNeeded()
    const overflow = await page.locator('.pageScroll').evaluate(el => el.scrollWidth - el.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
  })
}

for (const premium of [true, false]) {
  test('starting a paid game waits for ' + (premium ? 'active Premium' : 'confirmed free access'), async ({ page }) => {
    let release!: () => void
    const hold = new Promise<void>(resolve => { release = resolve })
    await page.addInitScript(() => sessionStorage.setItem('gnh_legal_sheet_closed', '1'))
    await page.route(/\/api\/me(?:\?|$)/, async route => {
      await hold
      await route.fulfill({ json: { premium, isLifetime: premium } })
    })
    try {
      await page.goto('/freebie-trash')
      await page.locator('.ft__category-card').first().click()
      await page.getByRole('button', { name: 'Открыть карточку' }).click()
      await expect(page).toHaveURL(/\/freebie-trash$/)
      await expect(page.locator('.ft__card-text')).toHaveCount(0)
    } finally { release() }
    if (premium) await expect(page.locator('.ft__card-text')).toBeVisible()
    else await expect(page).toHaveURL(/\/premium\?focus=plans/)
  })
}

test('a guest can read the privacy policy directly before accepting the agreement', async ({ page }) => {
  await page.goto('/legal/privacy')
  await expect(page.locator('.legal-doc__scroll p, .legal-doc__scroll pre').first()).toBeVisible()
  await expect(page.locator('.legal-choice')).toHaveCount(0)
  await page.getByRole('link', { name: 'Главная', exact: true }).first().click()
  await expect(page.locator('.legal-choice')).toBeVisible()
})

for (const width of [390, 1240]) {
  test('wheel stays on its axle and lands on the displayed game at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.addInitScript(() => sessionStorage.setItem('gnh_legal_sheet_closed', '1'))
    await page.goto('/wheel')
    const rotor = page.locator('[data-wheel-rotor]')
    const sectors = rotor.locator(':scope > [data-game-id]')
    await expect(sectors).toHaveCount(6)
    const initialGames = await sectors.locator('title').allTextContents()
    for (let spin = 0; spin < 2; spin++) {
      await page.getByRole('button', { name: 'Вращать колесо' }).click()
      await expect(rotor.locator('animateTransform')).toHaveCount(1)
      const motion = await rotor.evaluate(async el => {
        const rotor = el as unknown as SVGGElement
        const positions = []
        for (let i = 0; i < 6; i++) {
          await new Promise(resolve => setTimeout(resolve, 140))
          const frame = rotor.ownerSVGElement!.getScreenCTM()!
          const matrix = frame.inverse().multiply(rotor.getScreenCTM()!)
          positions.push({ drift: Math.hypot(matrix.e, matrix.f), angle: Math.atan2(matrix.b, matrix.a) })
        }
        return positions
      })
      expect(Math.max(...motion.map(sample => sample.drift))).toBeLessThan(0.5)
      expect(new Set(motion.map(sample => sample.angle)).size).toBeGreaterThan(1)
      await expect(page.locator('.landed strong')).toBeVisible()
      expect(await sectors.locator('title').allTextContents()).toEqual(initialGames)
      const topTitle = await sectors.evaluateAll(els => {
        const y = (el: Element) => new DOMPoint(0, -112).matrixTransform((el as SVGGraphicsElement).getScreenCTM()!).y
        return els.sort((a, b) => y(a) - y(b))[0].querySelector('title')!.textContent!
      })
      await expect(page.locator('.landed strong')).toHaveText(topTitle)
    }
  })
}
