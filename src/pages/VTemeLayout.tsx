import { useCallback, useEffect, useRef, useState } from 'react'
import { getApiBaseUrl } from '../api/client'
import HomeButton from '../components/HomeButton'
import BackButton from '../components/BackButton'
import PremiumOverlay from '../components/PremiumOverlay'
import { usePremium } from '../contexts/PremiumContext'
import { getInitData } from '../lib/telegram'
import { useBack } from '../hooks/useBack'
import { tryEveningInGameBack } from '../games/evening-under-the-tree/eveningInGameBack'
import {
  applyEveningTelegramChrome,
  EVENING_TG_CHROME,
} from '../games/evening-under-the-tree/eveningTelegramChrome'
import '../styles/GamePageShell.css'
import './VTemeHost.css'

declare global {
  interface Window {
    VTeme?: {
      mount: (
        root: HTMLElement,
        options?: {
          platform?: 'site' | 'telegram'
          route?: 'hash' | 'query' | 'path'
          base?: string
          api?: string
          assets?: string
          showCatalog?: boolean
          catalogHref?: string
          storageKey?: string
          botUsername?: string
          miniAppName?: string
          isPremium?: () => boolean
          onPremiumRequired?: () => void
          getInitData?: () => string
        },
      ) => () => void
      tile?: (base?: string) => string
    }
  }
}

function vTemeApi() {
  const override = (import.meta.env.VITE_V_TEME_API as string | undefined)?.trim()
  if (override) return override
  return `${getApiBaseUrl()}/api/games/v-teme`
}

function isTelegramPlatform() {
  return Boolean(typeof window !== 'undefined' && window.Telegram?.WebApp)
}

function loadCss(href: string): Promise<void> {
  const existing = document.querySelector<HTMLLinkElement>(`link[data-vteme-css="${href}"]`)
  if (existing) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    link.dataset.vtemeCss = href
    link.onload = () => resolve()
    link.onerror = () => reject(new Error(`css_failed:${href}`))
    document.head.appendChild(link)
  })
}

function loadScript(src: string): Promise<void> {
  const existing = document.querySelector<HTMLScriptElement>('script[data-vteme]')
  if (existing) {
    return existing.dataset.vtemeReady === '1'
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
    script.dataset.vteme = ''
    script.onload = () => {
      script.dataset.vtemeReady = '1'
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

export function loadVTemeAssets() {
  return Promise.all([
    loadCss(publicAsset('v-teme/style.css?v=banner-grad-1')),
    loadScript(publicAsset('v-teme/app.js?v=premium-cta-1')),
  ]).then(() => undefined)
}

/**
 * Mini App host for «Ты вообще в теме?».
 * Nav matches Infected / Doubles / Mafia Shadows / Sled: GamePageShell pills
 * (Back left, Home right). Not EveningGameHost — keeps original game art intact.
 */
export default function VTemeLayout() {
  const { isPremium } = usePremium()
  const isPremiumRef = useRef(isPremium)
  isPremiumRef.current = isPremium
  const [premiumOpen, setPremiumOpen] = useState(false)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)
  const mountRef = useRef<HTMLDivElement | null>(null)
  const backToGames = useBack('/games')

  const handleBack = useCallback(() => {
    // In-room Telegram/game step-back first (leave / category), then catalog.
    if (tryEveningInGameBack()) return
    backToGames()
  }, [backToGames])

  useEffect(() => {
    document.body.classList.add('vteme-page')
    if (isTelegramPlatform()) document.body.classList.add('vteme-miniapp')
    return () => {
      document.body.classList.remove('vteme-page', 'vteme-miniapp')
    }
  }, [])

  useEffect(() => applyEveningTelegramChrome(EVENING_TG_CHROME.vTeme), [])

  useEffect(() => {
    let cancelled = false
    let unmount: (() => void) | void
    setStatus('loading')
    setError(null)

    void (async () => {
      try {
        await loadVTemeAssets()
        if (cancelled || !mountRef.current) return
        if (!window.VTeme?.mount) throw new Error('VTeme module missing')
        const telegram = isTelegramPlatform()
        unmount = window.VTeme.mount(mountRef.current, {
          platform: telegram ? 'telegram' : 'site',
          route: telegram ? 'query' : 'hash',
          base: '#/v-teme',
          showCatalog: false,
          catalogHref: '/games',
          api: vTemeApi(),
          botUsername:
            (import.meta.env.VITE_TELEGRAM_BOT_USERNAME as string | undefined)?.trim() ||
            'GameNightHostBot',
          miniAppName:
            (import.meta.env.VITE_TELEGRAM_MINI_APP as string | undefined)?.trim() || 'app',
          isPremium: () => isPremiumRef.current,
          onPremiumRequired: () => setPremiumOpen(true),
          getInitData,
        })
        if (!cancelled) setStatus('ready')
      } catch (reason) {
        if (cancelled) return
        setStatus('error')
        setError(reason instanceof Error ? reason.message : 'Не удалось загрузить игру')
      }
    })()

    return () => {
      cancelled = true
      try {
        unmount?.()
      } catch {
        /* ignore */
      }
      if (mountRef.current) {
        mountRef.current.innerHTML = ''
        mountRef.current.className = 'vteme-host__game-root'
      }
    }
  }, [])

  return (
    <>
      <div className={`vteme-host game-page game-page--enter vteme-host--${status}`} data-vteme-host>
        {/* Same shell as Infected/Doubles/Mafia Shadows: Back left, Home right */}
        <div className="game-page vteme-nav">
          <div className="game-page__top">
            <BackButton className="game-page__nav-btn" onClick={handleBack} />
            <HomeButton className="game-page__nav-btn" />
          </div>
        </div>

        <div className="vteme-host__stage">
          {status === 'loading' ? (
            <p className="vteme-host__status" role="status">
              Открываем «Ты вообще в теме?»…
            </p>
          ) : null}
          {status === 'error' ? (
            <p className="vteme-host__status vteme-host__status--error" role="alert">
              {error || 'Ошибка загрузки'}
            </p>
          ) : null}
          <div
            className={`vteme-host__mount${status === 'ready' ? ' vteme-mount--ready' : ' vteme-mount--pending'}`}
            aria-hidden={status !== 'ready'}
          >
            <div className="vteme-host__game-root" ref={mountRef} />
          </div>
        </div>
      </div>
      <PremiumOverlay isOpen={premiumOpen} onClose={() => setPremiumOpen(false)} />
    </>
  )
}
