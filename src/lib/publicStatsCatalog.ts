import { apiGet } from './api'

const STATS_CACHE_TTL_MS = 10 * 60 * 1000

let statsCache: { usersCount: number; ts: number } | null = null
let statsPromise: Promise<number> | null = null

/**
 * Shared /api/public-stats fetch. Home (and any future surface) share one
 * in-flight GET. Caller AbortSignal cannot cancel the shared request.
 */
export async function fetchPublicUserCount(signal?: AbortSignal): Promise<number> {
  if (signal?.aborted) {
    throw Object.assign(new Error('aborted'), { name: 'AbortError' })
  }
  if (statsCache && Date.now() - statsCache.ts < STATS_CACHE_TTL_MS) {
    return statsCache.usersCount
  }
  if (!statsPromise) {
    statsPromise = (async () => {
      try {
        const data = await apiGet<{ usersCount: number }>('/api/public-stats', {
          retry: { profile: 'background' },
        })
        if (!Number.isSafeInteger(data.usersCount) || data.usersCount < 0) {
          throw Object.assign(new Error('stats_unavailable'), { status: 503 })
        }
        statsCache = { usersCount: data.usersCount, ts: Date.now() }
        return data.usersCount
      } finally {
        statsPromise = null
      }
    })()
  }
  const usersCount = await statsPromise
  if (signal?.aborted) {
    throw Object.assign(new Error('aborted'), { name: 'AbortError' })
  }
  return usersCount
}

/** Test helper — do not use in product UI. */
export function __resetPublicStatsCatalogForTests(): void {
  statsCache = null
  statsPromise = null
}
