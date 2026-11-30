/**
 * VK is offered/loaded only while the privacy edition that describes it is the ACTIVE one.
 * Reads the small public list of active documents (no document bodies).
 * Fail-closed: a failed or unexpected lookup means "not published".
 */
import { legalApiBase } from '../legal/client'
import { viteApiEnv } from '../lib/vitePublicEnv'
import { isLegalVersionAtLeast, VK_REQUIRED_PRIVACY_VERSION } from './vkPixelConfig'

const RETRY_AFTER_FAILURE_MS = 60_000

let cached: boolean | null = null
let inFlight: Promise<boolean> | null = null
let failedAt = 0

async function lookup(): Promise<boolean> {
  const base = legalApiBase(viteApiEnv())
  const res = await fetch(`${base}/api/legal/documents`, {
    method: 'GET',
    credentials: 'omit',
    headers: { Accept: 'application/json' },
  })
  if (!res.ok) return false
  const body = (await res.json()) as { documents?: Array<{ id?: unknown; version?: unknown; active?: unknown }> }
  const privacy = body.documents?.find((d) => d.id === 'privacy' && d.active === true)
  return isLegalVersionAtLeast(privacy?.version, VK_REQUIRED_PRIVACY_VERSION)
}

export function isVkPrivacyPublished(): Promise<boolean> {
  if (cached === true) return Promise.resolve(true)
  if (inFlight) return inFlight
  if (cached === false && Date.now() - failedAt < RETRY_AFTER_FAILURE_MS) return Promise.resolve(false)
  inFlight = (async () => {
    try {
      const ok = await lookup()
      cached = ok
      if (!ok) failedAt = Date.now()
      return ok
    } catch {
      cached = false
      failedAt = Date.now()
      return false
    } finally {
      inFlight = null
    }
  })()
  return inFlight
}

export function resetVkPrivacyCacheForTests(): void {
  cached = null
  inFlight = null
  failedAt = 0
}