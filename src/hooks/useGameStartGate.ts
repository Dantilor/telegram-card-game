import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePremium } from '../contexts/PremiumContext'
import { isWebShell } from '../config/shell'
import { isGameLocked } from '../utils/access'
import { hapticSelection } from '../utils/haptics'
import { acquireGameSessionLease, notifyGameSessionLimitReached } from '../lib/gameSessionLease'

/** Gate the main start CTA: Premium paywall first, then optional concurrent game-session lease. */
export function useGameStartGate(gameId: string, ctaBaseClass = 'game-page__cta') {
  const { isPremium, loading, authError, refreshPremium } = usePremium()
  const navigate = useNavigate()
  const [premiumOverlayOpen, setPremiumOverlayOpen] = useState(false)
  const [sessionBusy, setSessionBusy] = useState(false)
  const busy = useRef(false)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const startLocked = isGameLocked(gameId, isPremium)

  const gatedStart = useCallback(
    (onStart: () => void) => {
      hapticSelection()
      const web = isWebShell()
      if (!web && startLocked) {
        setPremiumOverlayOpen(true)
        return
      }
      if (web ? busy.current : sessionBusy) return
      busy.current = true
      setSessionBusy(true)
      void (async () => {
        try {
          let locked = startLocked
          if (web && locked && (loading || authError)) {
            const status = await refreshPremium()
            if (!mounted.current) return
            if (!status) {
              window.alert('Не удалось проверить Premium. Проверьте соединение и нажмите «Начать» ещё раз.')
              return
            }
            locked = isGameLocked(gameId, status.isPremium)
          }
          if (locked) {
            navigate('/premium?focus=plans')
            return
          }
          const lease = await acquireGameSessionLease(gameId)
          if (!lease.ok && lease.limitReached) {
            notifyGameSessionLimitReached()
            return
          }
          if (!web || mounted.current) onStart()
        } finally {
          busy.current = false
          if (mounted.current) setSessionBusy(false)
        }
      })()
    },
    [startLocked, sessionBusy, loading, authError, refreshPremium, gameId, navigate],
  )

  const startCtaClassName = startLocked
    ? `${ctaBaseClass} ${ctaBaseClass}--premium-locked`
    : ctaBaseClass

  return {
    startLocked,
    premiumOverlayOpen,
    closePremiumOverlay: () => setPremiumOverlayOpen(false),
    sessionBusy,
    gatedStart,
    startCtaClassName,
  }
}
