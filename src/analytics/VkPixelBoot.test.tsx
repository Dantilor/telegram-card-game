// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render } from '@testing-library/react'
import { MemoryRouter, useNavigate } from 'react-router-dom'

vi.mock('./persistVkConsent', () => ({ persistVkConsentEvidence: vi.fn(async () => true) }))

import VkPixelBoot from './VkPixelBoot'
import { persistVkConsentEvidence } from './persistVkConsent'
import { resetVkPixelForTests } from './vkPixel'
import { reportVkPremiumPurchaseConfirmed, resetVkGoalsForTests } from './vkPixelGoals'
import { setVkConsent } from './vkPixelConsent'

type Item = Record<string, unknown>
const queue = (): Item[] => ((window as unknown as { _tmr?: Item[] })._tmr ?? []) as Item[]
const goals = (name: string) => queue().filter((i) => i.goal === name)
const views = () => queue().filter((i) => i.type === 'pageView').map((i) => String(i.url).replace(window.location.origin, ''))

let go: (to: string) => void = () => undefined
function Nav() {
  const nav = useNavigate()
  go = (to) => nav(to)
  return null
}
async function flush() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0))
  })
}
function mount(start = '/games') {
  return render(
    <MemoryRouter initialEntries={[start]}>
      <VkPixelBoot />
      <Nav />
    </MemoryRouter>,
  )
}

describe('VkPixelBoot (WEB, separate from Yandex Metrika)', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_GNH_SHELL', 'web')
    vi.stubEnv('VITE_GNH_VK_PIXEL_ENABLED', '1')
    localStorage.clear()
    sessionStorage.clear()
    resetVkGoalsForTests()
    resetVkPixelForTests()
    document.head.innerHTML = '<script></script>'
    vi.mocked(persistVkConsentEvidence).mockClear()
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllEnvs()
    resetVkPixelForTests()
    localStorage.clear()
  })

  it('without VK consent nothing is loaded or sent, even if Yandex Metrika is granted', async () => {
    localStorage.setItem('gnh_metrika_consent_v2', 'granted')
    mount('/premium')
    await flush()
    act(() => go('/mafia'))
    await flush()
    expect(document.querySelector('script#tmr-code')).toBeNull()
    expect(queue()).toHaveLength(0)
  })

  it('feature flag off: inert even with a stored VK consent', async () => {
    vi.stubEnv('VITE_GNH_VK_PIXEL_ENABLED', '')
    localStorage.setItem('gnh_vk_consent_v1', 'granted')
    mount()
    await flush()
    expect(document.querySelector('script#tmr-code')).toBeNull()
  })

  it('with consent: one script, SPA pageViews, site_visit once, game_open per entry, premium_view once per tab', async () => {
    localStorage.setItem('gnh_vk_consent_v1', 'granted')
    mount('/games')
    await flush()
    expect(document.querySelectorAll('script#tmr-code')).toHaveLength(1)
    expect(goals('site_visit')).toHaveLength(1)
    act(() => go('/mafia'))
    await flush()
    act(() => go('/mafia/roles'))
    await flush()
    expect(goals('game_open')).toHaveLength(1)
    expect(goals('game_open')[0]).toMatchObject({ params: { gameId: 'mafia' } })
    act(() => go('/games'))
    await flush()
    act(() => go('/mafia'))
    await flush()
    expect(goals('game_open')).toHaveLength(2)
    act(() => go('/premium'))
    await flush()
    act(() => go('/games'))
    await flush()
    act(() => go('/premium'))
    await flush()
    expect(goals('premium_view')).toHaveLength(1)
    expect(goals('site_visit')).toHaveLength(1)
    expect(document.querySelectorAll('script#tmr-code')).toHaveLength(1)
    expect(views()).toEqual(['/games', '/mafia', '/mafia/roles', '/games', '/mafia', '/premium', '/games', '/premium'])
    // Never a purchase without the server-confirmed hook.
    expect(goals('premium_purchase')).toHaveLength(0)
  })

  it('granting in the banner starts the pixel in the same SPA session, once', async () => {
    mount('/games')
    await flush()
    expect(queue()).toHaveLength(0)
    await act(async () => {
      setVkConsent('granted')
      await new Promise((r) => setTimeout(r, 0))
    })
    expect(document.querySelectorAll('script#tmr-code')).toHaveLength(1)
    expect(views()).toEqual(['/games'])
    expect(goals('site_visit')).toHaveLength(1)
  })

  it('refusal / revocation stops new events and removes the script', async () => {
    localStorage.setItem('gnh_vk_consent_v1', 'granted')
    mount('/games')
    await flush()
    expect(views()).toEqual(['/games'])
    await act(async () => {
      setVkConsent('denied')
      await new Promise((r) => setTimeout(r, 0))
    })
    expect(document.querySelector('script#tmr-code')).toBeNull()
    act(() => go('/premium'))
    await flush()
    expect(views().filter((v) => v === '/premium')).toHaveLength(0)
    expect(goals('premium_view')).toHaveLength(0)
  })

  it('premium_purchase is delivered once, after the confirmed-payment hook, only with consent', async () => {
    localStorage.setItem('gnh_vk_consent_v1', 'granted')
    mount('/premium')
    await flush()
    expect(goals('premium_purchase')).toHaveLength(0)
    reportVkPremiumPurchaseConfirmed()
    await flush()
    act(() => go('/games'))
    await flush()
    expect(goals('premium_purchase')).toHaveLength(1)
    expect(JSON.stringify(goals('premium_purchase'))).not.toMatch(/pay|amount|email/i)
  })

  it('retries a pending VK withdrawal record once per load', async () => {
    localStorage.setItem('gnh_vk_consent_v1', 'denied')
    localStorage.setItem('gnh_vk_withdraw_pending', '1')
    mount()
    await flush()
    expect(persistVkConsentEvidence).toHaveBeenCalledWith('withdraw')
    expect(localStorage.getItem('gnh_vk_withdraw_pending')).toBeNull()
  })

  it('does not report a private address (email confirmation token) as a page', async () => {
    localStorage.setItem('gnh_vk_consent_v1', 'granted')
    mount('/email/confirm/abc123token')
    await flush()
    expect(views().join(' ')).not.toContain('abc123token')
  })
})