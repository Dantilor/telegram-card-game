/**
 * WEB catalog filter registry — tags only; game cards stay in `data/games`.
 * One game may belong to several categories. Collections expand via member tags.
 */
import { FREE_GAMES } from '../config/premium'
import type { Game } from '../data/games'

export type WebCatalogCategoryId =
  | 'all'
  | 'online'
  | 'card'
  | 'company'
  | 'couples'
  | 'free'

export type WebCatalogCategory = {
  id: WebCatalogCategoryId
  label: string
}

/** UI order for category chips. */
export const WEB_CATALOG_CATEGORIES: readonly WebCatalogCategory[] = [
  { id: 'all', label: 'Все игры' },
  { id: 'online', label: 'Онлайн' },
  { id: 'company', label: 'Для компании' },
  { id: 'couples', label: 'Для двоих' },
  { id: 'card', label: 'Карточные' },
  { id: 'free', label: 'Бесплатные' },
] as const

const FREE_SET = new Set<string>(FREE_GAMES)

/**
 * Mechanic tags per catalog game id (from GAMES).
 * Free access is derived from FREE_GAMES — not duplicated here.
 */
const GAME_MECHANIC_TAGS: Readonly<Record<string, readonly WebCatalogCategoryId[]>> = {
  card: ['card', 'company', 'couples'],
  mafia: ['company'],
  alias: ['company'],
  activity: ['company'],
  sabotage: ['company'],
  quiz: ['company'],
  'truth-dare': ['company', 'couples'],
  'who-is-who': ['company'],
  'phrase-translator': ['company'],
  'freebie-trash': ['company'],
  'russia-travel': ['company'],
  sled: ['online', 'company'],
  'mafia-shadows': ['online', 'company'],
  doubles: ['online', 'company'],
  infected: ['online', 'company'],
  'ne-po-pravilam': ['online', 'company'],
  bunker: ['online', 'company'],
  'v-teme': ['online', 'company'],
  /**
   * «Вечер под ёлкой» — 3 games in one card:
   * mystery (online), snowflake (bluff/online), year-review (couples/company).
   */
  'evening-under-the-tree': ['online', 'company', 'couples'],
}

export const WEB_CATALOG_CATEGORY_STORAGE_KEY = 'gnh.web.catalog.category'

export function isWebCatalogCategoryId(value: unknown): value is WebCatalogCategoryId {
  return (
    typeof value === 'string' &&
    WEB_CATALOG_CATEGORIES.some((c) => c.id === value)
  )
}

export function readStoredWebCatalogCategory(): WebCatalogCategoryId {
  try {
    const raw = sessionStorage.getItem(WEB_CATALOG_CATEGORY_STORAGE_KEY)
    if (isWebCatalogCategoryId(raw)) return raw
  } catch {
    /* private mode / SSR */
  }
  return 'all'
}

export function storeWebCatalogCategory(id: WebCatalogCategoryId): void {
  try {
    sessionStorage.setItem(WEB_CATALOG_CATEGORY_STORAGE_KEY, id)
  } catch {
    /* ignore */
  }
}

/** All category ids that apply to a game (mechanics + free access). */
export function getWebCatalogTagsForGame(gameId: string): readonly WebCatalogCategoryId[] {
  const tags = new Set<WebCatalogCategoryId>(GAME_MECHANIC_TAGS[gameId] ?? [])
  if (FREE_SET.has(gameId)) tags.add('free')
  return [...tags]
}

export function gameMatchesWebCatalogCategory(
  gameId: string,
  category: WebCatalogCategoryId
): boolean {
  if (category === 'all') return true
  return getWebCatalogTagsForGame(gameId).includes(category)
}

function normalizeSearch(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

export function gameMatchesWebCatalogSearch(game: Game, query: string): boolean {
  const q = normalizeSearch(query)
  if (!q) return true
  const hay = normalizeSearch(`${game.title} ${game.description.replace(/\n/g, ' ')}`)
  return hay.includes(q)
}

export function filterWebCatalogGames(
  games: readonly Game[],
  category: WebCatalogCategoryId,
  searchQuery: string
): Game[] {
  return games.filter(
    (g) =>
      gameMatchesWebCatalogCategory(g.id, category) &&
      gameMatchesWebCatalogSearch(g, searchQuery)
  )
}

export function isWebCatalogFilterActive(
  category: WebCatalogCategoryId,
  searchQuery: string
): boolean {
  return category !== 'all' || normalizeSearch(searchQuery).length > 0
}
