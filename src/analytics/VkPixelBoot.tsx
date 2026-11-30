import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { isVkPixelFeatureEnabled } from './vkPixelFeature'
import {
  clearVkWithdrawPending,
  getVkConsent,
  hasVkWithdrawPending,
  subscribeVkConsent,
} from './vkPixelConsent'
import { gameIdFromPath, isGameOpenPath, normalizeMetrikaPath } from './metrikaPath'
import { disableVkPixel, enableVkPixel, hitVkPixel, purgeVkStorage } from './vkPixel'
import {
  clearVkPurchasePending,
  flushVkPurchase,
  reachVkGoal,
  reachVkGoalOnce,
  reachVkSiteVisitOnce,
} from './vkPixelGoals'
import { persistVkConsentEvidence } from './persistVkConsent'

/** Game currently "open"; game_open fires on entering a game, not on every screen inside it. */
let currentGameId: string | undefined

async function trackPath(pathname: string, referer: string | null): Promise<string> {
  const path = normalizeMetrikaPath(pathname)
  const gameId = isGameOpenPath(path) ? gameIdFromPath(path) : undefined
  const enteringGame = gameId !== undefined && gameId !== currentGameId
  currentGameId = gameId
  await enableVkPixel()
  hitVkPixel(path, referer ?? undefined)
  await reachVkSiteVisitOnce()
  if (enteringGame && gameId) {
    const delivered = await reachVkGoal('game_open', { gameId })
    // Skipped on a private URL: let the next screen of the same game count it.
    if (!delivered && currentGameId === gameId) currentGameId = undefined
  }
  if (path === '/premium' || path.startsWith('/premium/')) {
    await reachVkGoalOnce('premium_view', 'view')
  }
  await flushVkPurchase()
  return path
}

/**
 * WEB-only: load the VK pixel after a separate VK consent, send SPA pageViews and goals.
 * Renders nothing. Mini App never mounts this component. Independent of Yandex Metrika.
 */
export default function VkPixelBoot() {
  const location = useLocation()
  const prevPathRef = useRef<string | null>(null)
  const pathRef = useRef(location.pathname)
  pathRef.current = location.pathname

  useEffect(() => {
    if (!isVkPixelFeatureEnabled()) return

    let cancelled = false
    const applyConsent = () => {
      const state = getVkConsent()
      if (state !== 'granted') {
        currentGameId = undefined
        clearVkPurchasePending()
        disableVkPixel()
        // Explicit refusal: also clear any leftover pixel cookies/storage.
        if (state === 'denied') purgeVkStorage()
        return
      }
      void (async () => {
        const path = await trackPath(pathRef.current, prevPathRef.current)
        if (!cancelled) prevPathRef.current = path
      })()
    }

    applyConsent()
    // A withdrawal applied locally but not yet recorded on the server is retried once per load.
    if (hasVkWithdrawPending()) {
      void persistVkConsentEvidence('withdraw').then((saved) => {
        if (saved) clearVkWithdrawPending()
      })
    }
    const unsubscribe = subscribeVkConsent(() => {
      if (cancelled) return
      applyConsent()
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!isVkPixelFeatureEnabled()) return
    if (getVkConsent() !== 'granted') {
      currentGameId = undefined
      prevPathRef.current = normalizeMetrikaPath(location.pathname)
      return
    }
    let cancelled = false
    void (async () => {
      const path = await trackPath(location.pathname, prevPathRef.current)
      if (!cancelled) prevPathRef.current = path
    })()
    return () => {
      cancelled = true
    }
    // search/hash are deps so the pixel can start once a private URL becomes safe.
  }, [location.pathname, location.search, location.hash])

  return null
}