import { useCallback } from 'react'
import EveningGameHost from '../games/evening-under-the-tree/EveningGameHost'
import { loadNewYearMysteryAssets } from '../games/evening-under-the-tree/loadEveningAssets'

declare global {
  interface Window {
    NewYearMystery?: {
      mount: (
        root: HTMLElement,
        options?: {
          platform?: 'site' | 'telegram'
          route?: 'hash' | 'query'
          api?: string
          showCatalog?: boolean
          catalogHref?: string
        },
      ) => () => void
    }
  }
}

/** DevBot proxy → local in-memory mystery server. Override via VITE_EVENING_MYSTERY_API. */
const MYSTERY_API =
  (import.meta.env.VITE_EVENING_MYSTERY_API as string | undefined)?.trim() || '/__evening/mystery/api'

export default function NewYearMysteryLayout() {
  const load = useCallback(() => loadNewYearMysteryAssets(), [])
  const mount = useCallback((root: HTMLElement) => {
    if (!window.NewYearMystery?.mount) throw new Error('NewYearMystery module missing')
    return window.NewYearMystery.mount(root, {
      platform: 'site',
      route: 'query',
      showCatalog: false,
      catalogHref: '#/evening-under-the-tree',
      api: MYSTERY_API,
    })
  }, [])

  return <EveningGameHost title="Кто украл Новый год?" load={load} mount={mount} />
}
