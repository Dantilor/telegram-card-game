import { csrfHeadersForMutation } from '../lib/csrf'
import { ensureWebSession } from '../lib/webAuth'
import { viteApiEnv } from '../lib/vitePublicEnv'
import { legalApiBase, newRequestId } from '../legal/client'
import { VK_CONSENT_STATEMENT, VK_CONSENT_UI_VERSION } from './vkPixelConsentConstants'

export type VkConsentAction = 'grant' | 'decline' | 'withdraw'

/**
 * Persist VK pixel consent/refusal/withdraw on the server before the pixel script is loaded.
 * Fail-closed for grant: returns false if the evidence row cannot be stored (or the privacy
 * edition that describes VK is not active yet, in which case the server answers 409).
 */
export async function persistVkConsentEvidence(action: VkConsentAction): Promise<boolean> {
  try {
    const session = await ensureWebSession()
    if (!session?.webAccountId) return false
    const base = legalApiBase(viteApiEnv())
    const res = await fetch(`${base}/api/legal/vk-consent`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...csrfHeadersForMutation('POST'),
      },
      body: JSON.stringify({
        action,
        requestId: newRequestId(),
        consentUiVersion: VK_CONSENT_UI_VERSION,
        ...(action === 'grant' ? { statement: VK_CONSENT_STATEMENT } : {}),
      }),
    })
    return res.status === 201
  } catch {
    return false
  }
}