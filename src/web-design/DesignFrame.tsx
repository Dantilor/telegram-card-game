import { House, LayoutGrid, Heart, UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useRef, useEffect, type ReactNode } from 'react'
import { usePremium } from '../contexts/PremiumContext'
import { isFavoritesLocked } from '../utils/access'
import { hapticSelection } from '../utils/haptics'
import { requestFullscreenOnUserGesture } from '../lib/telegramTheme'
import { GNH_OPERATOR } from '../lib/gnhOperator'
import { useWebAppearance } from './appearance'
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
import './checkout.css'

const tabs = [
  ['/', 'Главная', House], ['/games', 'Каталог', LayoutGrid],
  ['/favorites', 'Избранное', Heart], ['/profile', 'Профиль', UserRound],
] as const

export default function DesignFrame({ children }: { children: ReactNode }) {
  const { pathname, hash, state } = useLocation()
  const { isPremium, loading, authError, authError401, serverError503 } = usePremium()
  const { portrait } = useWebAppearance()
  const scroll = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (pathname === '/profile' && hash && state?.profileTab) return
    const target = hash === '#faq' ? 'profile-faq' : hash.slice(1)
    if (target) document.getElementById(target)?.scrollIntoView()
    else scroll.current?.scrollTo(0, 0)
  }, [pathname, hash, state])
  const profileRoute = ['/profile', '/recover', '/login', '/link-web', '/email/confirm'].includes(pathname)
  const showFooter = profileRoute || ['/games', '/comics', '/card', '/decks', '/decks/custom', '/favorites'].includes(pathname)
  function nav(mobile: boolean) {
    return tabs.map(([path, label, Icon]) => {
      const active = path === pathname || (path === '/profile' && profileRoute) || (path === '/games' && pathname.startsWith('/comics'))
      const to = path === '/favorites' && !loading && !authError && !authError401 && !serverError503 && isFavoritesLocked(isPremium) ? '/premium?focus=plans&from=favorites' : path
      return <Link key={path} to={to} aria-current={active ? 'page' : undefined} onClick={() => {
        hapticSelection()
        if (path === '/games') requestFullscreenOnUserGesture()
      }}>
        {mobile && path === '/profile' ? <span className="navPic"><img src={portrait} alt="" /></span> : <Icon/>}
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
        {!isPremium && <Link className="premiumLink" to="/premium" aria-current={pathname === '/premium' ? 'page' : undefined}><span>Premium</span></Link>}
      </div></header>
      <main>{children}</main>
      {showFooter && <footer className="wrap webInteriorFooter">
        <span>GameNight Host</span><Link to="/profile#help">Помощь</Link>
        <a href="/contacts.html">Контакты и реквизиты</a>
        <a href={GNH_OPERATOR.supportUrl} target="_blank" rel="noopener noreferrer">Поддержка</a>
      </footer>}
    </div>
    <div id="catalogDock" />
    <nav className="bottom" aria-label="Навигация на телефоне">{nav(true)}</nav>
  </div>
}
