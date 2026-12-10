import { apiGet } from './api'
import type { PlanOption } from '../utils/planLabel'

const PLANS_CACHE_TTL_MS = 5 * 60 * 1000

let plansCache: { data: PlanOption[]; ts: number } | null = null
let plansPromise: Promise<PlanOption[]> | null = null

/**
 * Shared /api/plans fetch: Home label + Premium overlay share one in-flight GET
 * and a short memory cache. Network call is not tied to a caller AbortSignal so
 * one unmount cannot cancel the shared catalog for others.
 */
export async function fetchPlansCatalog(signal?: AbortSignal): Promise<PlanOption[]> {
  if (signal?.aborted) {
    throw Object.assign(new Error('aborted'), { name: 'AbortError' })
  }
  if (plansCache && Date.now() - plansCache.ts < PLANS_CACHE_TTL_MS) {
    return plansCache.data
  }
  if (!plansPromise) {
    plansPromise = (async () => {
      try {
        const res = await apiGet<{ ok?: boolean; plans?: PlanOption[] }>('/api/plans', {
          retry: { profile: 'background' },
        })
        if (res.ok && Array.isArray(res.plans) && res.plans.length > 0) {
          plansCache = { data: res.plans, ts: Date.now() }
          return res.plans
        }
        throw Object.assign(new Error('plans_unavailable'), { status: 503 })
      } finally {
        plansPromise = null
      }
    })()
  }
  const data = await plansPromise
  if (signal?.aborted) {
    throw Object.assign(new Error('aborted'), { name: 'AbortError' })
  }
  return data
}

/** Test helper — do not use in product UI. */
export function __resetPlansCatalogForTests(): void {
  plansCache = null
  plansPromise = null
}
