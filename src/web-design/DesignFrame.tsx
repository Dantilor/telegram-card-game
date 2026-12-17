import { House, LayoutGrid, Heart, UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useRef, useEffect, type ReactNode } from 'react'
import { usePremium } from '../contexts/PremiumContext'
import { isFavoritesLocked } from '../utils/access'
import { hapticSelection } from '../utils/haptics'
import { requestFullscreenOnUserGesture } from '../lib/telegramTheme'
import { asset } from './assets'
import './fonts/web-fonts.css'
import './styles.css'
import './responsive.css'
import './deck.css'
import './front.css'
import './comics.css'
import './finish.css'
import './premieres.css'
import './Premium.css'
import './integration.css'
import './interface.css'

const tabs = [
  ['/', 'Главная', House], ['/games', 'Каталог', LayoutGrid],
  ['/favorites', 'Избранное', Heart], ['/profile', 'Профиль', UserRound],
] as const

export default function DesignFrame({ children }: { children: ReactNode }) {
  const { pathname, hash } = useLocation()
  const { isPremium } = usePremium()
  const scroll = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const target = hash === '#faq' ? 'profile-faq' : hash.slice(1)
    if (target) document.getElementById(target)?.scrollIntoView()
    else scroll.current?.scrollTo(0, 0)
  }, [pathname, hash])
  function nav(mobile: boolean) {
    return tabs.map(([path, label, Icon]) => {
      const active = path === pathname || (path === '/games' && pathname.startsWith('/comics'))
      const to = path === '/favorites' && isFavoritesLocked(isPremium) ? '/premium?focus=plans' : path
      return <Link key={path} to={to} aria-current={active ? 'page' : undefined} onClick={() => {
        hapticSelection()
        if (path === '/games') requestFullscreenOnUserGesture()
      }}>
        {mobile && path === '/profile' ? <span className="navPic"><img src={asset('/art/avatar0.webp')} alt="" /></span> : <Icon/>}
        {label}
      </Link>
    })
  }
  return <div className={'gnh gnh-design' + (pathname === '/' ? ' atHome' : '')}>
    <div className="pageScroll" ref={scroll}>
      <header><div className="wrap header">
        <Link className="brand" to="/" aria-label="GameNight Host — главная">
          <img src={asset('/art/reference-mark-web.webp')} alt=""/><span>GNH</span>
        </Link>
        <nav aria-label="Основная навигация">{nav(false)}</nav>
        {!isPremium && <Link className="premiumLink" to="/premium"><span>Premium</span></Link>}
      </div></header>
      <main>{children}</main>
    </div>
    <nav className="bottom" aria-label="Навигация на телефоне">{nav(true)}</nav>
  </div>
}
