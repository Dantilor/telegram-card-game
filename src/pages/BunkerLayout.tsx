import { useCallback, useEffect, useRef, useState } from 'react'
import { getApiBaseUrl } from '../api/client'
import HomeButton from '../components/HomeButton'
import BackButton from '../components/BackButton'
import PremiumOverlay from '../components/PremiumOverlay'
import { usePremium } from '../contexts/PremiumContext'
import { getInitData } from '../lib/telegram'
import { useBack } from '../hooks/useBack'
import '../styles/GamePageShell.css'
import './BunkerHost.css'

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
      ) => () => void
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

export function loadBunkerAssets() {
  return Promise.all([
    loadCss(publicAsset('bunker/style.css')),
    loadScript(publicAsset('bunker/catalog.js'), 'data-bunker-catalog').then(() =>
      loadScript(publicAsset('bunker/app.js'), 'data-bunker-app'),
    ),
  ])
}

export default function BunkerLayout() {
  const mountRef = useRef<HTMLDivElement>(null)
  const { isPremium } = usePremium()
  const isPremiumRef = useRef(isPremium)
  isPremiumRef.current = isPremium
  const [premiumOpen, setPremiumOpen] = useState(false)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)

  const onBack = useCallback(() => {
    window.history.back()
  }, [])
  useBack(onBack)

  useEffect(() => {
    const tg = window.Telegram?.WebApp
    try {
      tg?.setHeaderColor?.('#091015')
      tg?.setBackgroundColor?.('#070e12')
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    let unmount: (() => void) | undefined
    setStatus('loading')
    setError(null)

    void (async () => {
      try {
        await loadBunkerAssets()
        if (cancelled || !mountRef.current) return
        if (!window.Bunker?.mount) throw new Error('Bunker module missing')
        const room = new URLSearchParams(window.location.hash.split('?')[1] || '').get('room') || ''
        unmount = window.Bunker.mount(mountRef.current, {
          platform: isTelegramPlatform() ? 'telegram' : 'site',
          api: bunkerApi(),
          assets: publicAsset('bunker/'),
          room: room || undefined,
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
    }
  }, [])

  return (
    <div className="game-page-shell bunker-shell">
      <div className="gnh-game-nav">
        <BackButton onClick={onBack} />
        <HomeButton />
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
      <PremiumOverlay open={premiumOpen} onClose={() => setPremiumOpen(false)} />
    </div>
  )
}
