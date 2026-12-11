import { useCallback, useRef, useState } from 'react'
import { getApiBaseUrl } from '../api/client'
import EveningGameHost from '../games/evening-under-the-tree/EveningGameHost'
import { loadNewYearMysteryAssets } from '../games/evening-under-the-tree/loadEveningAssets'
import PremiumOverlay from '../components/PremiumOverlay'
import { usePremium } from '../contexts/PremiumContext'
import { isWebShell } from '../config/shell'
import { getInitData } from '../lib/telegram'

declare global {
  interface Window {
    NewYearMystery?: {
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

/** Absolute GNH API (same pattern as Infected/Doubles). Override via VITE_EVENING_MYSTERY_API. */
function mysteryApi() {
  const override = (import.meta.env.VITE_EVENING_MYSTERY_API as string | undefined)?.trim()
  if (override) return override
  return `${getApiBaseUrl()}/api/games/new-year-mystery`
}

function isTelegramPlatform() {
  return Boolean(typeof window !== 'undefined' && window.Telegram?.WebApp)
}

export default function NewYearMysteryLayout() {
  const { isPremium } = usePremium()
  const isPremiumRef = useRef(isPremium)
  isPremiumRef.current = isPremium
  const [premiumOpen, setPremiumOpen] = useState(false)
  const load = useCallback(() => loadNewYearMysteryAssets(), [])
  const mount = useCallback((root: HTMLElement) => {
    if (!window.NewYearMystery?.mount) throw new Error('NewYearMystery module missing')
    const web = isWebShell()
    const telegram = !web && isTelegramPlatform()
    return window.NewYearMystery.mount(root, {
      platform: telegram ? 'telegram' : 'site',
      route: web || !telegram ? 'path' : 'query',
      showCatalog: false,
      catalogHref: '/evening-under-the-tree',
      api: mysteryApi(),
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
      <EveningGameHost title="Кто украл Новый год?" load={load} mount={mount} />
      <PremiumOverlay isOpen={premiumOpen} onClose={() => setPremiumOpen(false)} />
    </>
  )
}
