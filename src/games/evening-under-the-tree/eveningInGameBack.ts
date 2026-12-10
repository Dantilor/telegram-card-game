/**
 * Step-back inside evening games before leaving to the collection hub.
 * Returns true when the in-game screen handled the back action.
 */
export function tryEveningInGameBack(): boolean {
  const hash = typeof window !== 'undefined' ? window.location.hash.split('?')[0] : ''

  // Year Review: question / favorites / age → categories
  if (hash.startsWith('#/year-review/') && hash !== '#/year-review') {
    window.location.hash = '#/year-review'
    return true
  }

  const handler = (window as Window & { __GNH_EVENING_HOST_BACK__?: () => boolean }).__GNH_EVENING_HOST_BACK__
  if (typeof handler === 'function') {
    try {
      return Boolean(handler())
    } catch {
      return false
    }
  }

  return false
}

export function setEveningHostBackHandler(handler: (() => boolean) | null) {
  const w = window as Window & { __GNH_EVENING_HOST_BACK__?: () => boolean }
  if (handler) w.__GNH_EVENING_HOST_BACK__ = handler
  else delete w.__GNH_EVENING_HOST_BACK__
}
