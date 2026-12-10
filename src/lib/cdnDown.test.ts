/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  GNH_CDN_DOWN_AT_KEY,
  GNH_CDN_DOWN_KEY,
  GNH_CDN_DOWN_TTL_MS,
  clearCdnDown,
  isCdnDown,
  markCdnDown,
} from './cdnDown'

describe('cdnDown TTL', () => {
  beforeEach(() => {
    clearCdnDown()
  })

  it('marks down and clears after TTL so CDN can be re-probed', () => {
    const t0 = 1_000_000
    markCdnDown(t0)
    expect(isCdnDown(t0 + 1_000)).toBe(true)
    expect(sessionStorage.getItem(GNH_CDN_DOWN_KEY)).toBe('1')
    expect(sessionStorage.getItem(GNH_CDN_DOWN_AT_KEY)).toBe(String(t0))
    expect(isCdnDown(t0 + GNH_CDN_DOWN_TTL_MS + 1)).toBe(false)
    expect(sessionStorage.getItem(GNH_CDN_DOWN_KEY)).toBeNull()
  })

  it('treats legacy flag without timestamp as expired', () => {
    sessionStorage.setItem(GNH_CDN_DOWN_KEY, '1')
    expect(isCdnDown(Date.now())).toBe(false)
  })
})
