import { getInitData } from './telegram'
import { ensureTelegramSdkLoaded, isTelegramSdkReady, TELEGRAM_SDK_READY_EVENT } from './telegramSdk'

/**
 * Telegram WebApp script may finish after first paint on slow links.
 * Concurrent callers (Premium, Legal, apiGet) share one in-flight waiter.
 * Not `async`: callers must receive the same Promise instance when coalesced.
 */
let inFlight: Promise<string> | null = null

export function waitForInitData(timeoutMs = 2500, intervalMs = 50): Promise<string> {
  const existing = getInitData()
  if (existing) return Promise.resolve(existing)

  if (inFlight) return inFlight

  ensureTelegramSdkLoaded().catch(() => undefined)

  inFlight = new Promise<string>((resolve) => {
    let settled = false
    const finish = (value: string) => {
      if (settled) return
      settled = true
      cleanup()
      inFlight = null
      resolve(value)
    }

    const tick = () => {
      const value = getInitData()
      if (value) finish(value)
    }

    const onReady = () => tick()
    const interval = window.setInterval(tick, intervalMs)
    const timer = window.setTimeout(() => finish(getInitData()), timeoutMs)

    const cleanup = () => {
      window.clearInterval(interval)
      window.clearTimeout(timer)
      window.removeEventListener(TELEGRAM_SDK_READY_EVENT, onReady)
    }

    window.addEventListener(TELEGRAM_SDK_READY_EVENT, onReady)
    if (isTelegramSdkReady()) tick()
  })

  return inFlight
}
