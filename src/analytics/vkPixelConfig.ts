/** VK Pixel (VK Реклама / top.mail.ru) — WEB shell only. Pixel created in the VK Ads cabinet. */

export const VK_PIXEL_ID = '3825232'
export const VK_PIXEL_SCRIPT_URL = 'https://top-fwz1.mail.ru/js/code.js'
/** Same element id as the official snippet, so a second insertion is impossible. */
export const VK_PIXEL_SCRIPT_ELEMENT_ID = 'tmr-code'

/**
 * Minimal privacy edition that describes the VK pixel. Until it is the ACTIVE edition
 * (published by the owner), VK is never offered and never loaded. Keep in sync with server.
 */
export const VK_REQUIRED_PRIVACY_VERSION = '2026-11-30.1'

/** Goals sent via `_tmr.push({type:'reachGoal'})`. Create matching goals in the VK Ads cabinet. */
export const VK_GOALS = [
  'site_visit',
  'game_open',
  'premium_view',
  'premium_payment_start',
  'premium_purchase',
] as const

export type VkGoal = (typeof VK_GOALS)[number]

/** Safe gameId / planId tokens only. */
export const VK_SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9_-]{0,80}$/

/** `YYYY-MM-DD.N` editions compare chronologically; non-matching input never satisfies a minimum. */
export function isLegalVersionAtLeast(version: unknown, minimum: string): boolean {
  const parse = (v: unknown): [string, number] | null => {
    if (typeof v !== 'string') return null
    const m = /^(\d{4}-\d{2}-\d{2})\.(\d+)$/.exec(v)
    return m ? [m[1], Number(m[2])] : null
  }
  const a = parse(version)
  const b = parse(minimum)
  if (!a || !b) return false
  if (a[0] !== b[0]) return a[0] > b[0]
  return a[1] >= b[1]
}