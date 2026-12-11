import { useCallback, useRef, useState } from 'react'
import { getApiBaseUrl } from '../api/client'
import EveningGameHost from '../games/evening-under-the-tree/EveningGameHost'
import { loadLastSnowflakeAssets } from '../games/evening-under-the-tree/loadEveningAssets'
import PremiumOverlay from '../components/PremiumOverlay'
import { usePremium } from '../contexts/PremiumContext'
import { isWebShell } from '../config/shell'
import { getInitData } from '../lib/telegram'

declare global {
  interface Window {
    LastSnowflake?: {
      mount: (
        root: HTMLElement,
        options?: {
          platform?: 'site' | 'telegram'
          route?: 'hash' | 'query' | 'path'
          api?: string
          showCatalog?: boolean
          catalogHref?: string
          botUsername?: string
          miniAppName?: string
          isPremium?: () => boolean
          onPremiumRequired?: () => void
          getInitData?: () => string
        },
      ) => () => void
    }
  }
}

/** Absolute GNH API (same pattern as Infected/Doubles). Override via VITE_EVENING_SNOWFLAKE_API. */
function snowflakeApi() {
  const override = (import.meta.env.VITE_EVENING_SNOWFLAKE_API as string | undefined)?.trim()
  if (override) return override
  return `${getApiBaseUrl()}/api/games/last-snowflake`
}

function isTelegramPlatform() {
  return Boolean(typeof window !== 'undefined' && window.Telegram?.WebApp)
}

export default function LastSnowflakeLayout() {
  const { isPremium } = usePremium()
  const isPremiumRef = useRef(isPremium)
  isPremiumRef.current = isPremium
  const [premiumOpen, setPremiumOpen] = useState(false)
  const load = useCallback(() => loadLastSnowflakeAssets(), [])
  const mount = useCallback((root: HTMLElement) => {
    if (!window.LastSnowflake?.mount) throw new Error('LastSnowflake module missing')
    const web = isWebShell()
    const telegram = !web && isTelegramPlatform()
    return window.LastSnowflake.mount(root, {
      platform: telegram ? 'telegram' : 'site',
      route: web || !telegram ? 'path' : 'query',
      showCatalog: false,
      catalogHref: '/evening-under-the-tree',
      api: snowflakeApi(),
      botUsername:
        (import.meta.env.VITE_TELEGRAM_BOT_USERNAME as string | undefined)?.trim() ||
        'GameNightHostBot',
      miniAppName: (import.meta.env.VITE_TELEGRAM_MINI_APP as string | undefined)?.trim() || 'app',
      isPremium: () => isPremiumRef.current,
      onPremiumRequired: () => setPremiumOpen(true),
      getInitData,
    })
  }, [])

  return (
    <>
      <EveningGameHost title="Последняя снежинка" load={load} mount={mount} />
      <PremiumOverlay isOpen={premiumOpen} onClose={() => setPremiumOpen(false)} />
    </>
  )
}
