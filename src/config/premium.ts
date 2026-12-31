/**
 * Каноничная конфигурация Premium/Free-доступа.
 * Цены и сроки тарифов — только из /api/plans (Supabase plans).
 */

export const PREMIUM_PLAN_IDS = {
  month: 'premium_1m',
  quarter: 'premium_3m',
  lifetime: 'premium_lifetime',
} as const

export const DEFAULT_PREMIUM_PLAN_ID = PREMIUM_PLAN_IDS.quarter

/** @deprecated Используйте /api/plans; оставлено для совместимости типов */
export const PREMIUM_PLAN = {
  id: DEFAULT_PREMIUM_PLAN_ID,
} as const

/** Лимит бесплатных вопросов в бесплатных колодах. */
export const FREE_LIMIT_PER_DECK = 15

/** Игры, доступные для входа без подписки. */
export const FREE_GAMES = [
  'card',
  'quiz',
  // Каталог открыт, чтобы гость мог войти по коду. Комнату создаёт только ведущий с Premium.
  'sled',
  'mafia-shadows',
  'doubles',
  'infected',
  // Каталог открыт для входа по коду; комнату создаёт только Premium-ведущий.
  'bunker',
  'ne-po-pravilam', // Guests enter by code. The server checks Premium on create.
  'v-teme',
  // Сезонный хаб и «Итоги года» — полностью бесплатны.
  'evening-under-the-tree',
  'year-review',
  // Каталог открыт, чтобы гость мог войти по коду / приглашению.
  // Создать комнату может только ведущий с Premium (сервер + клиент).
  'new-year-mystery',
  'last-snowflake',
] as const

/** Комиксы, доступные без подписки (отдельно от FREE_GAMES). */
export const FREE_COMICS = ['series-1', 'series-2', 'series-3'] as const

/**
 * Откат premium (было до временного снятия 2026-06-15):
 * FREE_GAMES = ['card', 'truth-dare', 'mafia', 'alias'] as const
 *
 * Игры, которые снова станут premium после отката:
 * - activity   (Активитус)
 * - sabotage   (Саботаж)
 * - quiz       (Битва умов)
 * - who-is-who (Кто тут кто?)
 * - phrase-translator (Переводчик фраз)
 * - freebie-trash (Фигня но бесплатно)
 * - russia-travel (Где мы?)
 *
 * Уже бесплатные (не трогать при откате): card, truth-dare, mafia, alias
 */

/** Бесплатные колоды карточной игры (по 15 вопросов). */
export const FREE_DECKS = [
  { game: 'card' as const, mode: 'couples' as const, deckId: 'aboutUs' },
  { game: 'card' as const, mode: 'couples' as const, deckId: 'feelings' },
  { game: 'card' as const, mode: 'party' as const, deckId: 'mostLikely' },
  { game: 'card' as const, mode: 'party' as const, deckId: 'factsAboutUs' },
] as const
