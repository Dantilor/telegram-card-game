const thresholdMs = 3000
const noticeEvent = 'gnh:slow-web-load'
const seenKey = 'gnh_connection_hint_seen'
let shown = false

function notify() {
  if (shown || document.visibilityState !== 'visible' || navigator.onLine === false) return
  try {
    if (sessionStorage.getItem(seenKey)) return
    sessionStorage.setItem(seenKey, '1')
  } catch { /* Keep the in-memory limit when storage is unavailable. */ }
  shown = true
  window.dispatchEvent(new Event(noticeEvent))
}

/** Call only for loads a visitor is waiting on. Background polling is excluded. */
export function watchWebLoad() {
  if (shown || typeof document === 'undefined' || document.hidden) return
  const timer = window.setTimeout(notify, thresholdMs)
  function stop() {
    window.clearTimeout(timer)
    document.removeEventListener('visibilitychange', stop)
  }
  document.addEventListener('visibilitychange', stop, { once: true })
  return stop
}

export function listenForSlowWebLoad(show: () => void) {
  window.addEventListener(noticeEvent, show)
  // The app can only measure the initial document transfer after JavaScript starts.
  const [navigation] = performance.getEntriesByType?.('navigation') ?? []
  const transfer = navigation as PerformanceNavigationTiming | undefined
  if (transfer?.requestStart && transfer.responseEnd - transfer.requestStart >= thresholdMs) notify()
  return () => window.removeEventListener(noticeEvent, show)
}
