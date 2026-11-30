import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { isWebMetrikaFeatureEnabled } from '../../analytics/metrikaFeature'
import {
  getMetrikaConsent,
  isMetrikaPostponed,
  postponeMetrikaConsent,
  setMetrikaConsent,
  subscribeMetrikaConsent,
  type MetrikaConsentState,
} from '../../analytics/metrikaConsent'
import { disableYandexMetrika, enableYandexMetrika, hitYandexMetrika } from '../../analytics/yandexMetrika'
import { persistMetrikaConsentEvidence } from '../../analytics/persistMetrikaConsent'
import { normalizeMetrikaPath } from '../../analytics/metrikaPath'
import { isVkPixelFeatureEnabled } from '../../analytics/vkPixelFeature'
import {
  getVkConsent,
  markVkOfferSeen,
  setVkConsent as storeVkConsent,
  subscribeVkConsent,
  wasVkOfferSeen,
  type VkConsentState,
} from '../../analytics/vkPixelConsent'
import { persistVkConsentEvidence } from '../../analytics/persistVkConsent'
import { useVkPixelAvailable } from '../../analytics/useVkPixelAvailable'
import { useLegal } from '../../legal/LegalProvider'
import { haptic } from '../../utils/telegram'
import MetrikaConsentFullText from './MetrikaConsentFullText'
import VkConsentFullText from './VkConsentFullText'
import './WebMetrikaConsentBanner.css'

/** What the single banner asks right now. `yandex` is the original, unchanged Metrika-only banner. */
type BannerMode = 'none' | 'yandex' | 'combined' | 'vk'

const GRANT_FAIL = 'Не удалось сохранить согласие. Сервис не включён. Повторите позже.'
const DECLINE_FAIL = 'Не удалось сохранить отказ. Повторите позже.'

/**
 * Compact, non-blocking floating banner: discloses analytics services before any third-party
 * script is loaded. Yandex Metrika and VK Реклама are separate, independent choices.
 * Refusal keeps the site fully usable. Choices are revocable in Profile.
 */
export default function WebMetrikaConsentBanner() {
  const legal = useLegal()
  const location = useLocation()
  const metrikaOn = isWebMetrikaFeatureEnabled()
  const vkOn = isVkPixelFeatureEnabled()
  const vkAvailable = useVkPixelAvailable()
  const [consent, setConsent] = useState<MetrikaConsentState>(() => (metrikaOn ? getMetrikaConsent() : 'denied'))
  const [vkConsent, setVkConsentState] = useState<VkConsentState>(() => (vkOn ? getVkConsent() : 'denied'))
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [expanded, setExpanded] = useState(false)
  // «Позже»: hidden for this browser session only; nothing is stored as consent.
  const [later, setLater] = useState(() => isMetrikaPostponed())
  const [error, setError] = useState<string | null>(null)
  // The first-use sheet records "Later" in sessionStorage without any event; poll while it is open.
  const [sheetTick, setSheetTick] = useState(0)
  // Combined mode: nothing is pre-selected (consent must be an explicit choice).
  const [pickYandex, setPickYandex] = useState(false)
  const [pickVk, setPickVk] = useState(false)
  // VK-only offer: shown once per browser (persisted when displayed); this page view keeps it until answered.
  const [vkOfferShown, setVkOfferShown] = useState(false)
  const [vkDismissed, setVkDismissed] = useState(false)

  useEffect(() => {
    if (!metrikaOn) return
    return subscribeMetrikaConsent((state) => setConsent(state))
  }, [metrikaOn])

  useEffect(() => {
    if (!vkOn) return
    return subscribeVkConsent((state) => setVkConsentState(state))
  }, [vkOn])

  const yandexUnknown = metrikaOn && consent === 'unknown'
  const vkUnknown = vkOn && vkAvailable && vkConsent === 'unknown'
  let mode: BannerMode = 'none'
  if (yandexUnknown && vkUnknown) mode = 'combined'
  else if (yandexUnknown) mode = 'yandex'
  else if (vkUnknown && !vkDismissed && (vkOfferShown || !wasVkOfferSeen())) mode = 'vk'

  useEffect(() => {
    if (mode === 'none' || (mode !== 'vk' && later)) {
      setVisible(false)
      return
    }
    // Wait while the first-use agreement dialog is on screen; never block games after it is dismissed.
    if (legal.status === 'loading') return
    let sheetClosed = false
    try {
      sheetClosed = sessionStorage.getItem('gnh_legal_sheet_closed') === '1'
    } catch {
      sheetClosed = false
    }
    const agreementBlocking =
      legal.status === 'ready' && legal.records?.agreement?.active !== true && !sheetClosed
    if (agreementBlocking) {
      const poll = window.setInterval(() => {
        try {
          if (sessionStorage.getItem('gnh_legal_sheet_closed') === '1') setSheetTick((n) => n + 1)
        } catch {
          /* ignore */
        }
      }, 500)
      return () => window.clearInterval(poll)
    }
    const t = window.setTimeout(() => setVisible(true), 600)
    return () => window.clearTimeout(t)
  }, [mode, later, legal.status, legal.records?.agreement?.active, location.pathname, sheetTick])

  // The VK-only offer counts as made the moment it is on screen: it is never repeated on later visits.
  useEffect(() => {
    if (mode === 'vk' && visible) {
      markVkOfferSeen()
      setVkOfferShown(true)
    }
  }, [mode, visible])

  const applyYandex = useCallback(
    async (action: 'grant' | 'decline'): Promise<boolean> => {
      const saved = await persistMetrikaConsentEvidence(action)
      if (!saved) return false
      if (action === 'grant') {
        setMetrikaConsent('granted')
        setConsent('granted')
        void (async () => {
          await enableYandexMetrika()
          hitYandexMetrika(normalizeMetrikaPath(location.pathname), document.title)
        })()
      } else {
        setMetrikaConsent('denied')
        setConsent('denied')
        disableYandexMetrika({ reload: true })
      }
      return true
    },
    [location.pathname]
  )

  const applyVk = useCallback(async (action: 'grant' | 'decline'): Promise<boolean> => {
    const saved = await persistVkConsentEvidence(action)
    if (!saved) return false
    // The VK boot component starts/stops the pixel from this stored decision.
    storeVkConsent(action === 'grant' ? 'granted' : 'denied')
    setVkConsentState(action === 'grant' ? 'granted' : 'denied')
    markVkOfferSeen()
    return true
  }, [])

  const accept = useCallback(() => {
    if (busy) return
    haptic('light')
    setBusy(true)
    setError(null)
    void (async () => {
      const saved = await persistMetrikaConsentEvidence('grant')
      if (!saved) {
        setBusy(false)
        setError('Не удалось сохранить согласие. Метрика не включена. Повторите позже.')
        return
      }
      setMetrikaConsent('granted')
      setConsent('granted')
      setVisible(false)
      setBusy(false)
      await enableYandexMetrika()
      hitYandexMetrika(normalizeMetrikaPath(location.pathname), document.title)
    })()
  }, [busy, location.pathname])

  const postpone = useCallback(() => {
    if (busy) return
    haptic('light')
    if (mode === 'vk') {
      // Already counted as offered; no session snooze involved, Yandex is not touched.
      markVkOfferSeen()
      setVkDismissed(true)
      setVisible(false)
      return
    }
    postponeMetrikaConsent()
    setLater(true)
    setVisible(false)
  }, [busy, mode])

  const decline = useCallback(() => {
    if (busy) return
    haptic('light')
    setBusy(true)
    setError(null)
    void (async () => {
      const saved = await persistMetrikaConsentEvidence('decline')
      if (!saved) {
        setBusy(false)
        setError('Не удалось сохранить отказ. Повторите позже.')
        return
      }
      setMetrikaConsent('denied')
      setConsent('denied')
      setVisible(false)
      setBusy(false)
      disableYandexMetrika({ reload: true })
    })()
  }, [busy])

  /** Combined banner: the chosen services are allowed, the others are declined. */
  const acceptSelected = useCallback(() => {
    if (busy || (!pickYandex && !pickVk)) return
    haptic('light')
    setBusy(true)
    setError(null)
    void (async () => {
      const [yandexOk, vkOk] = await Promise.all([
        applyYandex(pickYandex ? 'grant' : 'decline'),
        applyVk(pickVk ? 'grant' : 'decline'),
      ])
      setBusy(false)
      if (yandexOk && vkOk) {
        setVisible(false)
        return
      }
      const failedGrant = (!yandexOk && pickYandex) || (!vkOk && pickVk)
      setError(failedGrant ? GRANT_FAIL : DECLINE_FAIL)
    })()
  }, [busy, pickYandex, pickVk, applyYandex, applyVk])

  const declineAll = useCallback(() => {
    if (busy) return
    haptic('light')
    setBusy(true)
    setError(null)
    void (async () => {
      const [yandexOk, vkOk] = await Promise.all([applyYandex('decline'), applyVk('decline')])
      setBusy(false)
      if (yandexOk && vkOk) setVisible(false)
      else setError(DECLINE_FAIL)
    })()
  }, [busy, applyYandex, applyVk])

  const acceptVk = useCallback(() => {
    if (busy) return
    haptic('light')
    setBusy(true)
    setError(null)
    void (async () => {
      const ok = await applyVk('grant')
      setBusy(false)
      if (ok) setVisible(false)
      else setError(GRANT_FAIL)
    })()
  }, [busy, applyVk])

  const declineVk = useCallback(() => {
    if (busy) return
    haptic('light')
    setBusy(true)
    setError(null)
    void (async () => {
      const ok = await applyVk('decline')
      setBusy(false)
      if (ok) setVisible(false)
      else setError(DECLINE_FAIL)
    })()
  }, [busy, applyVk])

  if (mode === 'none' || !visible || (mode !== 'vk' && later)) return null

  const isYandexOnly = mode === 'yandex'
  const ariaLabel =
    mode === 'yandex'
      ? 'Согласие на Яндекс Метрику'
      : mode === 'combined'
        ? 'Согласие на Яндекс Метрику и VK Рекламу'
        : 'Согласие на VK Рекламу'
  const shortText =
    mode === 'yandex'
      ? 'Мы используем Яндекс Метрику для анализа посещаемости сайта и эффективности рекламы. Метрика включается только с вашего согласия.'
      : mode === 'combined'
        ? 'Мы используем Яндекс Метрику и VK Рекламу для анализа посещаемости и эффективности рекламы. Вы можете разрешить использование этих сервисов или отказаться.'
        : 'Ваш выбор по Яндекс Метрике сохранён. Для оценки эффективности рекламы мы также можем использовать VK Рекламу — она включится только с вашего согласия.'
  const onPrimary = mode === 'yandex' ? accept : mode === 'combined' ? acceptSelected : acceptVk
  const onQuiet = mode === 'yandex' ? decline : mode === 'combined' ? declineAll : declineVk
  const primaryLabel = mode === 'combined' ? 'Разрешить выбранное' : 'Разрешить'
  const primaryAria =
    mode === 'yandex' ? 'Разрешить Метрику' : mode === 'combined' ? 'Разрешить выбранное' : 'Разрешить VK Рекламу'
  const primaryDisabled = busy || (mode === 'combined' && !pickYandex && !pickVk)

  return (
    <div className="web-metrika-banner" role="region" aria-label={ariaLabel}>
      <div className="web-metrika-banner__card">
        <p className="web-metrika-banner__title">Аналитика сайта</p>
        <p className="web-metrika-banner__text">
          {shortText}{' '}
          <button
            type="button"
            className="web-metrika-banner__link"
            aria-expanded={expanded}
            aria-controls="web-metrika-banner-details"
            onClick={() => {
              haptic('light')
              setExpanded((v) => !v)
            }}
          >
            {expanded ? 'Свернуть' : 'Подробнее'}
          </button>
        </p>
        {expanded ? (
          <div id="web-metrika-banner-details" className="web-metrika-banner__details">
            {mode !== 'vk' ? <MetrikaConsentFullText hideSummary /> : null}
            {mode !== 'yandex' ? <VkConsentFullText hideSummary /> : null}
            <p className="web-metrika-banner__text">
              Подробности также в{' '}
              <button
                type="button"
                className="web-metrika-banner__link"
                onClick={() => {
                  haptic('light')
                  legal.openDocument('privacy')
                }}
              >
                политике конфиденциальности
              </button>
              .
            </p>
          </div>
        ) : null}
        {mode === 'combined' ? (
          <div className="web-metrika-banner__choices" role="group" aria-label="Какие сервисы разрешить">
            <label className="web-metrika-banner__choice">
              <input
                type="checkbox"
                checked={pickYandex}
                disabled={busy}
                onChange={(e) => setPickYandex(e.target.checked)}
              />
              <span>Яндекс Метрика</span>
            </label>
            <label className="web-metrika-banner__choice">
              <input type="checkbox" checked={pickVk} disabled={busy} onChange={(e) => setPickVk(e.target.checked)} />
              <span>VK Реклама</span>
            </label>
          </div>
        ) : null}
        {error ? (
          <p className="web-metrika-banner__text web-metrika-banner__error" role="alert">
            {error}
          </p>
        ) : null}
        <div className={mode === 'combined' ? 'web-metrika-banner__actions web-metrika-banner__actions--combined' : 'web-metrika-banner__actions'}>
          <button
            type="button"
            className="web-metrika-banner__btn web-metrika-banner__btn--primary"
            aria-label={primaryAria}
            onClick={onPrimary}
            disabled={primaryDisabled}
          >
            {isYandexOnly ? 'Разрешить' : primaryLabel}
          </button>
          <button
            type="button"
            className="web-metrika-banner__btn web-metrika-banner__btn--quiet"
            onClick={onQuiet}
            disabled={busy}
          >
            Отказаться
          </button>
          <button
            type="button"
            className="web-metrika-banner__btn web-metrika-banner__btn--later"
            onClick={postpone}
            disabled={busy}
          >
            Позже
          </button>
        </div>
      </div>
    </div>
  )
}