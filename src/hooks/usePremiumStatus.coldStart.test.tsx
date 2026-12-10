/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'

const getInitData = vi.fn<() => string>()
const waitForInitData = vi.fn<(ms?: number) => Promise<string>>()
const getMe = vi.fn()
const invalidateMeCache = vi.fn()
const subscribeTelegramSdkReady = vi.fn(() => () => undefined)

vi.mock('../lib/telegram', () => ({
  getInitData: () => getInitData(),
}))

vi.mock('../lib/waitForInitData', () => ({
  waitForInitData: (ms?: number) => waitForInitData(ms),
}))

vi.mock('../lib/telegramSdk', () => ({
  subscribeTelegramSdkReady: (cb: () => void) => subscribeTelegramSdkReady(cb),
}))

vi.mock('../api/subscription', () => ({
  getMe: (...args: unknown[]) => getMe(...args),
  invalidateMeCache: () => invalidateMeCache(),
  ApiAuthError: class ApiAuthError extends Error {
    constructor(message: string) {
      super(message)
      this.name = 'ApiAuthError'
    }
  },
}))

describe('usePremiumStatus cold start', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
    getInitData.mockReset()
    waitForInitData.mockReset()
    getMe.mockReset()
    invalidateMeCache.mockReset()
    subscribeTelegramSdkReady.mockReset().mockImplementation(() => () => undefined)
    vi.resetModules()
  })

  it('keeps loading (not Free) until late initData + /api/me confirm Premium', async () => {
    let ready = false
    getInitData.mockImplementation(() => (ready ? 'signed-late' : ''))
    waitForInitData.mockImplementation(async () => (ready ? 'signed-late' : ''))
    getMe.mockResolvedValue({
      telegramId: 434230321,
      premium: true,
      premiumUntil: '2027-01-07T21:00:00.000Z',
    })

    const { usePremiumStatus } = await import('./usePremiumStatus')
    const { result } = renderHook(() => usePremiumStatus())

    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(result.current.loading).toBe(true)
    expect(result.current.isPremium).toBe(false)
    expect(getMe).not.toHaveBeenCalled()

    ready = true
    await act(async () => {
      await new Promise((r) => setTimeout(r, 700))
    })

    await waitFor(
      () => {
        expect(getMe).toHaveBeenCalled()
        expect(result.current.isPremium).toBe(true)
        expect(result.current.loading).toBe(false)
      },
      { timeout: 3000 },
    )
  })

  it('does not skip /api/me when a Free session cache exists', async () => {
    sessionStorage.setItem(
      'tcg_premium_status',
      JSON.stringify({
        data: { isPremium: false, activeUntil: null },
        ts: Date.now(),
      }),
    )
    getInitData.mockReturnValue('signed')
    waitForInitData.mockResolvedValue('signed')
    getMe.mockResolvedValue({
      telegramId: 434230321,
      premium: true,
      premiumUntil: '2027-01-07T21:00:00.000Z',
    })

    const { usePremiumStatus } = await import('./usePremiumStatus')
    const { result } = renderHook(() => usePremiumStatus())

    await waitFor(() => {
      expect(result.current.isPremium).toBe(true)
      expect(result.current.loading).toBe(false)
    })
    expect(getMe).toHaveBeenCalled()
  })
})
