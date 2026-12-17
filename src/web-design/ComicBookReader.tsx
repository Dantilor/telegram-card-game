import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, ChevronLeft, ChevronRight, Crown, X, ZoomIn, ZoomOut } from 'lucide-react'
import type { ComicSeries } from '../data/comics'
import { getComicCoverUrl, getComicPageUrl } from '../lib/comicAssets'
import { StatePanel } from './WebStates'
import { usePaper } from './paper'

function useComicDialog() {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current
    node?.showModal()
    return () => node?.close()
  }, [])
  return ref
}

export function LockedComic({ series, close, unlock }: { series: ComicSeries; close: () => void; unlock: () => void }) {
  const ref = useComicDialog()
  return <dialog className="lockedIssue" ref={ref} aria-label={series.subtitle}
    onCancel={e => { e.preventDefault(); close() }} onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="sheet center"><button className="close round" onClick={close} aria-label="Закрыть"><X/></button>
      <img src={getComicCoverUrl(series.id)} alt=""/><small>{series.title} · {series.pagesCount} страниц</small>
      <h2>{series.subtitle}</h2><p>Этот выпуск входит в Premium. Первые три серии можно читать бесплатно.</p>
      <button className="gold" onClick={unlock}><Crown/>О Premium</button>
      <button className="link" onClick={close}>К сериям</button>
    </div>
  </dialog>
}

export function MissingComic() {
  return <div className="gState"><StatePanel art="library" icon={BookOpen} kicker="Комиксы" title="Комикс не найден"
    description="Выберите выпуск на полке, чтобы начать чтение."><Link className="primary" to="/comics">Вернуться к комиксам</Link></StatePanel></div>
}

type Props = {
  series: ComicSeries; page: number; commit: (index: number) => void; next: () => void; nextTitle: string; close: () => void; toGames: () => void
}

export function BookReader({ series, page, commit, next, nextTitle, close, toGames }: Props) {
  const dialog = useComicDialog()
  const box = useRef<HTMLDivElement>(null)
  const [large, zoom] = useState(false)
  const [failedUrl, fail] = useState('')
  const [loadedUrl, loaded] = useState('')
  const url = getComicPageUrl(series.id, page)
  const { layer, front, turn, busy, gesture, tap } = usePaper(page, commit, p => getComicPageUrl(series.id, p), large, series.pagesCount)
  const last = page === series.pagesCount
  useEffect(() => { box.current?.scrollTo(0, 0) }, [page, large])
  function forward() {
    if (busy.current) return
    if (last) next()
    else turn(page + 1)
  }
  return <dialog ref={dialog} aria-label="Чтение комикса" className="reader" onCancel={e => { e.preventDefault(); close() }}
    onKeyDown={e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); forward() }
      if (e.key === 'ArrowLeft' && page > 1) { e.preventDefault(); turn(page - 1) }
    }}>
    <div className="readTop">
      <button aria-label="Закрыть" onClick={close}><X/></button><strong>{series.title} · {series.subtitle}</strong>
      <button aria-label={large ? 'Уместить страницу' : 'Увеличить'} onClick={() => { if (!busy.current) zoom(!large) }}>
        {large ? <ZoomOut/> : <ZoomIn/>}
      </button>
    </div>
    <div className={'readSurface' + (large ? ' big' : '')} ref={box} {...gesture} aria-busy={url !== loadedUrl && url !== failedUrl}>
      <canvas hidden ref={layer} aria-hidden="true"/>
      {url === failedUrl ? <button onClick={() => fail('')}>Загрузить ещё раз</button> : <>
        {url !== loadedUrl && <span className="bookLoad" role="status">Загружаем страницу…</span>}
        <img key={url} ref={front} src={url} draggable={false} alt={series.title + ', страница ' + page}
          onLoad={() => loaded(url)} onError={() => fail(url)} onClick={() => tap(() => zoom(!large))}/>
      </>}
    </div>
    <div className="readLine"><span style={{width: page / series.pagesCount * 100 + '%'}}/></div>
    <div className="readNav"><button onClick={() => page === 1 ? close() : turn(page - 1)}><ChevronLeft/>{page === 1 ? 'К сериям' : 'Назад'}</button>
      <strong aria-live="polite">{page} / {series.pagesCount}</strong>
      <button onClick={forward}>{last ? nextTitle : 'Дальше'}<ChevronRight/></button>
    </div>
    {last && nextTitle !== 'К играм' && <button className="bookToGames" onClick={toGames}>К играм</button>}
  </dialog>
}
