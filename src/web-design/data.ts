import { getGameById } from '../data/games'
import { SEO_GAMES } from '../seo/seoContent'

/** Order of the numbered illustrations, with the short genre printed on each box. */
const artwork = [
  ['bunker', 'Выживание'], ['v-teme', 'Блеф'], ['mafia', 'Скрытые роли'],
  ['alias', 'На время'], ['activity', 'Пантомима'], ['sabotage', 'Дедукция'],
  ['quiz', 'Викторина'], ['truth-dare', 'Вызовы'], ['who-is-who', 'Ситуации'],
  ['phrase-translator', 'Импровизация'], ['freebie-trash', 'Юмор'], ['russia-travel', 'Путешествия'],
  ['sled', 'Детектив'], ['mafia-shadows', 'Скрытые роли'], ['doubles', 'Блеф'],
  ['infected', 'Выживание'], ['card', 'Вопросы'], ['evening-under-the-tree', 'Праздничная серия'],
  ...(import.meta.env.MODE === 'web' ? [['ne-po-pravilam', 'Игра-шоу']] : []),
]
export const artKeys = artwork.map(([key]) => key)

const formatLabels: Record<string, string> = {
  bunker: '4–12 игроков', 'v-teme': '3–8 игроков', card: 'От 2 игроков',
  'evening-under-the-tree': '3 игры',
}
export const collection = artwork.map(([key, type], id) => {
  const game = getGameById(key)!
  const people = game.playersLabel || SEO_GAMES[key]?.players?.split(' по ')[0] || formatLabels[key] || 'Для компании'
  return { id, key, title: game.title, people, online: game.catalogKey === 'online', type }
})

/** Display order of the archive storefront. Permissions and filters use the live catalogue. */
export const storefrontOrder = [
  'ne-po-pravilam', 'mafia-shadows', 'bunker', 'v-teme', 'alias', 'sled', 'card', 'quiz', 'truth-dare',
  'evening-under-the-tree', 'doubles', 'infected', 'mafia', 'activity', 'sabotage',
  'who-is-who', 'phrase-translator', 'freebie-trash', 'russia-travel',
]
