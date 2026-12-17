import { BookOpen, Crown } from 'lucide-react'
import { COMIC_SERIES } from '../data/comics'
import { getComicCoverUrl } from '../lib/comicAssets'
import { isComicLocked } from '../lib/comicAccess'
import { LibraryTabs } from './DesignCatalog'
import { asset } from './assets'

export default function ComicsLibrary({ premium, open }: { premium: boolean; open: (id: string) => void }) {
  const featured = COMIC_SERIES[0]
  return <section className="library">
    <LibraryTabs comics/>
    <div className="readingDesk" style={{ backgroundImage: 'url('+asset('/art/library.webp')+')' }}>
      <div className="bookIntro"><h1>Комиксы<br/><em>с Хостиком</em></h1>
        <p>{featured.title} · {featured.subtitle}</p>
        <button className="gold" onClick={() => open(featured.id)}><BookOpen/> Читать</button>
      </div>
      <button className="featureBook" aria-label={'Открыть '+featured.title} onClick={() => open(featured.id)}>
        {[2,1,0].map(i => <img key={i} alt="" src={getComicCoverUrl(COMIC_SERIES[i].id)}/>)}
      </button>
    </div>
    <div className="roomControls"><h2>Все серии <em>{COMIC_SERIES.length}</em></h2></div>
    <div className="shelfBooks">{COMIC_SERIES.map(series => <button key={series.id} className="issue" onClick={() => open(series.id)}>
      <span className="binding"><img src={getComicCoverUrl(series.id)} alt="" loading="lazy"/></span>
      <span className="number">{series.title}{isComicLocked(series.id, premium) ? <b><Crown/> Premium</b> : <b className="free">Доступно</b>}</span>
      <strong>{series.subtitle}</strong><small>{series.pagesCount} страниц</small>
    </button>)}</div>
  </section>
}
