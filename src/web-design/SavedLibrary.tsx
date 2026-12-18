import type { ComponentProps } from 'react'
import { Heart, LayoutGrid, Play, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { GAMES } from '../data/games'
import { gameStartPath } from '../lib/webPremiumCatalog'
import { requestFullscreenOnUserGesture } from '../lib/telegramTheme'
import { unlockEveningCollectionMusicFromGesture } from '../games/evening-under-the-tree/eveningCollectionMusic'
import { artKeys } from './data'
import { asset } from './assets'
import SavedQuestions from './SavedQuestions'
import { useSavedGames } from './useSavedGames'
import './savedLibrary.css'

export default function SavedLibrary(props: ComponentProps<typeof SavedQuestions>) {
  const { pathname } = useLocation()
  const { saved, setSaved, loading, hasAccount, refreshSession } = useSavedGames()
  if (pathname !== '/favorites') return <SavedQuestions {...props} />
  const games = GAMES.filter(game => saved.has(game.id))
  return <div className="savedLibrary">
    <h1>Избранное</h1>
    <section className="ws-saved" aria-labelledby="saved-games-title">
      <h2 id="saved-games-title">Избранные игры</h2>
      {loading ? <p role="status">Загружаем игры…</p> : !hasAccount ? <div className="ws-saved-empty">
        <p role="alert">Не удалось загрузить аккаунт с избранными играми.</p>
        <button type="button" onClick={() => { void refreshSession() }}>Повторить</button>
      </div> : games.length ? <ul className="savedLibrary-games">{games.map(game => {
        const index = artKeys.indexOf(game.id)
        const image = index >= 0 ? asset('/art/g' + index + '.webp') : game.image
        return <li key={game.id}>
          <Link to={gameStartPath(game.id)} aria-label={'Играть — ' + game.title} onClick={() => {
            if (game.id === 'card') requestFullscreenOnUserGesture()
            if (game.id === 'evening-under-the-tree') unlockEveningCollectionMusicFromGesture()
          }}>
            {image && <img src={image} alt="" loading="lazy" />}
            <strong>{game.title}</strong><Play size={18} aria-hidden />
          </Link>
          <button type="button" aria-label={'Убрать из избранного — ' + game.title} onClick={() => setSaved(game.id, false)}>
            <X size={18} aria-hidden />
          </button>
        </li>
      })}</ul> : <div className="ws-saved-empty">
        <Heart aria-hidden /><p>Нажми на сердечко у игры в каталоге, чтобы сохранить её здесь.</p>
        <Link to="/games"><LayoutGrid aria-hidden />Выбрать игру</Link>
      </div>}
    </section>
    <SavedQuestions {...props} />
  </div>
}
