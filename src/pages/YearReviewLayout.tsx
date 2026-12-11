import { useCallback, useRef, useState } from 'react'
import EveningGameHost from '../games/evening-under-the-tree/EveningGameHost'
import { loadYearReviewAssets } from '../games/evening-under-the-tree/loadEveningAssets'
import PremiumOverlay from '../components/PremiumOverlay'
import { FREE_LIMIT_PER_DECK } from '../config/premium'
import { usePremium } from '../contexts/PremiumContext'
import { isWebShell } from '../config/shell'

declare global {
  interface Window {
    YearReview?: {
      mount: (
        root: HTMLElement,
        options?: {
          homeHref?: string
          showCatalog?: boolean
          showHomeLink?: boolean
          platform?: 'site' | 'telegram'
          isAdult?: () => boolean
          onAdultConfirm?: () => void
          freeLimit?: number
          isPremium?: () => boolean
          onPremiumRequired?: () => void
        },
      ) => () => void
    }
  }
}

const ADULT_KEY = 'gnh-year-review-adult'

function isTelegramPlatform() {
  return Boolean(typeof window !== 'undefined' && window.Telegram?.WebApp)
}

export default function YearReviewLayout() {
  const { isPremium } = usePremium()
  const isPremiumRef = useRef(isPremium)
  isPremiumRef.current = isPremium
  const [premiumOpen, setPremiumOpen] = useState(false)
  const load = useCallback(() => loadYearReviewAssets(), [])
  const mount = useCallback((root: HTMLElement) => {
    if (!window.YearReview?.mount) throw new Error('YearReview module missing')
    // Vanilla Year Review is hash-routed (#/year-review/…). On WEB BrowserRouter the
    // pathname is /year-review, so seed the hash once without a navigation flash.
    if (typeof window !== 'undefined' && !window.location.hash.startsWith('#/year-review')) {
      const url = `${window.location.pathname}${window.location.search}#/year-review`
      window.history.replaceState(null, '', url)
    }
    const web = isWebShell()
    const telegram = !web && isTelegramPlatform()
    return window.YearReview.mount(root, {
      platform: telegram ? 'telegram' : 'site',
      showCatalog: false,
      showHomeLink: false,
      homeHref: '/evening-under-the-tree',
      freeLimit: FREE_LIMIT_PER_DECK,
      isPremium: () => isPremiumRef.current,
      onPremiumRequired: () => setPremiumOpen(true),
      isAdult: () => {
        try {
          return localStorage.getItem(ADULT_KEY) === '1'
        } catch {
          return false
        }
      },
      onAdultConfirm: () => {
        try {
          localStorage.setItem(ADULT_KEY, '1')
        } catch {
          /* ignore */
        }
      },
    })
  }, [])

  return (
    <>
      <EveningGameHost title="Итоги года" load={load} mount={mount} />
      <PremiumOverlay isOpen={premiumOpen} onClose={() => setPremiumOpen(false)} />
    </>
  )
}
