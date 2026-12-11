import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import HomeButton from '../components/HomeButton'
import BackButton from '../components/BackButton'
import { Icon } from '../ui/icons'
import { useBack } from '../hooks/useBack'
import { hapticSelection } from '../utils/haptics'
import { haptic } from '../utils/telegram'
import {
  disposeEveningCollectionMusic,
  isEveningCollectionMusicPlaying,
  playEveningCollectionMusic,
  readMusicPreference,
  stopEveningCollectionMusic,
  tryResumeEveningCollectionMusic,
  writeMusicPreference,
} from '../games/evening-under-the-tree/eveningCollectionMusic'
import {
  applyEveningTelegramChrome,
  EVENING_TG_CHROME,
} from '../games/evening-under-the-tree/eveningTelegramChrome'
import { preloadEveningKeyArt } from '../games/evening-under-the-tree/preloadEveningArt'
import '../styles/GamePageShell.css'
import '../games/evening-under-the-tree/EveningGameHost.css'
import '../games/evening-under-the-tree/EveningWebIsolation.css'
import '../games/evening-under-the-tree/eveningMotion.css'
import './EveningCollection.css'

const ART = '/evening-under-the-tree/catalog/art'
const HEADER = `${ART}/winter-header.webp`
const HEADER_DESKTOP = `${ART}/winter-header-desktop.webp`

const GAMES = [
  {
    id: 'new-year-mystery',
    to: '/new-year-mystery',
    tag: 'Детектив',
    title: 'Кто украл Новый год?',
    desc: 'Сопоставьте улики и найдите пропавший ключ.',
    art: `${ART}/mystery.webp`,
    tone: 'mystery' as const,
  },
  {
    id: 'last-snowflake',
    to: '/last-snowflake',
    tag: 'Блеф',
    title: 'Последняя снежинка',
    desc: 'Рискните запасом и перехитрите соперников.',
    art: `${ART}/snowflake.webp`,
    tone: 'snow' as const,
  },
  {
    id: 'year-review',
    to: '/year-review',
    tag: 'Разговорная',
    title: 'Итоги года',
    desc: 'Вытяните вопрос и вспомните год вместе.',
    art: `${ART}/year-review.webp`,
    tone: 'year' as const,
  },
]

/**
 * Seasonal hub «Вечер под ёлкой» — festive entry to three already-integrated games.
 * Header art loads only when this route mounts (no global preload).
 */
export default function EveningUnderTheTreeLayout() {
  const handleBack = useBack('/games')
  const [musicOn, setMusicOn] = useState(() => isEveningCollectionMusicPlaying())
  const [heroLoaded, setHeroLoaded] = useState(false)
  const [artLoaded, setArtLoaded] = useState<Record<string, boolean>>({})

  useEffect(() => {
    preloadEveningKeyArt()
    const releaseChrome = applyEveningTelegramChrome(EVENING_TG_CHROME.collection)

    const syncPlaying = () => setMusicOn(isEveningCollectionMusicPlaying())

    // Resume if preferred (gesture may already have started play from catalog card).
    if (readMusicPreference()) {
      void tryResumeEveningCollectionMusic().then(syncPlaying)
    } else {
      setMusicOn(false)
    }

    const onHide = () => {
      stopEveningCollectionMusic()
      disposeEveningCollectionMusic()
      setMusicOn(false)
    }
    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        stopEveningCollectionMusic()
        setMusicOn(false)
      }
    }
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onVis)
      // Leaving hub → stop playback but keep preference (resume on return).
      stopEveningCollectionMusic()
      releaseChrome()
    }
  }, [])

  const toggleMusic = useCallback(async () => {
    haptic('light')
    if (isEveningCollectionMusicPlaying() || musicOn) {
      stopEveningCollectionMusic({ rememberOff: true })
      setMusicOn(false)
      return
    }
    writeMusicPreference(true)
    const ok = await playEveningCollectionMusic()
    setMusicOn(ok)
  }, [musicOn])

  const markArt = useCallback((id: string) => {
    setArtLoaded((prev) => (prev[id] ? prev : { ...prev, [id]: true }))
  }, [])

  return (
    <div
      className="evening-collection evening-host game-page game-page--enter"
      data-evening-game="Вечер под ёлкой"
    >
      <div className="evening-collection__hero" aria-hidden>
        <picture>
          <source media="(min-width: 900px)" srcSet={HEADER_DESKTOP} width={1024} height={576} />
          <img
            className={`evening-collection__hero-img${heroLoaded ? ' is-loaded' : ''}`}
            src={HEADER}
            alt=""
            width={1586}
            height={992}
            decoding="async"
            fetchPriority="high"
            onLoad={() => setHeroLoaded(true)}
            ref={(img) => {
              if (img?.complete) setHeroLoaded(true)
            }}
          />
        </picture>
        <div className="evening-collection__hero-fade" />
      </div>

      <div className="game-page__top evening-collection__top">
        <HomeButton
          className="game-page__nav-btn"
          onBeforeNavigate={() => {
            stopEveningCollectionMusic()
            return false
          }}
        />
        <button
          type="button"
          className="btn btn--ghost home-btn game-page__nav-btn evening-collection__sound"
          aria-label={musicOn ? 'Выключить музыку' : 'Включить музыку'}
          aria-pressed={musicOn}
          onClick={() => void toggleMusic()}
        >
          <Icon name={musicOn ? 'volume' : 'volume-off'} size="sm" />
        </button>
        <BackButton
          onClick={() => {
            stopEveningCollectionMusic()
            handleBack()
          }}
          className="game-page__nav-btn game-page__back"
        />
      </div>

      <header className="evening-collection__intro">
        <h1>
          Вечер <em>под ёлкой</em>
        </h1>
        <span className="evening-collection__star" aria-hidden>
          ✦
        </span>
        <p>Уютная коллекция новогодних игр для компании друзей.</p>
      </header>

      <nav className="evening-collection__list" aria-label="Выбор игры">
        {GAMES.map((game) => (
          <Link
            key={game.id}
            className={`evening-collection__card evening-collection__card--${game.tone}`}
            to={game.to}
            aria-labelledby={`ec-${game.id}`}
            onClick={() => {
              stopEveningCollectionMusic()
              hapticSelection()
            }}
          >
            <div
              className={`evening-collection__art${artLoaded[game.id] ? ' is-loaded' : ''}`}
              style={{ ['--ec-art' as string]: `url('${game.art}')` }}
              aria-hidden
              ref={(node) => {
                if (!node || artLoaded[game.id]) return
                const probe = new Image()
                probe.onload = () => markArt(game.id)
                probe.src = game.art
                if (probe.complete) markArt(game.id)
              }}
            />
            <div className="evening-collection__body">
              <span className="evening-collection__tag">{game.tag}</span>
              <h2 id={`ec-${game.id}`}>{game.title}</h2>
              <p>{game.desc}</p>
              <span className="evening-collection__chevron" aria-hidden>
                ›
              </span>
            </div>
          </Link>
        ))}
      </nav>
    </div>
  )
}
