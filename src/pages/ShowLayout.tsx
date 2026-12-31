import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getApiBaseUrl } from '../api/client'
import PremiumOverlay from '../components/PremiumOverlay'
import { usePremium } from '../contexts/PremiumContext'
import { getInitData } from '../lib/telegram'
import { applyEveningTelegramChrome } from '../games/evening-under-the-tree/eveningTelegramChrome'

import './ShowLayout.css'

function invitation(code: string) {
  if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
    return location.origin + location.pathname + '#/ne-po-pravilam?room=' + code
  }
  const bot = import.meta.env.VITE_TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, '') || 'GameNightHostBot'
  const app = import.meta.env.VITE_TELEGRAM_MINI_APP?.trim() || 'app'
  return `https://t.me/${bot}/${app}?startapp=show_${code}`
}

export default function ShowLayout() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const code = params.get('room') || ''
  const frame = useRef<HTMLIFrameElement>(null)
  const [generation, reset] = useState(0)
  const [status, setStatus] = useState<'loading'|'ready'|'error'>('loading')
  const [premiumOpen, setPremiumOpen] = useState(false)
  const { isPremium, loading, refreshPremium } = usePremium()

  useEffect(() => {
    if (status !== 'loading') return
    const timeout = window.setTimeout(() => setStatus('error'), 12000)
    return () => window.clearTimeout(timeout)
  }, [status, generation, code])

  useLayoutEffect(() => applyEveningTelegramChrome({header:'#02061a', background:'#02061a'}), [])
  useLayoutEffect(() => {
    const element = frame.current
    if (!element) return
    Object.assign(element, { showAccess: {
      api: getApiBaseUrl() + '/api/games/ne-po-pravilam',
      headers: () => ({'x-telegram-init-data': getInitData()}),
      invite: invitation,
      ready: () => { if (element === frame.current) setStatus('ready') },
      catalog: () => navigate('/games', { replace: true }),
      reset: () => {
        setStatus('loading')
        navigate('/ne-po-pravilam', { replace: true })
        reset(n => n + 1)
      },
      allowHost: async () => {
        if (isPremium || (loading && (await refreshPremium())?.isPremium)) return true
        setPremiumOpen(true)
        return false
      },
      premium: () => { setPremiumOpen(true); void refreshPremium() },
    } })
  }, [generation, code, navigate, isPremium, loading, refreshPremium])

  return <>
    <div className="show-host">
      <iframe key={generation} ref={frame} title="Не по правилам"
        allow="clipboard-write; fullscreen"
        aria-hidden={status !== 'ready'}
        src={import.meta.env.BASE_URL + 'ne-po-pravilam/index.html' + (/^\d{6}$/.test(code) ? '?room=' + code : '')} />
      {status !== 'ready' && (
        <div className="show-host__fallback" role="status">
          <strong>Не по правилам</strong>
          {status === 'loading' ? 'Готовим сцену…' : <>
            <span>Не удалось открыть шоу. Проверь соединение.</span>
            <button onClick={() => { setStatus('loading'); reset(n => n + 1) }}>Повторить</button>
            <button onClick={() => navigate('/games', { replace: true })}>В каталог</button>
          </>}
        </div>
      )}
    </div>
    <PremiumOverlay isOpen={premiumOpen} onClose={() => setPremiumOpen(false)} />
  </>
}
