import HomeButton from './HomeButton'
import BackButton from './BackButton'
import '../styles/onlineGameNav.css'

type OnlineGameNavBarProps = {
  onBack: () => void
  /** If returns true, home navigation is prevented (exit confirm etc.). */
  onBeforeHomeNavigate?: () => boolean
  /** Game-specific shell class: ms-nav | dv-nav | inf-nav | sled-nav */
  className?: string
}

/**
 * Compact online-game nav: «Назад» слева, «Домой» справа.
 * Self-contained styles via onlineGameNav.css (does not require GamePageShell).
 */
export default function OnlineGameNavBar({
  onBack,
  onBeforeHomeNavigate,
  className = '',
}: OnlineGameNavBarProps) {
  return (
    <nav
      className={['online-game-nav', 'game-page', className].filter(Boolean).join(' ')}
      aria-label="Навигация по игре"
    >
      <div className="online-game-nav__bar game-page__top">
        <BackButton className="game-page__nav-btn online-game-nav__btn" onClick={onBack} />
        <HomeButton
          className="game-page__nav-btn online-game-nav__btn"
          onBeforeNavigate={onBeforeHomeNavigate}
        />
      </div>
    </nav>
  )
}
