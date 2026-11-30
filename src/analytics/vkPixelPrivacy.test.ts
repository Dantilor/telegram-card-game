// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isVkPrivacyPublished, resetVkPrivacyCacheForTests } from './vkPixelPrivacy'

function docs(version: string, active = true) {
  return { ok: true, json: async () => ({ documents: [{ id: 'agreement', version: '2026-10-20.1', active: true }, { id: 'privacy', version, active }] }) }
}

describe('VK privacy gate (fail-closed)', () => {
  beforeEach(() => {
    resetVkPrivacyCacheForTests()
    vi.stubEnv('VITE_GNH_SHELL', 'web')
    vi.stubEnv('VITE_API_URL', '')
    vi.stubEnv('VITE_API_BASE', '')
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('false while the active privacy edition is the current Metrika one', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => docs('2026-11-26.2')))
    expect(await isVkPrivacyPublished()).toBe(false)
  })

  it('true once the VK-aware edition (or a newer one) is active', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => docs('2026-11-30.1')))
    expect(await isVkPrivacyPublished()).toBe(true)
    resetVkPrivacyCacheForTests()
    vi.stubGlobal('fetch', vi.fn(async () => docs('2026-12-15.2')))
    expect(await isVkPrivacyPublished()).toBe(true)
  })

  it('false on network errors, bad statuses and malformed answers', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    expect(await isVkPrivacyPublished()).toBe(false)
    resetVkPrivacyCacheForTests()
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, json: async () => ({}) })))
    expect(await isVkPrivacyPublished()).toBe(false)
    resetVkPrivacyCacheForTests()
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ nope: 1 }) })))
    expect(await isVkPrivacyPublished()).toBe(false)
    resetVkPrivacyCacheForTests()
    vi.stubGlobal('fetch', vi.fn(async () => docs('2026-11-30.1', false)))
    expect(await isVkPrivacyPublished()).toBe(false)
  })

  it('asks only for the public list of active documents, without credentials', async () => {
    const f = vi.fn(async () => docs('2026-11-30.1'))
    vi.stubGlobal('fetch', f)
    await isVkPrivacyPublished()
    await isVkPrivacyPublished()
    expect(f).toHaveBeenCalledTimes(1)
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toMatch(/\/api\/legal\/documents$/)
    expect(init.credentials).toBe('omit')
  })
})