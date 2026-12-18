import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { LockKeyhole, Play, Users, X } from 'lucide-react'
import type { Game } from '../data/games'
import { COMIC_SERIES } from '../data/comics'
import { GAMES } from '../data/games'
import { isGameLocked } from '../utils/access'
import { hapticSelection } from '../utils/haptics'
import { LibraryIcon } from './LibraryIcons'
import { Draw } from './Draw'
import { artKeys, collection } from './data'
import { asset } from './assets'

export function LibraryTabs({ comics = false }) {
  return <nav className="libraryBar" aria-label="Раздел каталога">
    {[false, true].map(book => <Link key={String(book)} aria-current={book === comics ? 'page' : undefined}
      className={book === comics ? 'selected' : undefined} to={book ? '/comics' : '/games'} onClick={hapticSelection}>
      <LibraryIcon book={book}/>{book ? 'Комиксы' : 'Игры'}<small>{book ? COMIC_SERIES.length : GAMES.length}</small>
    </Link>)}
  </nav>
}

export function ArtCard({ game, premium, open }: { game: Game; premium: boolean; open: () => void }) {
  const index = artKeys.indexOf(game.id)
  const metadata = collection[index]
  const badge = isGameLocked(game.id, premium) ? 'Premium' : game.catalogKey === 'online' ? 'Онлайн' : null
  return <article className="game" data-game-id={game.id}><button className="tile" onClick={open}>
    <div className="cover" data-game={index}>
      <img loading="lazy" src={index < 0 ? game.image : asset('/art/g' + index + '.webp')} alt=""/>
      <span className="play"><Play fill="currentColor"/></span>
      {badge && <span className="webCoverBadge">{badge === 'Premium' && <LockKeyhole size={13}/>} {badge}</span>}
    </div><strong>{game.title}</strong><small>{metadata ? <>
      <Users aria-hidden/>{metadata.people}<span className="genre"><b>·</b> {metadata.type}</span>
    </> : game.playersLabel || game.description.split('•')[0]}</small>
  </button></article>
}

export function DrawDialog({ pool, close, select }: { pool: number[]; close: () => void; select: (id: number) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} onClose={close} aria-labelledby="modal-heading">
    <div className="sheet"><button className="close" aria-label="Закрыть" onClick={close}><X/></button>
      <Draw pool={pool} onSelect={select}/>
    </div>
  </dialog>
}
