import { getInitData } from './telegram'
import { ensureTelegramSdkLoaded, isTelegramSdkReady, TELEGRAM_SDK_READY_EVENT } from './telegramSdk'

/**
 * Telegram WebApp script may finish after first paint on slow links.
 * Concurrent callers (Premium, Legal, apiGet, WEB link restore) share one waiter.
 * Joiners with a longer budget extend the shared deadline — Premium's 3s must not
 * cut off WEB restore's 4s / apiGet's 3.5s.
 */
type SharedWait = {
  promise: Promise<string>
  deadline: number
  timer: number
  interval: number
  resolve: (value: string) => void
  settled: boolean
  onReady: () => void
}

let shared: SharedWait | null = null

function clearSharedTimers(current: SharedWait): void {
  window.clearInterval(current.interval)
  window.clearTimeout(current.timer)
  window.removeEventListener(TELEGRAM_SDK_READY_EVENT, current.onReady)
}

function finishShared(value: string): void {
  const current = shared
  if (!current || current.settled) return
  current.settled = true
  clearSharedTimers(current)
  shared = null
  current.resolve(value)
}

export function waitForInitData(timeoutMs = 2500, intervalMs = 50): Promise<string> {
  const existing = getInitData()
  if (existing) return Promise.resolve(existing)

  ensureTelegramSdkLoaded().catch(() => undefined)

  const now = Date.now()
  const wantDeadline = now + Math.max(0, timeoutMs)

  if (shared && !shared.settled) {
    if (wantDeadline > shared.deadline) {
      shared.deadline = wantDeadline
      window.clearTimeout(shared.timer)
      shared.timer = window.setTimeout(
        () => finishShared(getInitData()),
        Math.max(0, shared.deadline - Date.now()),
      )
    }
    return shared.promise
  }

  let resolve!: (value: string) => void
  const promise = new Promise<string>((r) => {
    resolve = r
  })

  const onReady = () => {
    const value = getInitData()
    if (value) finishShared(value)
  }

  const interval = window.setInterval(onReady, intervalMs)
  const timer = window.setTimeout(() => finishShared(getInitData()), Math.max(0, wantDeadline - now))

  shared = {
    promise,
    deadline: wantDeadline,
    timer,
    interval,
    resolve,
    settled: false,
    onReady,
  }

  window.addEventListener(TELEGRAM_SDK_READY_EVENT, onReady)
  if (isTelegramSdkReady()) onReady()

  return promise
}
