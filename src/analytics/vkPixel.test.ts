// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  disableVkPixel,
  enableVkPixel,
  hitVkPixel,
  isVkPixelActive,
  purgeVkStorage,
  reachVkGoalNow,
  resetVkPixelForTests,
} from './vkPixel'
import { reachVkGoal, reachVkGoalOnce, reportVkPremiumPurchaseConfirmed, resetVkGoalsForTests } from './vkPixelGoals'
import { getVkConsent, setVkConsent } from './vkPixelConsent'
import { isLegalVersionAtLeast, VK_PIXEL_ID } from './vkPixelConfig'

type Item = Record<string, unknown>
const queue = (): Item[] => ((window as unknown as { _tmr?: Item[] })._tmr ?? []) as Item[]
const scripts = () => document.querySelectorAll('script#tmr-code')

function setUrl(path: string) {
  window.history.replaceState({}, '', path)
}

describe('VK pixel loader', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    resetVkGoalsForTests()
    resetVkPixelForTests()
    document.head.innerHTML = '<script></script>'
    setUrl('/')
  })
  afterEach(() => {
    resetVkPixelForTests()
    localStorage.clear()
    setUrl('/')
  })

  it('does nothing without VK consent: no script, no queue, no events', async () => {
    await enableVkPixel()
    hitVkPixel('/games')
    expect(reachVkGoalNow('game_open', { gameId: 'mafia' })).toBe(false)
    expect(await reachVkGoal('premium_view')).toBe(false)
    expect(scripts().length).toBe(0)
    expect(queue().length).toBe(0)
    expect(getVkConsent()).toBe('unknown')
  })

  it('a denied VK choice also loads nothing', async () => {
    setVkConsent('denied')
    await enableVkPixel()
    hitVkPixel('/games')
    expect(scripts().length).toBe(0)
    expect(queue().length).toBe(0)
  })

  it('after consent: one official script tag, pageView with pixel id, no duplicates', async () => {
    setVkConsent('granted')
    await enableVkPixel()
    await enableVkPixel()
    await enableVkPixel()
    expect(scripts().length).toBe(1)
    const script = scripts()[0] as HTMLScriptElement
    expect(script.src).toBe('https://top-fwz1.mail.ru/js/code.js')
    expect(script.async).toBe(true)

    hitVkPixel('/games')
    hitVkPixel('/games')
    const views = queue().filter((i) => i.type === 'pageView')
    expect(views).toHaveLength(1)
    expect(views[0]).toMatchObject({ id: VK_PIXEL_ID, type: 'pageView', url: `${window.location.origin}/games` })
    hitVkPixel('/premium', '/games')
    expect(queue().filter((i) => i.type === 'pageView')).toHaveLength(2)
    expect(queue().at(-1)).toMatchObject({ url: `${window.location.origin}/premium`, referrer: `${window.location.origin}/games` })
  })

  it('sends only sanitized paths: no ids, tokens, query or hash from private screens', async () => {
    setVkConsent('granted')
    await enableVkPixel()
    hitVkPixel('/email/confirm/abc123token')
    hitVkPixel('/mafia/ROOM42/secret')
    const urls = queue().filter((i) => i.type === 'pageView').map((i) => i.url as string)
    expect(urls).toEqual([`${window.location.origin}/email/confirm`, `${window.location.origin}/mafia/ROOM42`])
    expect(urls.join(' ')).not.toMatch(/abc123token|secret/)
  })

  it('does not start on an address with secrets (payment return, tokens, room hash)', async () => {
    setVkConsent('granted')
    for (const url of ['/premium?payment=return', '/x?token=abc', '/#/room/ABCD', '/email/confirm?code=123456']) {
      setUrl(url)
      await enableVkPixel()
      expect(scripts().length).toBe(0)
    }
    setUrl('/?utm_source=vk&utm_medium=cpc')
    await enableVkPixel()
    expect(scripts().length).toBe(1)
  })

  it('keeps allowlisted ads markers only on the first pageView', async () => {
    setUrl('/?utm_source=vk&utm_campaign=autumn')
    setVkConsent('granted')
    await enableVkPixel()
    hitVkPixel('/')
    hitVkPixel('/games')
    const urls = queue().filter((i) => i.type === 'pageView').map((i) => i.url as string)
    expect(urls[0]).toBe(`${window.location.origin}/?utm_source=vk&utm_campaign=autumn`)
    expect(urls[1]).toBe(`${window.location.origin}/games`)
  })

  it('goals: only gameId/planId safe tokens, never emails, ids or payment data', async () => {
    setVkConsent('granted')
    await enableVkPixel()
    hitVkPixel('/')
    expect(
      reachVkGoalNow('premium_payment_start', {
        planId: 'premium_1m',
        email: 'a@b.ru',
        paymentId: 'pay-1',
        telegramId: '123',
        gameId: 'bad id!',
      })
    ).toBe(true)
    const goal = queue().at(-1)!
    expect(goal).toEqual({ type: 'reachGoal', id: Number(VK_PIXEL_ID), goal: 'premium_payment_start', params: { planId: 'premium_1m' } })
    expect(JSON.stringify(queue())).not.toMatch(/a@b\.ru|pay-1|123|bad id/)
  })

  it('game_open / premium_view style goals are deduped within the tab', async () => {
    setVkConsent('granted')
    await enableVkPixel()
    hitVkPixel('/')
    await reachVkGoalOnce('premium_view', 'view')
    await reachVkGoalOnce('premium_view', 'view')
    expect(queue().filter((i) => i.goal === 'premium_view')).toHaveLength(1)
  })

  it('withdrawal stops new events, removes the script, clears pixel cookies/storage and swallows later pushes', async () => {
    setVkConsent('granted')
    await enableVkPixel()
    hitVkPixel('/')
    document.cookie = 'tmr_lvid=abc; path=/'
    document.cookie = 'tmr_detect=0%7C1; path=/'
    document.cookie = 'keep_me=1; path=/'
    localStorage.setItem('tmr_something', '1')
    localStorage.setItem('gnh_other', '1')
    expect(isVkPixelActive()).toBe(true)

    setVkConsent('denied')
    disableVkPixel()
    purgeVkStorage()
    expect(isVkPixelActive()).toBe(false)
    expect(scripts().length).toBe(0)
    expect(document.cookie).not.toContain('tmr_lvid')
    expect(document.cookie).not.toContain('tmr_detect')
    expect(document.cookie).toContain('keep_me=1')
    expect(localStorage.getItem('tmr_something')).toBeNull()
    expect(localStorage.getItem('gnh_other')).toBe('1')

    hitVkPixel('/after')
    expect(reachVkGoalNow('game_open', { gameId: 'mafia' })).toBe(false)
    expect(await reachVkGoal('premium_view')).toBe(false)
    ;(window as unknown as { _tmr: Item[] })._tmr.push({ type: 'pageView', url: 'x' })
    expect(queue().filter((i) => i.url === 'x')).toHaveLength(0)
  })

  it('premium_purchase is only queued through the server-confirmed hook and needs VK consent', async () => {
    // No consent: nothing stored, nothing sent.
    reportVkPremiumPurchaseConfirmed()
    expect(sessionStorage.getItem('gnh_vk_purchase_pending')).toBeNull()
    expect(queue().length).toBe(0)

    setVkConsent('granted')
    await enableVkPixel()
    hitVkPixel('/premium')
    expect(queue().filter((i) => i.goal === 'premium_purchase')).toHaveLength(0)
    reportVkPremiumPurchaseConfirmed()
    await new Promise((r) => setTimeout(r, 0))
    expect(queue().filter((i) => i.goal === 'premium_purchase')).toHaveLength(1)
    expect(sessionStorage.getItem('gnh_vk_purchase_pending')).toBeNull()
    // Nothing queued: a reload or a later page view cannot repeat it.
    await new Promise((r) => setTimeout(r, 0))
    expect(queue().filter((i) => i.goal === 'premium_purchase')).toHaveLength(1)
    expect(JSON.stringify(queue())).not.toMatch(/pay|amount|email/i)
  })

  it('legal edition comparison', () => {
    expect(isLegalVersionAtLeast('2026-11-30.1', '2026-11-30.1')).toBe(true)
    expect(isLegalVersionAtLeast('2026-12-01.1', '2026-11-30.1')).toBe(true)
    expect(isLegalVersionAtLeast('2026-11-26.2', '2026-11-30.1')).toBe(false)
    expect(isLegalVersionAtLeast(undefined, '2026-11-30.1')).toBe(false)
  })
})