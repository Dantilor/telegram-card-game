/**
 * Confirmed Telegram Mini App production API (Timeweb).
 * Do not switch hosts here without an explicit release decision.
 */
export const MINIAPP_PROD_API_ORIGIN = 'https://dantilor-telegram-card-game-3706.twc1.net'
export const MINIAPP_BLOCKED_RENDER_HOST = 'telegram-card-game.onrender.com'
export const MINIAPP_WEB_PROMO_URL = 'https://play.gamenighthost.ru/'
export const MINIAPP_PROD_BASE = '/'
/** Public hashed assets CDN (HTML shell stays on Timeweb Mini App origin). */
export const MINIAPP_ASSET_CDN_ORIGIN = 'https://aa4ae2ad-c230-42fc-955e-6af1d74ed427.selcdn.net'

export function normalizeApiOrigin(value) {
  return String(value ?? '').trim().replace(/\/$/, '')
}
