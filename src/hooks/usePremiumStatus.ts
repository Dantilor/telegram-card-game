import { useState, useEffect, useCallback, useRef } from 'react'
import { getInitData } from '../lib/telegram'
import { waitForInitData } from '../lib/waitForInitData'
import { subscribeTelegramSdkReady } from '../lib/telegramSdk'
import { getMe, invalidateMeCache, ApiAuthError } from '../api/subscription'
import { defaultUserState } from '../data/types'
import { devLog, devWarn } from '../utils/devLog'

const CACHE_KEY = 'tcg_premium_status'
const CACHE_TTL_MS = 5 * 60 * 1000 // 5 minutes
const PREMIUM_POLL_INTERVAL_MS = 2000
const PREMIUM_POLL_MAX_ATTEMPTS = 15
const EXPECTING_PAYMENT_FLAG = 'tcg_expecting_payment'
const EXPECTING_PAYMENT_MAX_AGE_MS = 120000 // 2 min
/** Keep waiting for late Telegram initData on cold start (Main Mini App / Fullscreen). */
const INIT_DATA_RETRY_MS = [500, 1_200, 2_500, 4_000, 6_500, 10_000]
/** Controlled retries after transient network failures (no Premium invent). */
const NETWORK_RETRY_MS = [800, 2_000, 4_000, 8_000]

function clearCache(): void {
  try {
    sessionStorage.removeItem(CACHE_KEY)
  } catch {
    // ignore
  }
}
const STATE_KEY = 'tcg_state'

type PremiumStatus = {
  isPremium: boolean
  activeUntil: string | null
}

function readCache(): PremiumStatus | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const { data, ts } = JSON.parse(raw) as { data: PremiumStatus; ts: number }
    if (Date.now() - ts > CACHE_TTL_MS) return null
    return data
  } catch {
    return null
  }
}

function writeCache(data: PremiumStatus): void {
  try {
    sessionStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ data, ts: Date.now() })
    )
  } catch {
    // ignore
  }
}

function updateTcgState(isPremium: boolean): void {
  try {
    const raw = localStorage.getItem(STATE_KEY)
    const state = raw ? JSON.parse(raw) : { ...defaultUserState }
    state.premium = isPremium
    localStorage.setItem(STATE_KEY, JSON.stringify(state))
    window.dispatchEvent(
      new CustomEvent('tcg_premium_updated', { detail: { premium: isPremium } })
    )
  } catch {
    // ignore
  }
}

export function usePremiumStatus(): {
  isPremium: boolean
  activeUntil: string | null
  loading: boolean
  authError: boolean
  authError401: boolean
  serverError503: boolean
  refetch: () => void
  refresh: () => Promise<{ isPremium: boolean; activeUntil: string | null } | null>
} {
  const mountedRef = useRef(true)
  /** Monotonic generation so an older /api/me cannot overwrite a newer result. */
  const fetchGenRef = useRef(0)
  const retryTimerRef = useRef<number | null>(null)
  const networkAttemptRef = useRef(0)
  const initAttemptRef = useRef(0)
  const fetchStatusRef = useRef<(bypass: boolean) => Promise<PremiumStatus | null>>(async () => null)

  const [state, setState] = useState<{
    isPremium: boolean
    activeUntil: string | null
    loading: boolean
    authError: boolean
    authError401: boolean
    serverError503: boolean
  }>(() => {
    const cached = readCache()
    if (cached) {
      // Prior server-confirmed snapshot only — still revalidated on mount.
      return {
        isPremium: cached.isPremium,
        activeUntil: cached.activeUntil,
        loading: true,
        authError: false,
        authError401: false,
        serverError503: false,
      }
    }
    // Unverified: not Free. Home keeps «Проверяем…» until /api/me confirms.
    return {
      isPremium: false,
      activeUntil: null,
      loading: true,
      authError: false,
      authError401: false,
      serverError503: false,
    }
  })

  const clearRetryTimer = useCallback(() => {
    if (retryTimerRef.current != null) {
      window.clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }
  }, [])

  const doneLoading = useCallback((data: {
    isPremium: boolean
    activeUntil: string | null
    authError?: boolean
    authError401?: boolean
    serverError503?: boolean
    loading?: boolean
  }) => {
    if (mountedRef.current) {
      setState({
        isPremium: data.isPremium,
        activeUntil: data.activeUntil,
        loading: data.loading ?? false,
        authError: data.authError ?? false,
        authError401: data.authError401 ?? false,
        serverError503: data.serverError503 ?? false,
      })
    }
  }, [])

  const scheduleRetry = useCallback((kind: 'init' | 'network') => {
    clearRetryTimer()
    if (kind === 'init') {
      const attempt = initAttemptRef.current
      if (attempt >= INIT_DATA_RETRY_MS.length) {
        // Exhausted: still not signed — show auth error, do not cache Free as confirmed.
        doneLoading({
          isPremium: false,
          activeUntil: null,
          authError: true,
          authError401: false,
          serverError503: false,
          loading: false,
        })
        return
      }
      const delay = INIT_DATA_RETRY_MS[attempt]
      initAttemptRef.current = attempt + 1
      retryTimerRef.current = window.setTimeout(() => {
        void fetchStatusRef.current(true)
      }, delay)
      return
    }
    const attempt = networkAttemptRef.current
    if (attempt >= NETWORK_RETRY_MS.length) {
      return
    }
    const delay = NETWORK_RETRY_MS[attempt]
    networkAttemptRef.current = attempt + 1
    retryTimerRef.current = window.setTimeout(() => {
      void fetchStatusRef.current(true)
    }, delay)
  }, [clearRetryTimer, doneLoading])

  const fetchStatus = useCallback(async (bypassCache = false): Promise<PremiumStatus | null> => {
    const gen = ++fetchGenRef.current

    // Soft-apply prior server snapshot for instant UI, but never skip network.
    const cached = readCache()
    if (cached && mountedRef.current) {
      updateTcgState(cached.isPremium)
      setState((s) => ({
        ...s,
        isPremium: cached.isPremium,
        activeUntil: cached.activeUntil,
        loading: true,
        authError: false,
        authError401: false,
        serverError503: false,
      }))
    } else if (bypassCache && mountedRef.current) {
      setState((s) => ({ ...s, loading: true }))
    }

    // Cold start: initData can arrive after WebApp/Fullscreen is ready — do not finalize Free.
    let initData = getInitData()
    if (!initData) {
      initData = await waitForInitData(3_000)
    }
    if (gen !== fetchGenRef.current) return null

    if (!initData) {
      devLog('[TCG] Premium: waiting for initData (not marking Free)')
      if (mountedRef.current) {
        setState((s) => ({
          ...s,
          loading: true,
          authError: false,
          authError401: false,
          serverError503: false,
        }))
      }
      scheduleRetry('init')
      return null
    }

    // Signed session present — reset init retry budget; keep network budget until success.
    initAttemptRef.current = 0

    try {
      invalidateMeCache()
      const me = await getMe({ bypassCache: true })
      if (gen !== fetchGenRef.current) return null
      const data: PremiumStatus = {
        isPremium: Boolean(me.premium),
        activeUntil: me.premiumUntil ?? null,
      }
      // Only persist server-confirmed status (including explicit Free).
      writeCache(data)
      updateTcgState(data.isPremium)
      networkAttemptRef.current = 0
      clearRetryTimer()
      devLog('[TCG] Premium:', data.isPremium ? 'active' : 'inactive')
      doneLoading({ ...data, authError: false, authError401: false, serverError503: false, loading: false })
      return data
    } catch (e) {
      if (gen !== fetchGenRef.current) return null
      devWarn('[TCG] Premium fetch failed:', e instanceof Error ? e.message : e)
      const err = e as Error & { status?: number }
      const authError401 = e instanceof ApiAuthError || err.status === 401
      const prior = readCache()

      if (authError401) {
        // Likely premature initData — keep checking, do not cache Free.
        doneLoading({
          isPremium: prior?.isPremium ?? false,
          activeUntil: prior?.activeUntil ?? null,
          authError: true,
          authError401: true,
          serverError503: false,
          loading: !prior,
        })
        scheduleRetry('init')
        return prior
      }

      // Transient network/5xx: keep last confirmed snapshot; otherwise stay «checking».
      if (prior) {
        doneLoading({
          isPremium: prior.isPremium,
          activeUntil: prior.activeUntil,
          authError: true,
          authError401: false,
          serverError503: err.status === 503,
          loading: false,
        })
      } else if (mountedRef.current) {
        setState((s) => ({
          ...s,
          loading: true,
          authError: true,
          authError401: false,
          serverError503: err.status === 503,
        }))
      }
      scheduleRetry('network')
      return prior
    }
  }, [clearRetryTimer, doneLoading, scheduleRetry])

  fetchStatusRef.current = fetchStatus

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      clearRetryTimer()
    }
  }, [clearRetryTimer])

  useEffect(() => {
    void fetchStatus(true)
  }, [fetchStatus])

  useEffect(() => {
    return subscribeTelegramSdkReady(() => {
      initAttemptRef.current = 0
      void fetchStatus(true)
    })
  }, [fetchStatus])

  useEffect(() => {
    const onOnline = () => {
      networkAttemptRef.current = 0
      void fetchStatus(true)
    }
    window.addEventListener('online', onOnline)
    return () => window.removeEventListener('online', onOnline)
  }, [fetchStatus])

  const premiumPollingRef = useRef(false)

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      networkAttemptRef.current = 0
      void fetchStatus(true)
      try {
        const raw = sessionStorage.getItem(EXPECTING_PAYMENT_FLAG)
        if (!raw || premiumPollingRef.current) return
        const ts = Number(raw)
        if (!Number.isFinite(ts) || Date.now() - ts > EXPECTING_PAYMENT_MAX_AGE_MS) return
        premiumPollingRef.current = true
        let attempts = 0
        const run = async () => {
          while (attempts < PREMIUM_POLL_MAX_ATTEMPTS) {
            attempts += 1
            try {
              invalidateMeCache()
              const me = await getMe({ bypassCache: true })
              if (me.premium) {
                sessionStorage.removeItem(EXPECTING_PAYMENT_FLAG)
                clearCache()
                void fetchStatus(true)
                premiumPollingRef.current = false
                return
              }
            } catch {
              // ignore
            }
            if (attempts < PREMIUM_POLL_MAX_ATTEMPTS) {
              await new Promise((r) => setTimeout(r, PREMIUM_POLL_INTERVAL_MS))
            }
          }
          sessionStorage.removeItem(EXPECTING_PAYMENT_FLAG)
          premiumPollingRef.current = false
        }
        void run()
      } catch {
        // ignore
      }
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [fetchStatus])

  useEffect(() => {
    const onSync = () => {
      clearCache()
      invalidateMeCache()
      networkAttemptRef.current = 0
      initAttemptRef.current = 0
      void fetchStatus(true)
    }
    window.addEventListener('tcg_premium_sync', onSync)
    return () => window.removeEventListener('tcg_premium_sync', onSync)
  }, [fetchStatus])

  const refresh = useCallback(async (): Promise<PremiumStatus | null> => {
    clearCache()
    invalidateMeCache()
    networkAttemptRef.current = 0
    initAttemptRef.current = 0
    return fetchStatus(true)
  }, [fetchStatus])

  return {
    isPremium: state.isPremium,
    activeUntil: state.activeUntil,
    loading: state.loading,
    authError: state.authError,
    authError401: state.authError401,
    serverError503: state.serverError503,
    refetch: () => {
      void fetchStatus(true)
    },
    refresh,
  }
}
