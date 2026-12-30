import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { usePremium } from '../contexts/PremiumContext'
import './show-viewport.css'
import PremiumOverlay from '../components/PremiumOverlay'
import { ensureHostGameSessionLease, releaseGameSessionLease } from '../lib/gameSessionLease'
import { csrfHeadersForMutation } from '../lib/csrf'
import { cleanCode } from './show-entry'

export default function ShowEntry() {
  const { search } = useLocation()
  const params = new URLSearchParams(search)
  const room = cleanCode(params.get('room') || '')
  const join = params.get('mode') === 'join'
  const { loading, isPremium, authError, refreshPremium } = usePremium()
  const [premium, setPremium] = useState(false)
  const [ready, setReady] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)

  // The original lobby runs on the same origin. Keep WEB account checks in the shell.
  useLayoutEffect(() => {
    const element = frame.current
    if (!element) return
    const access = {
      async allowHost() {
        if (loading) throw Error('Проверяем Premium. Попробуйте ещё раз.')
        if (authError) {
          await refreshPremium()
          throw Error('Повторите попытку создания комнаты.')
        }
        if (!isPremium) setPremium(true)
        return isPremium
      },
      async acquire() {
        return (await ensureHostGameSessionLease('ne-po-pravilam')).ok
      },
      release: releaseGameSessionLease,
      headers: () => csrfHeadersForMutation('POST'),
      premium: () => setPremium(true),
    }
    Object.assign(element, { showAccess: access })
    return () => { Reflect.deleteProperty(element, 'showAccess') }
  }, [loading, isPremium, authError, refreshPremium])

  return <>
    <div className="showViewport">
      {!ready && <span role="status">Готовим сцену…</span>}
      <iframe ref={frame} onLoad={() => setReady(true)} title="Не по правилам"
      src={'/show/' + (room ? '?room=' + room : join ? '?mode=join' : '')}
      allow="clipboard-write; fullscreen"
      style={{ opacity: ready ? 1 : 0 }} />
    </div>
    <PremiumOverlay isOpen={premium} onClose={() => setPremium(false)} />
  </>
}
