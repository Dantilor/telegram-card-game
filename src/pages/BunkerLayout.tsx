import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getApiBaseUrl } from '../api/client'
import HomeButton from '../components/HomeButton'
import BackButton from '../components/BackButton'
import PremiumOverlay from '../components/PremiumOverlay'
import { usePremium } from '../contexts/PremiumContext'
import { getInitData } from '../lib/telegram'
import { haptic } from '../utils/telegram'
import '../styles/GamePageShell.css'
import './BunkerHost.css'

type BunkerController = {
  back: () => 'handled' | 'exit'
  inSession: () => boolean
  destroy: () => void
}

declare global {
  interface Window {
    Bunker?: {
      mount: (
        root: HTMLElement,
        options?: {
          platform?: 'site' | 'telegram'
          api?: string
          assets?: string
          room?: string
          botUsername?: string
          miniAppName?: string
          isPremium?: () => boolean
          onPremiumRequired?: () => void
          getInitData?: () => string
        },
      ) => BunkerController
    }
  }
}

function bunkerApi() {
  const override = (import.meta.env.VITE_BUNKER_API as string | undefined)?.trim()
  if (override) return override
  return `${getApiBaseUrl()}/api/games/bunker`
}

function isTelegramPlatform() {
  return Boolean(typeof window !== 'undefined' && window.Telegram?.WebApp)
}

function loadCss(href: string): Promise<void> {
  const existing = document.querySelector<HTMLLinkElement>(`link[data-bunker-css="${href}"]`)
  if (existing) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    link.dataset.bunkerCss = href
    link.onload = () => resolve()
    link.onerror = () => reject(new Error(`css_failed:${href}`))
    document.head.appendChild(link)
  })
}

function loadScript(src: string, marker: string): Promise<void> {
  const existing = document.querySelector<HTMLScriptElement>(`script[${marker}]`)
  if (existing) {
    return existing.dataset.ready === '1'
      ? Promise.resolve()
      : new Promise((resolve, reject) => {
          existing.addEventListener('load', () => resolve(), { once: true })
          existing.addEventListener('error', () => reject(new Error(`script_failed:${src}`)), {
            once: true,
          })
        })
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.async = false
    script.setAttribute(marker, '')
    script.onload = () => {
      script.dataset.ready = '1'
      resolve()
    }
    script.onerror = () => reject(new Error(`script_failed:${src}`))
    document.body.appendChild(script)
  })
}

function publicAsset(path: string) {
  const base = String(import.meta.env.BASE_URL || '/').replace(/\/?$/, '/')
  return `${base}${path.replace(/^\//, '')}`
}

const BUNKER_ASSET_REV = 'premium-cta-stack-6'

export function loadBunkerAssets() {
  const rev = `?v=${BUNKER_ASSET_REV}`
  return Promise.all([
    loadCss(publicAsset(`bunker/style.css${rev}`)),
    loadScript(publicAsset(`bunker/catalog.js${rev}`), 'data-bunker-catalog').then(() =>
      loadScript(publicAsset(`bunker/app.js${rev}`), 'data-bunker-app'),
    ),
  ])
}

export default function BunkerLayout() {
  const mountRef = useRef<HTMLDivElement>(null)
  const controllerRef = useRef<BunkerController | null>(null)
  const navigate = useNavigate()
  const { isPremium } = usePremium()
  const isPremiumRef = useRef(isPremium)
  isPremiumRef.current = isPremium
  const [premiumOpen, setPremiumOpen] = useState(false)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)

  const onBack = useCallback(() => {
    haptic('light')
    try {
      const result = controllerRef.current?.back?.()
      if (result === 'handled') return
    } catch {
      /* fall through to catalog */
    }
    // Always go to games catalog — never history.back() (unreliable on Mini App / LAN).
    navigate('/games', { replace: true })
  }, [navigate])

  useEffect(() => {
    type TgChrome = {
      setHeaderColor?: (color: string) => void
      setBackgroundColor?: (color: string) => void
      BackButton?: { show?: () => void; hide?: () => void; onClick?: (cb: () => void) => void }
    }
    const tg = window.Telegram?.WebApp as TgChrome | undefined
    try {
      tg?.setHeaderColor?.('#091015')
      tg?.setBackgroundColor?.('#070e12')
      tg?.BackButton?.show?.()
      const handler = () => onBack()
      tg?.BackButton?.onClick?.(handler)
      return () => {
        try {
          tg?.BackButton?.hide?.()
        } catch {
          /* ignore */
        }
      }
    } catch {
      return undefined
    }
  }, [onBack])

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    setError(null)

    void (async () => {
      try {
        await loadBunkerAssets()
        if (cancelled || !mountRef.current) return
        if (!window.Bunker?.mount) throw new Error('Bunker module missing')
        const room = new URLSearchParams(window.location.hash.split('?')[1] || '').get('room') || ''
        const controller = window.Bunker.mount(mountRef.current, {
          platform: isTelegramPlatform() ? 'telegram' : 'site',
          api: bunkerApi(),
          assets: publicAsset('bunker/'),
          room: room || undefined,
          botUsername:
            (import.meta.env.VITE_TELEGRAM_BOT_USERNAME as string | undefined)?.trim() ||
            'GameNightHostBot',
          miniAppName:
            (import.meta.env.VITE_TELEGRAM_MINI_APP as string | undefined)?.trim() || 'app',
          // Production: only real Premium. No local/LAN bypass in release builds.
          isPremium: () => isPremiumRef.current,
          onPremiumRequired: () => setPremiumOpen(true),
          getInitData,
        })
        if (cancelled) {
          controller.destroy()
          return
        }
        controllerRef.current = controller
        setStatus('ready')
      } catch (reason) {
        if (cancelled) return
        setStatus('error')
        setError(reason instanceof Error ? reason.message : 'Не удалось загрузить игру')
      }
    })()

    return () => {
      cancelled = true
      try {
        controllerRef.current?.destroy()
      } catch {
        /* ignore */
      }
      controllerRef.current = null
    }
  }, [])

  return (
    <div className="game-page-shell bunker-shell">
      <div className="gnh-game-nav">
        <BackButton onClick={onBack} className="bunker-nav-btn" />
        <HomeButton className="bunker-nav-btn" />
      </div>
      {status === 'loading' && <div className="bunker-status">Открываем «Бункер»…</div>}
      {status === 'error' && (
        <div className="bunker-error">
          <p>{error || 'Ошибка загрузки'}</p>
          <button type="button" onClick={() => window.location.reload()}>
            Повторить
          </button>
        </div>
      )}
      <div ref={mountRef} className="bunker-mount" hidden={status !== 'ready'} />
      <PremiumOverlay isOpen={premiumOpen} onClose={() => setPremiumOpen(false)} />
    </div>
  )
}
