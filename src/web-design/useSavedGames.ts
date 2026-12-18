import { useSyncExternalStore } from 'react'
import { GAMES } from '../data/games'
import { useWebSession } from '../shell/WebSessionContext'
import { readFavoritesStorage, subscribeToFavorites, writeFavoritesStorage } from './favoritesStorage'

export function useSavedGames() {
  const { session, ready, refreshSession } = useWebSession()
  const account = session?.webAccountId || (session?.telegramId ? 'tg-' + session.telegramId : null)
  const prefix = 'gnh_web_favorite_game:' + account + ':'
  // Independent keys let two tabs save different games without replacing one another's list.
  const snapshot = useSyncExternalStore(subscribeToFavorites, () => account
    ? GAMES.filter(game => readFavoritesStorage(prefix + game.id) === '1').map(game => game.id).join(',')
    : '', () => '')
  const saved = new Set(snapshot ? snapshot.split(',') : [])
  function setSaved(id: string, value: boolean) {
    if (!account) return
    writeFavoritesStorage(prefix + id, value ? '1' : null)
  }
  return { saved, setSaved, loading: !ready, hasAccount: Boolean(account), refreshSession }
}
