import { useCallback } from 'react'
import EveningGameHost from '../games/evening-under-the-tree/EveningGameHost'
import { loadLastSnowflakeAssets } from '../games/evening-under-the-tree/loadEveningAssets'

declare global {
  interface Window {
    LastSnowflake?: {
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

/** DevBot proxy → local in-memory snowflake server. Override via VITE_EVENING_SNOWFLAKE_API. */
const SNOWFLAKE_API =
  (import.meta.env.VITE_EVENING_SNOWFLAKE_API as string | undefined)?.trim() ||
  '/__evening/snowflake/api'

export default function LastSnowflakeLayout() {
  const load = useCallback(() => loadLastSnowflakeAssets(), [])
  const mount = useCallback((root: HTMLElement) => {
    if (!window.LastSnowflake?.mount) throw new Error('LastSnowflake module missing')
    return window.LastSnowflake.mount(root, {
      platform: 'site',
      route: 'query',
      showCatalog: false,
      catalogHref: '#/evening-under-the-tree',
      api: SNOWFLAKE_API,
    })
  }, [])

  return <EveningGameHost title="Последняя снежинка" load={load} mount={mount} />
}
