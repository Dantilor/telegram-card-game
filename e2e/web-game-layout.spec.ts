import { expect, test, type Page } from '@playwright/test'

test.use({ viewport: { width: 402, height: 665 }, reducedMotion: 'reduce', serviceWorkers: 'block' })

// Exercise real screens and transitions, keeping the rooms and player data local to the test.
test.beforeEach(async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin
  await page.route(url => url.origin !== origin, route => route.abort())
  await page.route(url => url.pathname.startsWith('/api/'), route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/api/me') return route.fulfill({ json: { premium: true, isLifetime: true } })
    if (path === '/api/legal/me') {
      return route.fulfill({ json: { agreement: { active: true }, consents: [], offerAcceptances: [] } })
    }
    if (path === '/api/web/session/me') {
      return route.fulfill({ json: { ok: true, source: 'dev', telegramId: 900002, premium: { isPremium: true } } })
    }
    return route.fulfill({ json: { ok: true, enabled: false } })
  })
})

async function checkHeader(page: Page) {
  const board = page.locator('.ws-board')
  await expect(board.locator('.home-btn').first()).toBeVisible()
  await page.evaluate(async () => { await document.fonts.ready })
  const metrics = await board.evaluate(el => {
    const title = el.querySelector('.ws-phase')!
    const frame = el.getBoundingClientRect()
    const label = title.getBoundingClientRect()
    const controls = Array.from(el.querySelectorAll('.home-btn'), b => b.getBoundingClientRect())
    return {
      center: Math.abs((label.left + label.right - frame.left - frame.right) / 2),
      gap: Math.min(...controls.map(c => Math.max(label.left - c.right, c.left - label.right))),
      overflow: title.scrollWidth - title.clientWidth,
      height: label.height,
    }
  })
  expect.soft(metrics.height).toBeGreaterThan(10)
  expect.soft(metrics.center).toBeLessThan(2)
  expect.soft(metrics.gap, page.url()).toBeGreaterThanOrEqual(7)
  expect.soft(metrics.overflow).toBeLessThanOrEqual(1)
}

async function checkStack(page: Page, selector: string) {
  const item = page.locator(selector)
  await expect(item).toBeVisible()
  const gaps = await item.evaluate(el => {
    const blocks = Array.from(el.children, c => c.getBoundingClientRect()).filter(b => b.height)
    return blocks.slice(1).map((b, i) => b.top - blocks[i].bottom)
  })
  expect(gaps.length).toBeGreaterThan(0)
  expect.soft(Math.min(...gaps), selector + ' gaps ' + gaps.join(', ')).toBeGreaterThanOrEqual(10)
}

test('Game navigation leaves room for stage titles on narrow and wide screens', async ({ page }) => {
  for (const route of ['quiz', 'mafia', 'activity', 'alias', 'truth-dare', 'russia-travel', 'card',
    'phrase-translator', 'who-is-who', 'freebie-trash', 'sabotage']) {
    await page.goto('/' + route)
    for (const width of [402, 320, 561, 820, 1280]) {
      await page.setViewportSize({ width, height: 720 })
      await checkHeader(page)
    }
  }
})

test('Secret roles remain readable after choosing participants', async ({ page }) => {
  await page.goto('/sabotage')
  await page.getByRole('button', { name: '3', exact: true }).click()
  await page.getByRole('button', { name: 'Начать раунд' }).click()
  await expect(page.locator('.ws-phase')).toContainText('Секретные роли')
  await checkHeader(page)
})

test('Deck questions and both navigation buttons stay centered in the game board', async ({ page }) => {
  await page.goto('/card')
  await page.getByText('Вечер вдвоём', { exact: true }).first().click()
  await page.getByText('Реальность нашей пары', { exact: true }).first().click()
  await expect(page.locator('.play-card__text')).toBeVisible()
  for (const width of [320, 402, 820, 1280]) {
    await page.setViewportSize({ width, height: 768 })
    await checkHeader(page)
    const offset = await page.locator('.play-card').evaluate(el => {
      const card = el.getBoundingClientRect()
      const board = el.closest('.ws-board')!.getBoundingClientRect()
      return Math.abs(card.left + card.right - board.left - board.right) / 2
    })
    expect.soft(offset, 'card center at ' + width).toBeLessThan(2)
  }
  await page.locator('.play-page__cta').click()
  await expect(page.locator('.play-page__progress-current')).toHaveText('2')
  await expect(page.locator('.play-page__cta')).toBeEnabled()
  await checkHeader(page)
  await page.locator('.play-page__prev-btn').click()
  await expect(page.locator('.play-page__progress-current')).toHaveText('1')
})

test('Deck advances once if motion is disabled in the middle of a flip', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/play/aboutUs')
  const next = page.locator('.play-page__cta')
  const progress = page.locator('.play-page__progress-current')
  await next.click()
  await expect(progress).toHaveText('2')
  await expect(next).toBeEnabled()
  await page.addStyleTag({ content: '.play-card--leave { animation-duration: 5s !important }' })
  await next.click()
  await expect(page.locator('.play-card--leave')).toBeVisible()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(progress).toHaveText('3')
  await expect(next).toBeEnabled()
  await next.click()
  await expect(progress).toHaveText('4')
})

test('Bunker scenario arrows fit next to the counter and change the scenario', async ({ page }) => {
  await page.goto('/bunker')
  const shelf = page.locator('.bunker-host .shelf')
  const next = shelf.getByRole('button', { name: 'Вперёд по сценариям' })
  await expect(next).toBeVisible()
  for (const width of [320, 360, 375, 402, 820]) {
    await page.setViewportSize({ width, height: 665 })
    const inset = await next.evaluate(button =>
      button.closest('.between')!.getBoundingClientRect().right - button.getBoundingClientRect().right)
    expect.soft(inset, 'scenario controls at ' + width).toBeGreaterThanOrEqual(-1)
  }
  await page.setViewportSize({ width: 320, height: 568 })
  await next.click()
  await expect(shelf.locator('#count')).toHaveText('02 / 06')
  await shelf.getByRole('button', { name: 'Назад по сценариям' }).click()
  await expect(shelf.locator('#count')).toHaveText('01 / 06')
})

async function setUpTeams(page: Page, game: 'activity' | 'alias') {
  await page.clock.install()
  await page.goto('/' + game)
  await page.getByRole('button', { name: game === 'activity' ? 'Эмоции' : 'База' }).click()
  for (const i of [0, 1]) {
    await page.getByPlaceholder('Команда ' + (i + 1)).fill('Группа ' + (i + 1))
    for (const player of ['Миша', 'Оля']) {
      await page.getByPlaceholder('Имя игрока').nth(i).fill(player + i)
      await page.getByRole('button', { name: 'Добавить', exact: true }).nth(i).click()
    }
  }
  await page.getByRole('button', { name: 'Начать раунд' }).click()
}

test('Association scores and the pass button have separate space', async ({ page }) => {
  await setUpTeams(page, 'alias')
  await expect(page.locator('.alias-play__turn-card')).toBeVisible()
  await page.getByRole('button', { name: 'Начать раунд' }).click()
  await expect(page.locator('.alias-play__word-card')).toBeVisible()
  await expect(page.locator('.alias-play__timer-text')).toHaveCSS('color', 'rgb(32, 20, 56)')
  await page.clock.fastForward(61000)
  await checkStack(page, '.alias-play--results')
})

test('Activity timer, word, controls and scores are separate throughout a turn', async ({ page }) => {
  await setUpTeams(page, 'activity')
  await expect(page.locator('.activity-play__turn-info')).toBeVisible()
  await checkStack(page, '.game-page__phase')
  await page.getByRole('button', { name: 'Начать раунд' }).click()
  await expect(page.locator('.activity-play__card')).toBeVisible()
  await checkStack(page, '.game-page__phase')
  await page.getByRole('button', { name: /Угадали/ }).click()
  await page.getByRole('button', { name: /Пропуск/ }).click()
  await page.clock.fastForward(61000)
  await checkStack(page, '.activity-play--results')
  await page.getByRole('button', { name: /следующей команды/ }).click()
  await expect(page.locator('.activity-play__turn-info')).toBeVisible()
})

test('Translation prompts, voting and round results leave room for actions', async ({ page }) => {
  await page.goto('/phrase-translator')
  await page.getByRole('button', { name: 'Начать перевод' }).click()
  await checkStack(page, '.pt__phase-head')
  for (const answer of ['Первый', 'Второй', 'Третий']) {
    await page.locator('textarea').fill(answer)
    await page.getByRole('button', { name: 'Сохранить ответ' }).click()
  }
  await checkStack(page, '.pt__vote-head')
  for (let player = 0; player < 3; player++) {
    await page.locator('.pt__vote-card:not(:disabled)').first().click()
  }
  await checkStack(page, '.pt__body')
  await expect(page.locator('.pt__reveal-text')).toHaveText(['Первый', 'Второй', 'Третий'])
  await expect(page.locator('.pt__reveal-stats')).toHaveCount(3)
  await checkStack(page, '.pt__reveal-list')
  await page.getByRole('button', { name: 'Следующий раунд' }).click()
  await checkStack(page, '.pt__phase-head')
  for (let player = 0; player < 3; player++) {
    await page.getByRole('tab', { name: /Сказать/ }).click()
    await page.getByRole('button', { name: 'Готово, сказал' }).click()
  }
  await expect(page.locator('.pt__discuss')).toBeVisible()
  await expect(page.locator('.pt__reveal-list')).toHaveCount(0)
})

test('Travel and category selection leave space before the main action', async ({ page }) => {
  await page.goto('/russia-travel')
  const ctas = page.locator('.rt-page__deck-cta')
  await expect(ctas.first()).toBeVisible()
  const gaps = await ctas.evaluateAll(buttons => buttons.map(button =>
    button.getBoundingClientRect().top - button.previousElementSibling!.getBoundingClientRect().bottom))
  expect.soft(Math.min(...gaps)).toBeGreaterThanOrEqual(10)
  await page.goto('/freebie-trash')
  await checkStack(page, '.ft > .ft')
})

test('Quiz score rows stay inside their panel with separate backgrounds', async ({ page }) => {
  await page.goto('/quiz')
  await page.locator('.quiz-home__category-card').first().click()
  await page.getByRole('button', { name: 'Начать раунд' }).click()
  for (const index of [0, 1]) await page.locator('.quiz-question__answer').nth(index).click()
  await checkStack(page, '.quiz-result__scores')
  const overflow = await page.locator('.quiz-result__scores').evaluate(el => el.scrollWidth - el.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})

test('The investigation lobby fits the initial and five plus signs inside their badges', async ({ page }) => {
  await page.route('**/api/games/new-year-mystery*', route => route.fulfill({
    json: { stage: -1, host: true, code: '123ABC', token: 'test', players: [{ name: 'Мария', host: true }] },
  }))
  await page.goto('/new-year-mystery')
  const game = page.locator('.nym')
  await game.getByRole('button', { name: /^Создать комнату/ }).click()
  await game.getByLabel('Ваше имя').fill('Мария')
  await game.getByRole('button', { name: 'Создать комнату', exact: true }).click()
  const badges = game.locator('.roster li > :first-child')
  await expect(badges).toHaveCount(6)
  await expect(game.locator('.roster')).toHaveCSS('display', 'grid')
  await page.evaluate(async () => { await document.fonts.ready })
  const spills = await badges.evaluateAll(els => els.filter(el => {
    const badge = el.getBoundingClientRect()
    const range = document.createRange()
    range.selectNodeContents(el)
    const ink = range.getBoundingClientRect()
    const style = getComputedStyle(el)
    if (badge.width > 40 || badge.height < 26 || parseFloat(style.lineHeight) > badge.height) return true
    if (style.color === getComputedStyle(el.parentElement!).color) return true
    // The vacant slot can draw its plus as a centered background without a glyph box.
    if (!ink.height) return !el.parentElement!.classList.contains('empty') || style.backgroundImage === 'none'
    return ink.bottom > badge.bottom || ink.top < badge.top
      || Math.abs(ink.y + ink.height / 2 - badge.y - badge.height / 2) > 3
  }).length)
  expect(spills).toBe(0)
})

test('Mafia lobby leaves space for the code, player list and action', async ({ page }) => {
  const code = '123456'
  const host = { id: '1', name: 'АлександраИвановна', isHost: true, avatar: 1, alive: true }
  await page.addInitScript(code => localStorage.setItem('gnh_mafia_shadows_' + code, JSON.stringify({
    code, token: 'test', hostToken: 'test-host',
  })), code)
  await page.route('**/api/games/mafia-shadows*', route => route.fulfill({
    json: { room: { code, phase: 'lobby', round: 0 }, self: host, players: [host], progress: {}, events: [] },
  }))
  await page.goto('/mafia-shadows?room=' + code)
  const panels = page.locator('.mafia-shadows :is(.share-card, .panel, .host-bar)')
  await expect(panels).toHaveCount(3)
  for (const width of [402, 375, 320, 1280]) {
    await page.setViewportSize({ width, height: 665 })
    const insets = await panels.evaluateAll(els => els.flatMap(el => {
      const box = el.getBoundingClientRect()
      return Array.from(el.children, child => {
        const content = child.getBoundingClientRect()
        return Math.min(content.left - box.left, box.right - content.right)
      })
    }))
    expect.soft(Math.min(...insets), 'side inset at ' + width).toBeGreaterThanOrEqual(10)
    const gap = await page.locator('.mafia-shadows .host-bar').evaluate(bar =>
      bar.firstElementChild!.getBoundingClientRect().top - bar.previousElementSibling!.getBoundingClientRect().bottom)
    expect.soft(gap, 'space below the lobby at ' + width).toBeGreaterThanOrEqual(10)
  }
})

test('The three featured comic books keep their shapes while the artwork loads', async ({ page }) => {
  let resume!: () => void
  const pause = new Promise<void>(resolve => { resume = resolve })
  await page.route('**/comics/*/cover.webp', async route => {
    await pause
    await route.continue()
  })
  await page.goto('/comics', { waitUntil: 'domcontentloaded' })
  const books = page.locator('.featureBook img')
  await expect(books).toHaveCount(3)
  const sizes = () => books.evaluateAll(imgs => imgs.map(img => [img.clientWidth, img.clientHeight]))
  const pending = await sizes()
  resume()
  for (const [width, height] of pending) {
    expect.soft(width).toBeGreaterThan(75)
    expect.soft(height).toBeGreaterThan(width)
  }
  await books.evaluateAll(imgs => Promise.all(imgs.map(img => (img as HTMLImageElement).decode())))
  expect(await sizes()).toEqual(pending)
})

test('A missing comic cover retains a book and the reader still turns pages', async ({ page }) => {
  await page.route('**/comics/series-1/cover.webp', route => route.abort())
  await page.goto('/comics')
  const front = page.locator('.featureBook .comicCover').last()
  await expect(front).toContainText('Серия 1')
  await expect(front.locator('img')).toBeHidden()
  await page.locator('.featureBook').click()
  const reader = page.getByRole('dialog', { name: 'Чтение комикса' })
  await expect(reader.getByRole('img', { name: /страница 1$/ })).toBeVisible()
  await reader.getByRole('button', { name: 'Дальше' }).click()
  await expect(reader.getByRole('img', { name: /страница 2$/ })).toBeVisible()
  await expect(reader.locator('.readSurface')).toHaveAttribute('aria-busy', 'false')
  await reader.getByRole('button', { name: 'Закрыть' }).click()
  await expect(reader).toBeHidden()
})
