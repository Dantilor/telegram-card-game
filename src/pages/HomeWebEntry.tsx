import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { haptic } from '../utils/telegram'
import { hapticImpact } from '../utils/haptics'
import { usePremium } from '../contexts/PremiumContext'
import { apiGet } from '../lib/api'
import { formatPlansFromPrice, type PlanOption } from '../utils/planLabel'
import HomeReference from './HomeReference'

/** WEB-only home — no Mini App hero CSS / theme packs in this chunk. */
export default function HomeWebEntry() {
  const { isPremium, loading } = usePremium()
  const navigate = useNavigate()
  const [plansPriceLabel, setPlansPriceLabel] = useState('Тарифы')

  useEffect(() => {
    let cancelled = false
    const loadPlans = () => {
      apiGet<{ ok?: boolean; plans?: PlanOption[] }>('/api/plans?audience=web')
        .then((res) => {
          if (cancelled) return
          if (res.ok && Array.isArray(res.plans)) {
            setPlansPriceLabel(formatPlansFromPrice(res.plans))
          }
        })
        .catch(() => {})
    }
    let idleId: number | undefined
    let timeoutId: number | undefined
    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(loadPlans, { timeout: 4000 })
    } else {
      timeoutId = window.setTimeout(loadPlans, 1500)
    }
    return () => {
      cancelled = true
      if (idleId !== undefined && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId)
      }
      if (timeoutId !== undefined) window.clearTimeout(timeoutId)
    }
  }, [])

  const openPremium = useCallback(() => {
    navigate('/premium?focus=plans')
  }, [navigate])

  const handlePremiumOpen = useCallback(() => {
    hapticImpact('light')
    navigate('/premium')
  }, [navigate])

  const handleWheelOpen = useCallback(() => {
    hapticImpact('light')
    navigate('/wheel')
  }, [navigate])

  const handlePickClick = useCallback(
    (to: string) => {
      haptic('light')
      navigate(to)
    },
    [navigate],
  )

  return (
    <HomeReference
      plansPriceLabel={plansPriceLabel}
      plansLoading={loading}
      showPremium={!isPremium || loading}
      onPremium={handlePremiumOpen}
      onPremiumGate={openPremium}
      onWheel={handleWheelOpen}
      onPick={handlePickClick}
    />
  )
}
