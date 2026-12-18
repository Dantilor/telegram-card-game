import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { readFavoritesStorage, subscribeToFavorites, writeFavoritesStorage } from './favoritesStorage'

function decode<T>(raw: string | null, initial: T): T {
  try { return raw ? JSON.parse(raw) ?? initial : initial } catch { return initial }
}

/** Commit before routing and merge with the most recent Premium, progress and favorites. */
export function useWebCardState<T>(key: string, initial: T): [T, (v: T | ((previous: T) => T)) => void] {
  const raw = useSyncExternalStore(subscribeToFavorites, () => readFavoritesStorage(key), () => null)
  const state = useMemo(() => decode(raw, initial), [raw, initial])
  const save = useCallback((update: T | ((previous: T) => T)) => {
    const previous = decode(readFavoritesStorage(key), initial)
    const value = typeof update === 'function' ? (update as (previous: T) => T)(previous) : update
    if (value === previous) return
    writeFavoritesStorage(key, JSON.stringify(value))
  }, [key, initial])
  return [state, save]
}
