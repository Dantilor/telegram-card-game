/**
 * Prioritized evening art / bundle warmup.
 * Collection paints first; game scenes + JS/CSS warm on idle — never from /games catalog.
 */

import { preloadImages } from '../../utils/preloadImages'
import { webMysteryStylesheet, webSnowflakeStylesheet } from './eveningStylesheets'

const ART = '/evening-under-the-tree/catalog/art'

/** Visible on the hub immediately (mobile header by default). */
const COLLECTION_CRITICAL = [
  `${ART}/winter-header.webp`,
  `${ART}/mystery.webp`,
  `${ART}/snowflake.webp`,
  `${ART}/year-review.webp`,
] as const

const COLLECTION_DESKTOP = [
  `${ART}/winter-header-desktop.webp`,
  `${ART}/window-desktop.webp`,
] as const

/** Full-bleed scene backgrounds — only when a game is about to open. */
export const EVENING_SCENE_ART = {
  mystery: '/evening-under-the-tree/gnh-new-year-mystery/assets/lobby-night.webp',
  snowflake: '/evening-under-the-tree/last-snowflake/winter.webp',
  year: '/evening-under-the-tree/gnh-year-review/assets/turntable.webp',
} as const

const GAME_IDLE_ART = [
  EVENING_SCENE_ART.mystery,
  EVENING_SCENE_ART.snowflake,
  EVENING_SCENE_ART.year,
] as const

const FONT_REGULAR = '/evening-under-the-tree/catalog/fonts/noto-display-regular.woff'
const FONT_ITALIC = '/evening-under-the-tree/catalog/fonts/noto-display-italic.woff'

const MYSTERY_FONTS =
  'https://fonts.googleapis.com/css2?family=Prata&family=Alegreya:wght@400;500;700&family=Manrope:wght@400;500;600;700;800&display=swap'
const SNOW_FONTS =
  'https://fonts.googleapis.com/css2?family=PT+Serif:ital,wght@0,400;0,500;0,700;1,400&display=swap'

type GameId = 'mystery' | 'snowflake' | 'year'

const BUNDLES: Record<GameId, { css: string[]; scripts: string[]; images: string[] }> = {
  mystery: {
    css: [import.meta.env.MODE === 'web' ? webMysteryStylesheet : '/evening-under-the-tree/gnh-new-year-mystery/style.css?v=bg-arch-2'],
    scripts: ['/evening-under-the-tree/gnh-new-year-mystery/app.js?v=bg-arch-2'],
    images: [EVENING_SCENE_ART.mystery],
  },
  snowflake: {
    css: [import.meta.env.MODE === 'web' ? webSnowflakeStylesheet : '/evening-under-the-tree/last-snowflake/style.css?v=bg-arch-3'],
    scripts: [
      '/evening-under-the-tree/last-snowflake/config.js',
      '/evening-under-the-tree/last-snowflake/app.js?v=bg-arch-3',
    ],
    images: [EVENING_SCENE_ART.snowflake],
  },
  year: {
    css: ['/evening-under-the-tree/gnh-year-review/year-review.css?v=bg-arch-2'],
    scripts: [
      '/evening-under-the-tree/gnh-year-review/questions.js',
      '/evening-under-the-tree/gnh-year-review/year-review.js?v=bg-arch-2',
    ],
    images: [EVENING_SCENE_ART.year],
  },
}

let hubPrimed = false
const prefetchedGames = new Set<GameId>()

function isDesktopViewport(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(min-width: 900px)').matches
}

function injectLink(rel: string, href: string, attrs: Record<string, string> = {}): void {
  if (typeof document === 'undefined' || !href) return
  const key = `${rel}:${href}`
  const existing = document.head.querySelectorAll('link[data-gnh-evening-pre]')
  for (const node of existing) {
    if ((node as HTMLLinkElement).dataset.gnhEveningPre === key) return
  }
  const link = document.createElement('link')
  link.rel = rel
  link.href = href
  Object.entries(attrs).forEach(([k, v]) => link.setAttribute(k, v))
  link.dataset.gnhEveningPre = key
  document.head.appendChild(link)
}

function preloadAsFetch(href: string, as: string, type?: string): void {
  injectLink('preload', href, {
    as,
    ...(type ? { type } : {}),
    ...(as === 'font' ? { crossorigin: 'anonymous' } : {}),
  })
}

/**
 * Defer after a real wall-clock delay. requestIdleCallback alone fires almost
 * immediately on idle machines and races the hub critical path.
 */
function scheduleDeferred(fn: () => void, minMs: number): void {
  if (typeof window === 'undefined') return
  window.setTimeout(() => {
    if (typeof requestIdleCallback !== 'undefined') {
      requestIdleCallback(() => fn(), { timeout: 600 })
    } else {
      fn()
    }
  }, minMs)
}

/** Hub open: critical collection paint only; heavy game assets warm later. */
export function preloadEveningKeyArt(): void {
  if (hubPrimed || typeof window === 'undefined') return
  hubPrimed = true

  preloadAsFetch(FONT_REGULAR, 'font', 'font/woff')
  preloadAsFetch(FONT_ITALIC, 'font', 'font/woff')
  preloadAsFetch(COLLECTION_CRITICAL[0], 'image', 'image/webp')

  preloadImages([...COLLECTION_CRITICAL], { batchSize: 3, gapMs: 40 })

  if (isDesktopViewport()) {
    scheduleDeferred(() => {
      preloadImages([...COLLECTION_DESKTOP], { batchSize: 2, gapMs: 80 })
    }, 500)
  }

  // Remote game fonts after hub paint — not on the critical path.
  scheduleDeferred(() => {
    injectLink('preconnect', 'https://fonts.googleapis.com')
    injectLink('preconnect', 'https://fonts.gstatic.com', { crossorigin: 'anonymous' })
    injectLink('preload', MYSTERY_FONTS, { as: 'style' })
    injectLink('preload', SNOW_FONTS, { as: 'style' })
  }, 900)

  // Full-bleed scene art + game bundles after hub is stable.
  scheduleDeferred(() => {
    preloadImages([...GAME_IDLE_ART], { batchSize: 1, gapMs: 280 })
    prefetchEveningGame('mystery')
    scheduleDeferred(() => {
      prefetchEveningGame('snowflake')
      prefetchEveningGame('year')
    }, 900)
  }, 1400)

  // Warm React route chunks without executing game mount.
  scheduleDeferred(() => {
    void import('../../pages/NewYearMysteryLayout')
    void import('../../pages/LastSnowflakeLayout')
    void import('../../pages/YearReviewLayout')
  }, 2200)
}

/** Prefetch one game’s CSS/JS/scene art (deduped). Safe to call from card hover. */
export function prefetchEveningGame(id: GameId): void {
  if (typeof window === 'undefined' || prefetchedGames.has(id)) return
  prefetchedGames.add(id)
  const bundle = BUNDLES[id]
  preloadImages(bundle.images, { batchSize: 1, gapMs: 0 })
  for (const href of bundle.css) injectLink('prefetch', href, { as: 'style' })
  for (const src of bundle.scripts) injectLink('prefetch', src, { as: 'script' })
}

/** Call right before / while loading a game — raises scene art priority. */
export function prioritizeEveningScene(id: GameId): void {
  const src = EVENING_SCENE_ART[id]
  preloadAsFetch(src, 'image', 'image/webp')
  preloadImages([src], { batchSize: 1, gapMs: 0 })
  prefetchEveningGame(id)
}

export function eveningGameIdFromTitle(title: string): GameId | null {
  if (title === 'Кто украл Новый год?') return 'mystery'
  if (title === 'Последняя снежинка') return 'snowflake'
  if (title === 'Итоги года') return 'year'
  return null
}
