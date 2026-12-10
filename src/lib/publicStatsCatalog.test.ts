import { afterEach, describe, expect, it, vi } from 'vitest'
import { __resetPublicStatsCatalogForTests, fetchPublicUserCount } from './publicStatsCatalog'

vi.mock('./api', () => ({
  apiGet: vi.fn(),
}))

import { apiGet } from './api'

describe('fetchPublicUserCount', () => {
  afterEach(() => {
    __resetPublicStatsCatalogForTests()
    vi.mocked(apiGet).mockReset()
  })

  it('dedupes concurrent callers into one GET', async () => {
    let resolveApi!: (value: { usersCount: number }) => void
    vi.mocked(apiGet).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveApi = resolve
        })
    )

    const a = fetchPublicUserCount()
    const b = fetchPublicUserCount()
    expect(apiGet).toHaveBeenCalledTimes(1)
    resolveApi({ usersCount: 42 })
    await expect(a).resolves.toBe(42)
    await expect(b).resolves.toBe(42)
  })

  it('serves memory cache within TTL', async () => {
    vi.mocked(apiGet).mockResolvedValue({ usersCount: 7 })
    await expect(fetchPublicUserCount()).resolves.toBe(7)
    await expect(fetchPublicUserCount()).resolves.toBe(7)
    expect(apiGet).toHaveBeenCalledTimes(1)
  })
})
