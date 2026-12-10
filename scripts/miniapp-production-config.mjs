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
 * Only these source commits may be built/published via workflow_dispatch
 * until the allow-list is updated in an explicit release PR.
 * Live production frontend (2026-12-10): cold-start opt on acbbee08 tip.
 *
 * Auto-deploy push gate uses MINIAPP_PROD_DEPLOY_BRANCH instead (see below).
 */
export const MINIAPP_PROD_ALLOWED_SOURCE_SHAS = [
  '03f691b62b005d0c9a0d7c3e145f275f2a544cc7',
]

/** Protected production branch for push-triggered Yandex Mini App deploys. */
export const MINIAPP_PROD_DEPLOY_BRANCH = 'prod/miniapp'

export function isAllowedMiniappSourceSha(value) {
  const raw = String(value ?? '').trim().toLowerCase()
  if (!/^[0-9a-f]{7,40}$/.test(raw)) return false
  return MINIAPP_PROD_ALLOWED_SOURCE_SHAS.some(
    (allowed) => allowed === raw || allowed.startsWith(raw) || raw.startsWith(allowed)
  )
}

/**
 * Push auto-deploy is allowed only from the protected prod branch.
 * workflow_dispatch continues to use the SHA allow-list (or this branch tip).
 */
export function isMiniappProdDeployBranch(refOrBranch) {
  const raw = String(refOrBranch ?? '')
    .trim()
    .replace(/^refs\/heads\//, '')
  return raw === MINIAPP_PROD_DEPLOY_BRANCH
}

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
