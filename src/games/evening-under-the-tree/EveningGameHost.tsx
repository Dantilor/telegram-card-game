import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import HomeButton from '../../components/HomeButton'
import BackButton from '../../components/BackButton'
import { haptic } from '../../utils/telegram'
import { tryEveningInGameBack } from './eveningInGameBack'
import { stopEveningCollectionMusic } from './eveningCollectionMusic'
import {
  applyEveningTelegramChrome,
  EVENING_TG_CHROME,
} from './eveningTelegramChrome'
import { eveningGameIdFromTitle, prioritizeEveningScene } from './preloadEveningArt'
import '../../styles/GamePageShell.css'
import './EveningGameHost.css'
import './EveningWebIsolation.css'
import './eveningMotion.css'

type Props = {
  title: string
  load: () => Promise<unknown>
  mount: (root: HTMLElement) => (() => void) | void
  backTo?: string
  children?: ReactNode
}

export default function EveningGameHost({ title, load, mount, backTo = '/evening-under-the-tree' }: Props) {
  const navigate = useNavigate()
  const mountRef = useRef<HTMLDivElement | null>(null)
  const loadRef = useRef(load)
  const mountFnRef = useRef(mount)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)

  loadRef.current = load
  mountFnRef.current = mount

  const handleBack = useCallback(() => {
    haptic('light')
    if (tryEveningInGameBack()) return
    navigate(backTo)
  }, [navigate, backTo])

  useEffect(() => {
    // Entering any game stops collection ambient music immediately.
    stopEveningCollectionMusic()
  }, [])

  useEffect(() => {
    // Match Telegram header/bg to the active evening screen (restore on leave).
    if (title === 'Последняя снежинка') {
      return applyEveningTelegramChrome(EVENING_TG_CHROME.snowflake)
    }
    if (title === 'Кто украл Новый год?') {
      return applyEveningTelegramChrome(EVENING_TG_CHROME.mystery)
    }
    if (title === 'Итоги года') {
      return applyEveningTelegramChrome(EVENING_TG_CHROME.yearReview)
    }
  }, [title])

  useEffect(() => {
    let cancelled = false
    let unmount: (() => void) | void
    setStatus('loading')
    setError(null)

    const gameId = eveningGameIdFromTitle(title)
    if (gameId) prioritizeEveningScene(gameId)

    void (async () => {
      try {
        await loadRef.current()
        if (cancelled || !mountRef.current) return
        unmount = mountFnRef.current(mountRef.current)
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
        mountRef.current.className = 'evening-host__game-root'
      }
    }
    // Mount once per title — premium/options updates go through refs, not remount.
  }, [title])

  return (
    <div
      className={`evening-host game-page game-page--enter evening-host--${status}`}
      data-evening-game={title}
    >
      <div className="game-page__top">
        <HomeButton className="game-page__nav-btn" />
        <BackButton onClick={handleBack} className="game-page__nav-btn game-page__back" />
      </div>
      {/*
        Mount keeps flex space while loading (no display:none jump).
        Status overlays the reserved area; ready content fades in.
      */}
      <div className="evening-host__stage">
        {status === 'loading' ? (
          <p className="evening-host__status" role="status">
            Открываем «{title}»…
          </p>
        ) : null}
        {status === 'error' ? (
          <p className="evening-host__status evening-host__status--error" role="alert">
            {error || 'Ошибка загрузки'}
          </p>
        ) : null}
        <div
          className={`evening-host__mount${status === 'ready' ? ' evening-mount--ready' : ' evening-mount--pending'}`}
          aria-hidden={status !== 'ready'}
        >
          <div className="evening-host__game-root" ref={mountRef} />
        </div>
      </div>
    </div>
  )
}
