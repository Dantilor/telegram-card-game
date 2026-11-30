/**
 * WEB-only VK pixel consent (local). Fully independent of Yandex Metrika consent:
 * a Metrika choice never grants, denies or resets VK, and vice versa.
 */

export type VkConsentState = 'unknown' | 'granted' | 'denied'

const STORAGE_KEY = 'gnh_vk_consent_v1'
const EVENT = 'gnh:vk-consent'
/** Set when the VK-only offer was shown to a visitor who had already decided on Metrika. */
const OFFER_SEEN_KEY = 'gnh_vk_offer_seen_v1'
/** Withdrawal that still has to be recorded on the server. */
const WITHDRAW_PENDING_KEY = 'gnh_vk_withdraw_pending'

function readRaw(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function getVkConsent(): VkConsentState {
  const raw = readRaw()
  if (raw === 'granted') return 'granted'
  if (raw === 'denied') return 'denied'
  return 'unknown'
}

export function isVkConsentGranted(): boolean {
  return getVkConsent() === 'granted'
}

function notify(detail: string): void {
  try {
    window.dispatchEvent(new CustomEvent(EVENT, { detail }))
  } catch {
    /* ignore */
  }
}

export function setVkConsent(state: 'granted' | 'denied'): void {
  try {
    localStorage.setItem(STORAGE_KEY, state)
  } catch {
    /* private mode: still notify in-memory listeners */
  }
  notify(state)
}

export function subscribeVkConsent(listener: (state: VkConsentState) => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return
    listener(getVkConsent())
  }
  const onCustom = () => listener(getVkConsent())
  window.addEventListener('storage', onStorage)
  window.addEventListener(EVENT, onCustom)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(EVENT, onCustom)
  }
}

export function wasVkOfferSeen(): boolean {
  try {
    return localStorage.getItem(OFFER_SEEN_KEY) != null
  } catch {
    return false
  }
}

export function markVkOfferSeen(): void {
  try {
    localStorage.setItem(OFFER_SEEN_KEY, String(Date.now()))
  } catch {
    /* ignore */
  }
}

export function markVkWithdrawPending(): void {
  try {
    localStorage.setItem(WITHDRAW_PENDING_KEY, '1')
  } catch {
    /* ignore */
  }
}

export function clearVkWithdrawPending(): void {
  try {
    localStorage.removeItem(WITHDRAW_PENDING_KEY)
  } catch {
    /* ignore */
  }
}

export function hasVkWithdrawPending(): boolean {
  try {
    return localStorage.getItem(WITHDRAW_PENDING_KEY) === '1'
  } catch {
    return false
  }
}