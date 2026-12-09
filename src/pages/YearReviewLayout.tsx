import { useCallback } from 'react'
import EveningGameHost from '../games/evening-under-the-tree/EveningGameHost'
import { loadYearReviewAssets } from '../games/evening-under-the-tree/loadEveningAssets'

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
        },
      ) => () => void
    }
  }
}

const ADULT_KEY = 'gnh-year-review-adult'

export default function YearReviewLayout() {
  const load = useCallback(() => loadYearReviewAssets(), [])
  const mount = useCallback((root: HTMLElement) => {
    if (!window.YearReview?.mount) throw new Error('YearReview module missing')
    return window.YearReview.mount(root, {
      platform: 'site',
      showCatalog: false,
      showHomeLink: false,
      homeHref: '#/evening-under-the-tree',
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

  return <EveningGameHost title="Итоги года" load={load} mount={mount} />
}
