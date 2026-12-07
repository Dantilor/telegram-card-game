/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const getInitData = vi.fn()
const ensureTelegramSdkLoaded = vi.fn(() => Promise.resolve(true))
const isTelegramSdkReady = vi.fn(() => false)

vi.mock('./telegram', () => ({
  getInitData: () => getInitData(),
}))

vi.mock('./telegramSdk', () => ({
  ensureTelegramSdkLoaded: () => ensureTelegramSdkLoaded(),
  isTelegramSdkReady: () => isTelegramSdkReady(),
  TELEGRAM_SDK_READY_EVENT: 'gnh:telegram-sdk-ready',
}))

describe('waitForInitData', () => {
  beforeEach(() => {
    vi.resetModules()
    getInitData.mockReset()
    ensureTelegramSdkLoaded.mockClear()
    isTelegramSdkReady.mockReturnValue(false)
  })

  it('returns immediately when initData is already present', async () => {
    getInitData.mockReturnValue('already')
    const { waitForInitData } = await import('./waitForInitData')
    await expect(waitForInitData(500, 20)).resolves.toBe('already')
  })

  it('resolves when initData appears after the SDK ready event', async () => {
    getInitData.mockReturnValue('')
    const { waitForInitData } = await import('./waitForInitData')
    const pending = waitForInitData(1000, 20)
    window.setTimeout(() => {
      getInitData.mockReturnValue('late-signed')
      window.dispatchEvent(new Event('gnh:telegram-sdk-ready'))
    }, 30)
    await expect(pending).resolves.toBe('late-signed')
    expect(ensureTelegramSdkLoaded).toHaveBeenCalled()
  })

  it('coalesces concurrent waiters into one shared promise', async () => {
    getInitData.mockReturnValue('')
    const { waitForInitData } = await import('./waitForInitData')
    const a = waitForInitData(1000, 20)
    const b = waitForInitData(1000, 20)
    expect(a).toBe(b)
    window.setTimeout(() => {
      getInitData.mockReturnValue('shared-signed')
      window.dispatchEvent(new Event('gnh:telegram-sdk-ready'))
    }, 20)
    await expect(Promise.all([a, b])).resolves.toEqual(['shared-signed', 'shared-signed'])
    expect(ensureTelegramSdkLoaded).toHaveBeenCalled()
  })

  it('extends the shared deadline when a longer waiter joins', async () => {
    vi.useFakeTimers()
    getInitData.mockReturnValue('')
    const { waitForInitData } = await import('./waitForInitData')
    const short = waitForInitData(300, 20)
    const long = waitForInitData(1200, 20)
    expect(short).toBe(long)

    await vi.advanceTimersByTimeAsync(400)
    expect(getInitData).toHaveBeenCalled()
    // Still pending after the short budget — extended by the longer joiner.
    let settled = false
    void short.then(() => {
      settled = true
    })
    await vi.advanceTimersByTimeAsync(0)
    expect(settled).toBe(false)

    getInitData.mockReturnValue('extended-signed')
    await vi.advanceTimersByTimeAsync(900)
    await expect(Promise.all([short, long])).resolves.toEqual(['extended-signed', 'extended-signed'])
    vi.useRealTimers()
  })
})
