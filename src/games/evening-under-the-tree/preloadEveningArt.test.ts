/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  eveningGameIdFromTitle,
  prefetchEveningGame,
  preloadEveningKeyArt,
} from './preloadEveningArt'

describe('preloadEveningArt', () => {
  beforeEach(() => {
    document.head.innerHTML = ''
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({
        matches: false,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }),
    )
  })

  it('maps evening titles to game ids', () => {
    expect(eveningGameIdFromTitle('Кто украл Новый год?')).toBe('mystery')
    expect(eveningGameIdFromTitle('Последняя снежинка')).toBe('snowflake')
    expect(eveningGameIdFromTitle('Итоги года')).toBe('year')
    expect(eveningGameIdFromTitle('other')).toBeNull()
  })

  it('preloads collection-critical art without winter.webp on first call', () => {
    vi.useFakeTimers()
    preloadEveningKeyArt()
    const hrefs = [...document.querySelectorAll('link[rel="preload"]')].map(
      (n) => (n as HTMLLinkElement).href,
    )
    expect(hrefs.some((h) => h.includes('winter-header.webp'))).toBe(true)
    expect(hrefs.some((h) => h.includes('winter.webp'))).toBe(false)
    expect(hrefs.some((h) => h.includes('lobby-night.webp'))).toBe(false)
    vi.useRealTimers()
  })

  it('dedupes game prefetch links', () => {
    prefetchEveningGame('mystery')
    prefetchEveningGame('mystery')
    const scripts = [...document.querySelectorAll('link[rel="prefetch"][as="script"]')]
    expect(scripts.filter((n) => (n as HTMLLinkElement).href.includes('new-year-mystery')).length).toBe(1)
  })
})
