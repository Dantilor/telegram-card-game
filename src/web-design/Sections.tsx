import { createPortal } from 'react-dom'
import { usePremium } from '../contexts/PremiumContext'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LibraryIcon } from './LibraryIcons'
import { hapticSelection } from '../utils/haptics'
import { GAMES } from '../data/games'
import { COMIC_SERIES } from '../data/comics'
import './sections.css'

const sections = [
  ['games','Игры','Игры'], ['comics','Комиксы','Комиксы'], ['cinema','Кино и сериалы','Кино'],
  ['ideas','Чем заняться','Идеи'], ['table','К столу','К столу'],
] as const

function SymbolFor({id}:{id:string}) {
  if(id === 'comics' || id === 'games') return <LibraryIcon book={id === 'comics'}/>
  return <svg className="libraryIcon" aria-hidden="true" viewBox="0 0 64 54" stroke="#29194b" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
    {id === 'cinema' ? <g transform="rotate(-6 32 27)">
      <rect x="7" y="18" width="50" height="31" rx="5" fill="#9874ee"/><path d="M27 25L42 33L27 42Z" fill="#fffdf3"/>
      <g transform="rotate(-10 7 18)"><rect x="7" y="9" width="50" height="11" rx="2" fill="#fff5df"/><path d="M12 19L19 10M26 19L33 10M40 19L47 10" strokeWidth="6"/></g>
    </g> : id === 'ideas' ? <g transform="rotate(10 32 27)">
      <path d="M24 37C24 32 15 30 15 19A17 17 0 0 1 49 19C49 30 40 32 40 37Z" fill="#ffce46"/>
      <path d="M24 37H40V44Q32 56 24 44Z" fill="#aa8cf9"/><path d="M32 36V25L26 19M32 25L38 19M4 13L9 16M5 32L10 29M60 13L55 16M59 32L54 29M25 43H39"/>
    </g> : <g><circle cx="32" cy="10" r="5" fill="#fcb92e"/><path d="M8 37A24 24 0 0 1 56 37Z" fill="#60d9c2"/><path d="M3 37H61L54 46H10Z" fill="#ffd45c"/><path d="M18 29Q20 23 27 21" stroke="#fff" strokeWidth="4"/></g>}
  </svg>
}

const benefits = {
  cinema:['Кино и сериалы','830 фильмов, сериалов и мультфильмов в 80 подборках. Выбирайте вместе с друзьями в «Решателе».'],
  ideas:['Чем заняться','52 идеи и 12 готовых планов для двоих и компании. Выбирайте даты в календаре или оставьте только выходные.'],
  table:['К столу','30 рецептов на компанию. Укажите число гостей, чтобы рассчитать порции и собрать список покупок.'],
} as const
type Benefit = keyof typeof benefits
function PremiumNotice({reason,close}:{reason:Benefit;close:()=>void}) {
  const ref = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const [title,detail] = benefits[reason]
  useEffect(()=>{ref.current?.showModal()},[])
  return <dialog className="gnhAccess" ref={ref} aria-labelledby="accessTitle"
    onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget) close()}}>
    <div className="accessPaper">
      <button type="button" className="exitAccess" aria-label="Закрыть окно Premium" onClick={close}>×</button>
      <div className="accessBrand"><img src="/leisure/assets/crown.webp" alt=""/>GameNight Premium</div>
      <h2 id="accessTitle">{title}</h2><p>{detail}</p>
      <button type="button" className="buyAccess" onClick={()=>navigate('/premium')}>Открыть Premium</button>
      <button type="button" className="skipAccess" onClick={close}>Вернуться в каталог</button>
    </div>
  </dialog>
}

export function useSection() {
  const { pathname, search } = useLocation()
  const key = new URLSearchParams(search).get('section')
  return pathname === '/comics' ? 'comics' : sections.find(([id]) => id === key && id !== 'comics')?.[0] ?? 'games'
}
export function LibraryTabs({comics = false}) {
  const selected = useSection()
  // Keep the five links outside the iOS scrolling layer on phones.
  const [dock, setDock] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    const mobile = window.matchMedia('(max-width: 760px), (pointer: coarse) and (orientation: landscape) and (max-height: 500px)')
    const sync = () => setDock(mobile.matches ? document.getElementById('catalogDock') : null)
    sync()
    mobile.addEventListener('change', sync)
    return () => mobile.removeEventListener('change', sync)
  }, [])
  const tabs = <nav className="libraryBar gnhSections" aria-label="Раздел каталога">
    {sections.map(([key,title,short]) => {
      const current = key === (comics ? 'comics' : selected)
      return <Link key={key} aria-label={title} aria-current={current ? 'page' : undefined}
        className={current ? 'selected' : undefined} onClick={()=>hapticSelection()}
        to={key === 'games' || key === 'comics' ? '/'+key : '/games?section='+key}>
        <SymbolFor id={key}/><span className="fullLabel">{title}</span><span className="shortLabel">{short}</span>
        {key === 'games' ? <small>{GAMES.length}</small> : key === 'comics' ? <small>{COMIC_SERIES.length}</small> : null}
      </Link>
    })}
  </nav>
  return dock ? createPortal(tabs, dock) : tabs
}

export function Leisure({section, premium}:{section:Benefit;premium:boolean}) {
  const host = useRef<HTMLDivElement>(null)
  const {loading} = usePremium()
  const [notice,setNotice] = useState<Benefit|null>(null)
  const [phase,setPhase] = useState<'pending'|'ready'|'error'>('pending')
  const active = useRef(section)
  const switchTab = useRef<((key: Benefit) => void) | null>(null)
  useLayoutEffect(() => {
    active.current = section
    setNotice(null)
    switchTab.current?.(section)
  }, [section])

  useEffect(() => {
    setPhase('pending')
    if (loading) return
    const node = host.current!
    const root = node.shadowRoot || node.attachShadow({mode:'open'})
    const controller = new AbortController()
    const { signal } = controller
    node.closest('.pageScroll')?.scrollTo(0,0)
    const url = '/leisure/app.js'
    import(/* @vite-ignore */ url).then(async module => {
      if (signal.aborted) return
      const first = active.current
      const select = await module.mount(root,first,premium,signal,setNotice)
      if (signal.aborted) return
      switchTab.current = select
      if (first !== active.current) select(active.current)
      const css = root.querySelector('link')
      if (css && !css.sheet) {
        css.addEventListener('load', () => setPhase('ready'), {once:true,signal})
        css.addEventListener('error', () => setPhase('error'), {once:true,signal})
      } else setPhase('ready')
    }).catch(() => { if (!signal.aborted) setPhase('error') })
    return () => {
      switchTab.current = null
      controller.abort()
      root.replaceChildren()
    }
  },[premium,loading])
  return <section className="wrap catalog leisureCatalog">
    <LibraryTabs/>
    {phase === 'pending' && <div className="catalogWait" role="status">Готовим подборки…</div>}
    {phase === 'error' && <button className="primary" onClick={()=>location.reload()}>Повторить загрузку</button>}
    <div ref={host} className="leisureHost" style={{display:phase === 'ready' ? undefined : 'none'}}/>
    {notice && !premium && <PremiumNotice reason={notice} close={()=>setNotice(null)}/>}
  </section>
}
