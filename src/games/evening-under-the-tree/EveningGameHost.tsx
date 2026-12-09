import { useEffect, useRef, useState, type ReactNode } from 'react'
import HomeButton from '../../components/HomeButton'
import BackButton from '../../components/BackButton'
import { useBack } from '../../hooks/useBack'
import './EveningGameHost.css'

type Props = {
  title: string
  load: () => Promise<unknown>
  mount: (root: HTMLElement) => (() => void) | void
  backTo?: string
  children?: ReactNode
}

export default function EveningGameHost({ title, load, mount, backTo = '/evening-under-the-tree' }: Props) {
  const handleBack = useBack(backTo)
  const mountRef = useRef<HTMLDivElement | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let unmount: (() => void) | void
    setStatus('loading')
    setError(null)
    void (async () => {
      try {
        await load()
        if (cancelled || !mountRef.current) return
        unmount = mount(mountRef.current)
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
      if (mountRef.current) mountRef.current.innerHTML = ''
    }
  }, [load, mount])

  return (
    <div className="evening-host game-page" data-evening-game={title}>
      <div className="evening-host__nav">
        <BackButton onClick={handleBack} className="game-page__nav-btn game-page__back" />
        <HomeButton />
      </div>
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
      <div className="evening-host__mount" ref={mountRef} hidden={status !== 'ready'} />
    </div>
  )
}
