import { useEffect, useState } from 'react'
import { isWebMetrikaFeatureEnabled } from '../../analytics/metrikaFeature'
import {
  getMetrikaConsent,
  setMetrikaConsent,
  subscribeMetrikaConsent,
  type MetrikaConsentState,
} from '../../analytics/metrikaConsent'
import { disableYandexMetrika, enableYandexMetrika } from '../../analytics/yandexMetrika'
import { persistMetrikaConsentEvidence } from '../../analytics/persistMetrikaConsent'
import { isVkPixelFeatureEnabled } from '../../analytics/vkPixelFeature'
import {
  clearVkWithdrawPending,
  getVkConsent,
  markVkWithdrawPending,
  setVkConsent,
  subscribeVkConsent,
  type VkConsentState,
} from '../../analytics/vkPixelConsent'
import { persistVkConsentEvidence } from '../../analytics/persistVkConsent'
import { isVkPixelActive } from '../../analytics/vkPixel'
import { useVkPixelAvailable } from '../../analytics/useVkPixelAvailable'
import MetrikaConsentFullText from './MetrikaConsentFullText'
import VkConsentFullText from './VkConsentFullText'

function YandexConsentControls() {
  const [state, setState] = useState<MetrikaConsentState>(() => getMetrikaConsent())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => subscribeMetrikaConsent(setState), [])

  const allow = () => {
    if (busy) return
    setBusy(true)
    setError(null)
    void (async () => {
      const saved = await persistMetrikaConsentEvidence('grant')
      if (!saved) {
        setBusy(false)
        setError('Не удалось сохранить согласие. Метрика не включена.')
        return
      }
      setMetrikaConsent('granted')
      setState('granted')
      setBusy(false)
      void enableYandexMetrika()
    })()
  }
  const deny = () => {
    if (busy) return
    setBusy(true)
    setError(null)
    void (async () => {
      const action = state === 'granted' ? 'withdraw' : 'decline'
      const saved = await persistMetrikaConsentEvidence(action)
      if (!saved) {
        setBusy(false)
        setError('Не удалось сохранить отзыв. Повторите позже.')
        return
      }
      setMetrikaConsent('denied')
      setState('denied')
      setBusy(false)
      // Reload clears in-memory tag handlers after destruct + official opt-out.
      disableYandexMetrika({ reload: true })
    })()
  }

  if (!isWebMetrikaFeatureEnabled()) return null

  const statusText =
    state === 'granted'
      ? 'Яндекс Метрика включена. Вебвизор, карта кликов и слежение за ссылками выключены.'
      : state === 'denied'
        ? 'Яндекс Метрика выключена: новые обращения счётчика не отправляются. Уже переданные Яндексу данные этим действием не удаляются.'
        : 'Решение ещё не выбрано. Перед включением прочитайте полный текст согласия ниже.'

  return (
    <div className="profile-consents__block profile-consents__block--framed">
      <h3 className="profile-consents__title">Яндекс Метрика</h3>
      <p className="profile-consents__text">{statusText}</p>
      {error ? <p className="profile-consents__text">{error}</p> : null}
      {state !== 'granted' ? <MetrikaConsentFullText /> : null}
      <div className="profile-consents__actions">
        {state !== 'granted' ? (
          <button type="button" className="legal-choice__btn legal-choice__btn--quiet" onClick={allow} disabled={busy}>
            Разрешить Метрику
          </button>
        ) : null}
        {state !== 'denied' ? (
          <button type="button" className="legal-choice__btn legal-choice__btn--quiet" onClick={deny} disabled={busy}>
            {state === 'granted' ? 'Отключить Метрику' : 'Отказаться'}
          </button>
        ) : (
          <button type="button" className="legal-choice__btn legal-choice__btn--quiet" onClick={allow} disabled={busy}>
            Включить снова
          </button>
        )}
      </div>
    </div>
  )
}

function VkConsentControls() {
  const available = useVkPixelAvailable()
  const [state, setState] = useState<VkConsentState>(() => getVkConsent())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => subscribeVkConsent(setState), [])

  const allow = () => {
    if (busy) return
    setBusy(true)
    setError(null)
    void (async () => {
      const saved = await persistVkConsentEvidence('grant')
      if (!saved) {
        setBusy(false)
        setError('Не удалось сохранить согласие. VK Реклама не включена.')
        return
      }
      setVkConsent('granted')
      setState('granted')
      setBusy(false)
    })()
  }
  const deny = () => {
    if (busy) return
    setBusy(true)
    setError(null)
    const action = state === 'granted' ? 'withdraw' : 'decline'
    // Stop first: the visitor's withdrawal never waits for the server.
    const wasActive = isVkPixelActive()
    setVkConsent('denied')
    setState('denied')
    void (async () => {
      const saved = await persistVkConsentEvidence(action)
      setBusy(false)
      if (!saved) {
        if (action === 'withdraw') markVkWithdrawPending()
        setError('Отключено на этом устройстве. Запись об отзыве пока не сохранилась и будет отправлена при следующем входе.')
        return
      }
      clearVkWithdrawPending()
      // Reload clears in-memory pixel handlers after the stop and cookie purge.
      if (wasActive) window.setTimeout(() => window.location.reload(), 0)
    })()
  }

  if (!isVkPixelFeatureEnabled()) return null
  // Not offered until the VK-aware privacy edition is published; a made choice stays manageable.
  if (!available && state === 'unknown') return null

  const statusText =
    state === 'granted'
      ? 'VK Реклама включена. Передаются только события посещений, открытия игр, Premium и оплаты без личных данных.'
      : state === 'denied'
        ? 'VK Реклама выключена: новые события не отправляются. Уже переданные VK данные этим действием не удаляются.'
        : 'Решение ещё не выбрано. Перед включением прочитайте полный текст согласия ниже.'

  return (
    <div className="profile-consents__block profile-consents__block--framed">
      <h3 className="profile-consents__title">VK Реклама</h3>
      <p className="profile-consents__text">{statusText}</p>
      {error ? <p className="profile-consents__text">{error}</p> : null}
      {state !== 'granted' ? <VkConsentFullText /> : null}
      <div className="profile-consents__actions">
        {state !== 'granted' ? (
          <button type="button" className="legal-choice__btn legal-choice__btn--quiet" onClick={allow} disabled={busy}>
            Разрешить VK Рекламу
          </button>
        ) : null}
        {state !== 'denied' ? (
          <button type="button" className="legal-choice__btn legal-choice__btn--quiet" onClick={deny} disabled={busy}>
            {state === 'granted' ? 'Отключить VK Рекламу' : 'Отказаться'}
          </button>
        ) : (
          <button type="button" className="legal-choice__btn legal-choice__btn--quiet" onClick={allow} disabled={busy}>
            Включить снова
          </button>
        )}
      </div>
    </div>
  )
}

/** Same Profile consent area: Yandex Metrika and VK Реклама are managed independently. */
export default function MetrikaConsentControls() {
  return (
    <>
      <YandexConsentControls />
      <VkConsentControls />
    </>
  )
}
