import { useState } from 'react'
import { BookOpen, Crown } from 'lucide-react'
import { COMIC_SERIES } from '../data/comics'
import { getComicCoverUrl } from '../lib/comicAssets'
import { isComicLocked } from '../lib/comicAccess'
import { LibraryTabs } from './DesignCatalog'
import { asset } from './assets'

export default function ComicsLibrary({ premium, open }: { premium: boolean; open: (id: string) => void }) {
  const [filter, setFilter] = useState<'all' | 'free' | 'premium'>('all')
  const issues = COMIC_SERIES.filter(series => filter === 'all' || series.access === filter)
  const featured = COMIC_SERIES[0]
  return <section className="wrap library reveal">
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
    <div className="roomControls"><h2>{filter === 'all' ? 'Все серии' : filter === 'free' ? 'Бесплатные' : 'В Premium'} <em>{issues.length}</em></h2>
      <div className="bookFilters">{([['all','Все'], ['free','Бесплатные'], ['premium','Premium']] as const).map(([id,label]) =>
        <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}</div></div>
    <div className="shelfBooks">{issues.map(series => <button key={series.id} className="issue" onClick={() => open(series.id)}>
      <span className="binding"><img src={getComicCoverUrl(series.id)} alt="" loading="lazy"/></span>
      <span className="number">{series.title}{isComicLocked(series.id, premium) ? <b><Crown/> Premium</b> : <b className="free">{series.access === 'premium' ? 'Доступно' : 'Бесплатно'}</b>}</span>
      <strong>{series.subtitle}</strong><small>{series.pagesCount} страниц</small>
    </button>)}</div>
  </section>
}
