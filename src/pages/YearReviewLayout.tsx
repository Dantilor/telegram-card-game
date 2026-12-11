import { useCallback, useState } from 'react'
import EveningGameHost from '../games/evening-under-the-tree/EveningGameHost'
import { loadYearReviewAssets } from '../games/evening-under-the-tree/loadEveningAssets'
import PremiumOverlay from '../components/PremiumOverlay'
import { FREE_LIMIT_PER_DECK } from '../config/premium'
import { usePremium } from '../contexts/PremiumContext'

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
  const [premiumOpen, setPremiumOpen] = useState(false)
  const load = useCallback(() => loadYearReviewAssets(), [])
  const mount = useCallback(
    (root: HTMLElement) => {
      if (!window.YearReview?.mount) throw new Error('YearReview module missing')
      const telegram = isTelegramPlatform()
      return window.YearReview.mount(root, {
        platform: telegram ? 'telegram' : 'site',
        showCatalog: false,
        showHomeLink: false,
        homeHref: '#/evening-under-the-tree',
        freeLimit: FREE_LIMIT_PER_DECK,
        isPremium: () => isPremium,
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
    },
    [isPremium],
  )

  return (
    <>
      <EveningGameHost title="Итоги года" load={load} mount={mount} />
      <PremiumOverlay isOpen={premiumOpen} onClose={() => setPremiumOpen(false)} />
    </>
  )
}
