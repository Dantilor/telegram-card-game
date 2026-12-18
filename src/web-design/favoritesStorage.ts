const updated = 'gnh-web-favorites-updated'
const fallback = new Map<string, string>()

export function subscribeToFavorites(listener: () => void) {
  window.addEventListener(updated, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(updated, listener)
    window.removeEventListener('storage', listener)
  }
}

export function readFavoritesStorage(key: string) {
  if (fallback.has(key)) return fallback.get(key) ?? null
  try { return localStorage.getItem(key) } catch { return null }
}

export function writeFavoritesStorage(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
    fallback.delete(key)
  } catch {
    fallback.set(key, value ?? '')
  }
  window.dispatchEvent(new Event(updated))
}
