import { getGameById } from '../data/games'

/** Order of the numbered illustrations supplied with the WEB design. */
export const artKeys = [
  'bunker', 'v-teme', 'mafia', 'alias', 'activity', 'sabotage', 'quiz', 'truth-dare',
  'who-is-who', 'phrase-translator', 'freebie-trash', 'russia-travel', 'sled',
  'mafia-shadows', 'doubles', 'infected', 'card', 'evening-under-the-tree',
]

export const collection = artKeys.map((key, id) => {
  const game = getGameById(key)!
  return {
    id, key, title: game.title, people: game.playersLabel, online: game.catalogKey === 'online',
    type: game.description.split(/[•\n]/)[0].trim(),
  }
})
