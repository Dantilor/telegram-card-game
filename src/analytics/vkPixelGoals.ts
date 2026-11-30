/**
 * Typed VK goals. Never pass email, telegram id, tokens, payment ids or form contents.
 *
 * premium_purchase is sent only when the SERVER confirmed the YooKassa payment and Premium is
 * visible (see paymentReturnFlow onPurchaseConfirmed). A return from the payment page alone,
 * login, restore or "already premium" never produce it.
 */

import { isVkConsentGranted } from './vkPixelConsent'
import { enableVkPixel, reachVkGoalNow } from './vkPixel'
import type { VkGoal } from './vkPixelConfig'

const sentOnce = new Set<string>()
const SITE_VISIT_KEY = 'gnh_vk_site_visit'
const PURCHASE_PENDING_KEY = 'gnh_vk_purchase_pending'
const PURCHASE_PENDING_MAX_MS = 30 * 60 * 1000

/** Resolves true only when the goal was actually handed to the pixel. */
export async function reachVkGoal(goal: VkGoal, params?: Record<string, unknown>): Promise<boolean> {
  if (!isVkConsentGranted()) return false
  try {
    await enableVkPixel()
    return reachVkGoalNow(goal, params)
  } catch {
    return false
  }
}

/** Dedupe within a browser tab. Marked as sent only after real delivery. */
export async function reachVkGoalOnce(
  goal: VkGoal,
  dedupeKey: string,
  params?: Record<string, unknown>
): Promise<void> {
  const key = `${goal}:${dedupeKey}`
  if (sentOnce.has(key)) return
  sentOnce.add(key)
  const delivered = await reachVkGoal(goal, params)
  if (!delivered) sentOnce.delete(key)
}

/** «Посещение сайта»: one goal per browser session (survives reloads, not new sessions). */
export async function reachVkSiteVisitOnce(): Promise<void> {
  const memKey = 'site_visit:session'
  if (sentOnce.has(memKey)) return
  try {
    if (sessionStorage.getItem(SITE_VISIT_KEY) === '1') return
  } catch {
    /* fall through to in-memory dedupe */
  }
  // Mark before awaiting so concurrent callers (mount + route effects) cannot double-send.
  sentOnce.add(memKey)
  const delivered = await reachVkGoal('site_visit')
  if (!delivered) {
    sentOnce.delete(memKey)
    return
  }
  try {
    sessionStorage.setItem(SITE_VISIT_KEY, '1')
  } catch {
    /* in-memory mark stays */
  }
}

function readPurchasePending(): boolean {
  try {
    const raw = sessionStorage.getItem(PURCHASE_PENDING_KEY)
    if (!raw) return false
    const at = Number(raw)
    if (!Number.isFinite(at) || Date.now() - at > PURCHASE_PENDING_MAX_MS) {
      sessionStorage.removeItem(PURCHASE_PENDING_KEY)
      return false
    }
    return true
  } catch {
    return false
  }
}

export function clearVkPurchasePending(): void {
  try {
    sessionStorage.removeItem(PURCHASE_PENDING_KEY)
  } catch {
    /* ignore */
  }
}

/** Deliver a queued, server-confirmed purchase once the pixel is ready. Removes the marker only on delivery. */
export async function flushVkPurchase(): Promise<void> {
  if (!readPurchasePending()) return
  if (!isVkConsentGranted()) {
    clearVkPurchasePending()
    return
  }
  const delivered = await reachVkGoal('premium_purchase')
  if (delivered) clearVkPurchasePending()
}

/**
 * Called only after the server confirmed a NEW WEB payment (YooKassa status succeeded, owner/amount/plan
 * checked, Premium visible). Without VK consent nothing is stored or sent.
 */
export function reportVkPremiumPurchaseConfirmed(): void {
  if (!isVkConsentGranted()) return
  try {
    sessionStorage.setItem(PURCHASE_PENDING_KEY, String(Date.now()))
  } catch {
    /* without sessionStorage the immediate attempt below is the only one */
  }
  void flushVkPurchase()
}

/** Map existing first-party event names to VK goals. */
export function mirrorTrackEventToVk(name: string, props?: Record<string, unknown>): void {
  if (!isVkConsentGranted()) return
  if (name === 'click_premium') {
    // Same key as the /premium route view: one premium_view per tab.
    void reachVkGoalOnce('premium_view', 'view')
    return
  }
  if (name === 'yookassa_redirect') {
    void reachVkGoal('premium_payment_start', props)
  }
}

export function resetVkGoalsForTests(): void {
  sentOnce.clear()
  clearVkPurchasePending()
  try {
    sessionStorage.removeItem(SITE_VISIT_KEY)
  } catch {
    /* ignore */
  }
}