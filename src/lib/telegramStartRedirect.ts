/** Pure helpers for Mini App startapp to in-app route mapping. */

export function isWebLinkStartParam(param: string): boolean {
  return /^wl_[A-Za-z0-9_-]{16,60}$/.test(param.trim())
}

export function isDevicesStartParam(param: string): boolean {
  const trimmed = param.trim()
  return trimmed === 'devices' || trimmed.startsWith('devices')
}

const EVENING_ROOM = /^(nym|lsf)_([A-Fa-f0-9]{6})$/

export function parseEveningStartParam(
  param: string,
): { game: 'new-year-mystery' | 'last-snowflake'; room: string } | null {
  const match = EVENING_ROOM.exec(param.trim())
  if (!match) return null
  return {
    game: match[1] === 'nym' ? 'new-year-mystery' : 'last-snowflake',
    room: match[2].toUpperCase(),
  }
}

/**
 * Where a launch startapp should send the user once.
 * Returns null when already on the target screen or param is unrelated.
 * Evening room invites use nym_XXXXXX / lsf_XXXXXX (does not block Home paint —
 * caller runs after waitForTelegramStartParam).
 */
export function resolveTelegramStartRedirectPath(
  param: string,
  hash: string
): string | null {
  const trimmed = param.trim()
  if (!trimmed) return null

  if (isWebLinkStartParam(trimmed)) {
    if (hash.includes('/link-web')) return null
    return '/link-web'
  }

  if (isDevicesStartParam(trimmed)) {
    if (hash.includes('/devices') || hash.includes('/link-web')) return null
    return '/devices'
  }

  const evening = parseEveningStartParam(trimmed)
  if (evening) {
    const marker = `/${evening.game}`
    if (hash.includes(marker) && hash.toUpperCase().includes(evening.room)) return null
    return `/${evening.game}?room=${evening.room}`
  }

  return null
}
