/**
 * Sticky CDN-down after one Selectel blip forced all assets onto flaky Timeweb.
 * Keep a short TTL so the next launch/chunk can re-probe CDN while fallback still works.
 */
export const GNH_CDN_DOWN_KEY = 'gnh_cdn_down'
export const GNH_CDN_DOWN_AT_KEY = 'gnh_cdn_down_at'
/** After this window, prefer CDN again (controlled re-probe).
 * Keep short: sticky CDN-down forces flaky Timeweb origin and prolongs hangs. */
export const GNH_CDN_DOWN_TTL_MS = 25_000

export function markCdnDown(now = Date.now()): void {
  try {
    window.sessionStorage.setItem(GNH_CDN_DOWN_KEY, '1')
    window.sessionStorage.setItem(GNH_CDN_DOWN_AT_KEY, String(now))
  } catch {
    // Private WebViews may deny storage.
  }
}

export function clearCdnDown(): void {
  try {
    window.sessionStorage.removeItem(GNH_CDN_DOWN_KEY)
    window.sessionStorage.removeItem(GNH_CDN_DOWN_AT_KEY)
  } catch {
    // ignore
  }
}

/** True only while within TTL of the last markCdnDown. Expired flags are cleared. */
export function isCdnDown(now = Date.now()): boolean {
  try {
    if (window.sessionStorage.getItem(GNH_CDN_DOWN_KEY) !== '1') return false
    const at = Number(window.sessionStorage.getItem(GNH_CDN_DOWN_AT_KEY) || 0)
    if (!Number.isFinite(at) || at <= 0 || now - at > GNH_CDN_DOWN_TTL_MS) {
      clearCdnDown()
      return false
    }
    return true
  } catch {
    return false
  }
}
