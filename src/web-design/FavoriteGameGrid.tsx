import { Heart } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { Game } from '../data/games'
import { usePremium } from '../contexts/PremiumContext'
import { ArtCard } from './DesignCatalog'
import { useSavedGames } from './useSavedGames'

export default function FavoriteGameGrid({ games, premium, open }: {
  games: Game[]; premium: boolean; open: (game: Game) => void
}) {
  const { saved, setSaved, loading, hasAccount } = useSavedGames()
  const { loading: checkingAccess } = usePremium()
  const navigate = useNavigate()
  return <div className="games">{games.map(game => {
    const selected = premium && saved.has(game.id)
    const label = (selected ? 'Убрать из избранного' : 'В избранное') + ' — ' + game.title
    return <div className="game" key={game.id}>
      <ArtCard game={game} premium={premium} open={() => open(game)} />
      <button type="button" className="round heart" aria-pressed={selected} aria-label={label}
        title={label} disabled={loading || (!premium && checkingAccess)}
        onClick={() => premium && hasAccount ? setSaved(game.id, !selected) : navigate('/favorites')}>
        <Heart aria-hidden />
      </button>
    </div>
  })}</div>
}
