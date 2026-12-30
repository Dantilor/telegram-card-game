import { Leisure, useSection } from './Sections'
import { useState } from 'react'
import { getGameById, type Game } from '../data/games'
import { WEB_CATALOG_CATEGORIES, type WebCatalogCategoryId } from '../lib/webCatalogFilters'
import { ArtCard, DrawDialog, LibraryTabs } from './DesignCatalog'
import { Spotlight } from './Spotlight'
import { artKeys, storefrontOrder } from './data'
import { useGamePreview } from './useGamePreview'
import { DeckIcon } from './Draw'
import FavoriteGameGrid from './FavoriteGameGrid'

type Props = {
  games: Game[]
  premium: boolean
  category: WebCatalogCategoryId
  changeCategory: (id: WebCatalogCategoryId) => void
  open: (game: Game) => void
}

export default function WebCatalog({ games, premium, category, changeCategory, open }: Props) {
  const [drawing, setDrawing] = useState(false)
  const { inspect, preview } = useGamePreview(open)
  const section = useSection()
  if (section !== 'games') return <Leisure key={section} section={section as "cinema"|"ideas"|"table"} premium={premium}/>
  const choose = (index: number) => {
    setDrawing(false)
    const game = getGameById(artKeys[index])
    if (game) inspect(game)
  }
  const rank = (game: Game) => {
    const index = storefrontOrder.indexOf(game.id)
    return index < 0 ? storefrontOrder.length : index
  }
  const ordered = [...games].sort((a, b) => rank(a) - rank(b))
  const pool = games.map(g => artKeys.indexOf(g.id)).filter(i => i >= 0)
  return <section className="wrap catalog reveal">
    <LibraryTabs/>
    <Spotlight motion blocked={drawing || Boolean(preview)} onSelect={choose}/>
    <div className="heading"><h1>Каталог игр</h1>
      <button className="drawGame" disabled={!pool.length} onClick={() => setDrawing(true)}><DeckIcon/>Вытянуть игру</button>
    </div>
    <div className="filters" role="group" aria-label="Категории игр">{WEB_CATALOG_CATEGORIES.map(c =>
      <button key={c.id} aria-pressed={category === c.id} onClick={() => changeCategory(c.id)}>{c.label}</button>
    )}</div>
    {import.meta.env.MODE === 'web' ? <FavoriteGameGrid games={ordered} premium={premium} open={inspect} /> :
      <div className="games">{ordered.map(game => <ArtCard key={game.id} game={game} premium={premium} open={() => inspect(game)}/>)}</div>}
    {preview}
    {drawing && <DrawDialog pool={pool} close={() => setDrawing(false)} select={choose}/>}
  </section>
}
