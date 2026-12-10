/**
 * Confirmed Telegram Mini App production endpoints.
 * Do not switch hosts here without an explicit release decision.
 */
export const MINIAPP_PROD_API_ORIGIN = 'https://dantilor-telegram-card-game-3706.twc1.net'
export const MINIAPP_BLOCKED_RENDER_HOST = 'telegram-card-game.onrender.com'
/** Public WEB shell (not Mini App static). */
export const MINIAPP_WEB_PROMO_URL = 'https://play.gamenighthost.ru/'
export const MINIAPP_PROD_BASE = '/'

/**
 * Current production Mini App website (Yandex Object Storage bucket website).
 * BotFather Menu Button points here after 2026-12-10 cutover.
 */
export const MINIAPP_PROD_STATIC_ORIGIN = 'https://gamenight-miniapp-test.website.yandexcloud.net'
export const MINIAPP_PROD_STATIC_URL = `${MINIAPP_PROD_STATIC_ORIGIN}/`
export const MINIAPP_PROD_S3_BUCKET = 'gamenight-miniapp-test'

/**
 * Legacy Timeweb Mini App host (rollback target). Keep reachable until soak + env cutover done.
 * Must not appear as the active VITE/API target in new Yandex builds.
 */
export const MINIAPP_LEGACY_A2CC_ORIGIN = 'https://dantilor-telegram-card-game-a2cc.twc1.net'

/**
 * Historical Selectel CDN used by older Timeweb Mini App HTML shells.
 * New Yandex builds must not inject this origin (same-origin assets only).
 */
export const MINIAPP_ASSET_CDN_ORIGIN = 'https://aa4ae2ad-c230-42fc-955e-6af1d74ed427.selcdn.net'

export function normalizeApiOrigin(value) {
  return String(value ?? '').trim().replace(/\/$/, '')
}
