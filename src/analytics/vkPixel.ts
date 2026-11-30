/**
 * VK Pixel loader for WEB (window._tmr + https://top-fwz1.mail.ru/js/code.js).
 *
 * - Script and events exist only after an explicit VK consent (never in index.html, no <noscript> pixel).
 * - One script element (id "tmr-code"), one pageView per route, no duplicate init.
 * - The tag starts only on an address with no secrets (same allowlist gate as Yandex Metrika).
 * - Failures (adblock, offline) never throw into the app.
 */

import { VK_PIXEL_ID, VK_PIXEL_SCRIPT_ELEMENT_ID, VK_PIXEL_SCRIPT_URL, VK_SAFE_ID, type VkGoal } from './vkPixelConfig'
import { isVkConsentGranted } from './vkPixelConsent'
import { metrikaAbsoluteUrl, normalizeMetrikaPath } from './metrikaPath'
import { isMetrikaUrlSafe, safeMetrikaAdsSearch } from './metrikaUrl'

declare global {
  interface Window {
    _tmr?: unknown[]
  }
}

let scriptPromise: Promise<void> | null = null
let initialized = false
let stopped = false
let lastHitKey: string | null = null
let firstHitDone = false
/** True once the script was requested in this page (something to tear down). */
let everActive = false
/** After a hard stop the pixel cannot be revived in the same page. */
let hardStopped = false

const SILENT_FLAG = '__gnhVkSilent'

function queue(): { push: (item: unknown) => unknown } {
  const w = window as unknown as Record<string, unknown>
  const current = w._tmr as (unknown[] & Record<string, unknown>) | undefined
  if (current && typeof current.push === 'function' && !current[SILENT_FLAG]) return current
  const fresh: unknown[] = []
  w._tmr = fresh
  return fresh
}

function pushItem(item: Record<string, unknown>): boolean {
  if (stopped || !isVkConsentGranted()) return false
  try {
    queue().push(item)
    return true
  } catch {
    return false
  }
}

/** True when the script was requested/started in this page (something running to stop). */
export function isVkPixelActive(): boolean {
  return everActive || initialized || !!document.getElementById(VK_PIXEL_SCRIPT_ELEMENT_ID)
}

export function isVkPixelInitialized(): boolean {
  return initialized && !stopped
}

/** True when the pixel may start on this address (empty or ads-only query, no hash). */
export function isVkUrlClean(): boolean {
  try {
    return isMetrikaUrlSafe(window.location.search, window.location.hash)
  } catch {
    return false
  }
}

export function loadVkPixel(): Promise<void> {
  if (!isVkConsentGranted() || stopped) return Promise.resolve()
  if (scriptPromise) return scriptPromise

  scriptPromise = new Promise<void>((resolve) => {
    try {
      queue()
      if (document.getElementById(VK_PIXEL_SCRIPT_ELEMENT_ID)) {
        everActive = true
        resolve()
        return
      }
      everActive = true
      const script = document.createElement('script')
      script.type = 'text/javascript'
      script.async = true
      script.id = VK_PIXEL_SCRIPT_ELEMENT_ID
      script.src = VK_PIXEL_SCRIPT_URL
      script.onload = () => resolve()
      script.onerror = () => {
        scriptPromise = null
        resolve()
      }
      const first = document.getElementsByTagName('script')[0]
      if (first?.parentNode) first.parentNode.insertBefore(script, first)
      else document.head.appendChild(script)
    } catch {
      scriptPromise = null
      resolve()
    }
  })
  return scriptPromise
}

export async function enableVkPixel(): Promise<void> {
  if (!isVkConsentGranted()) return
  if (hardStopped) {
    // Destroyed in this page (revoked in another tab). Consent is stored again; a fresh load starts cleanly.
    try {
      window.setTimeout(() => window.location.reload(), 0)
    } catch {
      /* ignore */
    }
    return
  }
  if (!initialized && !isVkUrlClean()) return
  stopped = false
  // Events are queued in window._tmr and processed when the script arrives, exactly like the official
  // snippet; waiting for onload would only delay the first pageView (and never completes when blocked).
  void loadVkPixel()
  if (stopped || !isVkConsentGranted()) return
  initialized = true
}

/**
 * SPA pageView. The pixel is told the sanitized URL explicitly (path only; first hit also keeps
 * allowlisted UTM markers). Consecutive duplicates are skipped.
 */
export function hitVkPixel(pathname: string, refererPath?: string): void {
  if (!initialized || stopped || !isVkConsentGranted()) return
  const path = normalizeMetrikaPath(pathname)
  let adsSearch = ''
  if (!firstHitDone) {
    try {
      adsSearch = safeMetrikaAdsSearch(window.location.search, window.location.hash)
    } catch {
      adsSearch = ''
    }
  }
  const key = `${path}${adsSearch}`
  if (lastHitKey === key && firstHitDone) return
  const item: Record<string, unknown> = {
    id: VK_PIXEL_ID,
    type: 'pageView',
    url: metrikaAbsoluteUrl(path) + adsSearch,
    start: Date.now(),
  }
  if (refererPath) item.referrer = metrikaAbsoluteUrl(refererPath)
  if (pushItem(item)) {
    lastHitKey = key
    firstHitDone = true
  }
}

function scrubGoalParams(params?: Record<string, unknown>): Record<string, string> | undefined {
  if (!params) return undefined
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(params)) {
    if (key !== 'gameId' && key !== 'planId') continue
    if (typeof value !== 'string' || !VK_SAFE_ID.test(value)) continue
    out[key] = value
  }
  return Object.keys(out).length ? out : undefined
}

/** Returns true only when the goal was actually handed to the pixel queue. */
export function reachVkGoalNow(goal: VkGoal, params?: Record<string, unknown>): boolean {
  if (!initialized || stopped || !isVkConsentGranted()) return false
  // Goals follow the last sanitized pageView; never let them fall back to the raw address.
  if (!firstHitDone) hitVkPixel(window.location.pathname)
  const item: Record<string, unknown> = { type: 'reachGoal', id: Number(VK_PIXEL_ID), goal }
  const safe = scrubGoalParams(params)
  if (safe) item.params = safe
  return pushItem(item)
}

export function purgeVkStorage(): void {
  const isVkName = (name: string) => name.startsWith('tmr_') || name.startsWith('_tmr')
  try {
    const names = document.cookie
      .split(';')
      .map((part) => part.split('=')[0]?.trim() ?? '')
      .filter(isVkName)
    if (names.length) {
      const host = window.location.hostname
      const parts = host.split('.')
      const domains: Array<string | null> = [null, host]
      for (let i = 1; i < parts.length - 1; i += 1) domains.push(`.${parts.slice(i).join('.')}`)
      for (const name of names) {
        for (const domain of domains) {
          document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${domain ? `; Domain=${domain}` : ''}`
        }
      }
    }
  } catch {
    /* ignore */
  }
  for (const store of ['localStorage', 'sessionStorage'] as const) {
    try {
      const area = window[store]
      Object.keys(area).filter(isVkName).forEach((key) => area.removeItem(key))
    } catch {
      /* ignore */
    }
  }
}

export type DisableVkOptions = { reload?: boolean }

/**
 * Stop sending. If the script was ever loaded in this page: replace the queue with a no-op, remove
 * the script, purge pixel-owned cookies/storage and (optionally) reload so in-memory handlers die.
 * If it never ran there is nothing to tear down and the page is never reloaded.
 * Data already sent to VK is not erased by this action.
 */
export function disableVkPixel(options?: DisableVkOptions): void {
  const wasActive = everActive || initialized || !!document.getElementById(VK_PIXEL_SCRIPT_ELEMENT_ID)

  stopped = true
  initialized = false
  firstHitDone = false
  lastHitKey = null
  scriptPromise = null
  everActive = false

  if (wasActive) {
    hardStopped = true
    try {
      const silent: unknown[] = []
      silent.push = () => 0
      ;(silent as unknown as Record<string, unknown>)[SILENT_FLAG] = true
      ;(window as unknown as Record<string, unknown>)._tmr = silent
    } catch {
      /* ignore */
    }
    try {
      document.getElementById(VK_PIXEL_SCRIPT_ELEMENT_ID)?.remove()
    } catch {
      /* ignore */
    }
    purgeVkStorage()
  }

  if (options?.reload && wasActive) {
    try {
      window.setTimeout(() => window.location.reload(), 0)
    } catch {
      /* ignore */
    }
  }
}

/** Test helper */
export function resetVkPixelForTests(): void {
  disableVkPixel()
  stopped = false
  hardStopped = false
  everActive = false
  try {
    delete window._tmr
  } catch {
    /* ignore */
  }
}