import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GAMES } from '../data/games'
import { PRELOAD_GAMES_CATALOG_URLS, RESPONSIVE_ARTWORK } from '../assets/images'
import { useBack } from '../hooks/useBack'
import { requestFullscreenOnUserGesture } from '../lib/telegramTheme'
import { usePremium } from '../contexts/PremiumContext'
import { isWebShell } from '../config/shell'
import {
  filterWebCatalogGames,
  isWebCatalogFilterActive,
  readStoredWebCatalogCategory,
  storeWebCatalogCategory,
  type WebCatalogCategoryId,
} from '../lib/webCatalogFilters'
import { isGameLocked } from '../utils/access'
import { hapticSelection } from '../utils/haptics'
import { scheduleIdleImports, scheduleWhenIdle } from '../utils/scheduleWhenIdle'
import { preloadImages } from '../utils/preloadImages'
import HomeButton from '../components/HomeButton'
import BackButton from '../components/BackButton'
import HeroGameCard from '../components/HeroGameCard'
import GamesGrid from '../components/GamesGrid'
import GamesPageHeader from '../components/GamesPageHeader'
import CatalogTabs from '../components/CatalogTabs'
import WebCatalogFilters from '../components/WebCatalogFilters'
import SmartImage from '../components/SmartImage'
import { formatGameTags } from '../utils/gameTags'
import { unlockEveningCollectionMusicFromGesture } from '../games/evening-under-the-tree/eveningCollectionMusic'
import './Games.css'

const HERO_GAME_ID = 'card'
const BOTTOM_HERO_GAME_ID = 'russia-travel'
const FEATURED_HERO_GAME_ID = 'who-is-who'
const EVENING_HERO_GAME_ID = 'evening-under-the-tree'

const GRID_EXCLUDED_GAME_IDS = new Set([
  HERO_GAME_ID,
  BOTTOM_HERO_GAME_ID,
  FEATURED_HERO_GAME_ID,
  EVENING_HERO_GAME_ID,
])

const READY_GAME_ROUTES: Record<string, string> = {
  alias: '/alias',
  activity: '/activity',
  mafia: '/mafia',
  quiz: '/quiz',
  'truth-dare': '/truth-dare',
  sabotage: '/sabotage',
  'who-is-who': '/who-is-who',
  'phrase-translator': '/phrase-translator',
  'freebie-trash': '/freebie-trash',
  'russia-travel': '/russia-travel',
  sled: '/sled',
  'mafia-shadows': '/mafia-shadows',
  doubles: '/doubles',
  infected: '/infected',
  'evening-under-the-tree': '/evening-under-the-tree',
}

function Games() {
  const navigate = useNavigate()
  const handleBack = useBack('/')
  const { isPremium } = usePremium()
  const webShell = isWebShell()

  const [category, setCategory] = useState<WebCatalogCategoryId>(() =>
    webShell ? readStoredWebCatalogCategory() : 'all'
  )
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (!isWebShell()) return
    // First-row covers only — full catalog preload starved 3G and caused scroll jank.
    preloadImages(PRELOAD_GAMES_CATALOG_URLS.slice(0, 8))

    // Warm only high-traffic next hops; the rest load on navigation/hover.
    const cancelWarm = scheduleIdleImports(
      [
        () => import('./Comics'),
        () => import('./CardGameEntry'),
        () => import('./AliasLayout'),
        () => import('./MafiaLayout'),
        () => import('./SledLayout'),
      ],
      { startDelayMs: 700, gapMs: 320, timeoutMs: 2200 }
    )

    const cancelCardWarm = scheduleWhenIdle(() => {
      void import('./Play')
    }, 1400)

    return () => {
      cancelWarm()
      cancelCardWarm()
    }
  }, [])

  const handleCategoryChange = useCallback((id: WebCatalogCategoryId) => {
    setCategory(id)
    storeWebCatalogCategory(id)
  }, [])

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value)
  }, [])

  const handleResetFilters = useCallback(() => {
    setCategory('all')
    storeWebCatalogCategory('all')
    setSearchQuery('')
  }, [])

  const filterActive = webShell && isWebCatalogFilterActive(category, searchQuery)

  const visibleGames = useMemo(() => {
    if (!webShell || !filterActive) return GAMES
    return filterWebCatalogGames(GAMES, category, searchQuery)
  }, [webShell, filterActive, category, searchQuery])

  const visibleIds = useMemo(() => new Set(visibleGames.map((g) => g.id)), [visibleGames])

  const heroGame =
    visibleIds.has(HERO_GAME_ID) ? GAMES.find((g) => g.id === HERO_GAME_ID) : undefined
  const eveningHeroGame =
    visibleIds.has(EVENING_HERO_GAME_ID)
      ? GAMES.find((g) => g.id === EVENING_HERO_GAME_ID)
      : undefined
  const featuredHeroGame =
    visibleIds.has(FEATURED_HERO_GAME_ID)
      ? GAMES.find((g) => g.id === FEATURED_HERO_GAME_ID)
      : undefined
  const bottomHeroGame =
    visibleIds.has(BOTTOM_HERO_GAME_ID)
      ? GAMES.find((g) => g.id === BOTTOM_HERO_GAME_ID)
      : undefined
  const otherGames = visibleGames.filter((g) => !GRID_EXCLUDED_GAME_IDS.has(g.id))

  const showTopHeroes = Boolean(eveningHeroGame || heroGame)
  const showBottomHeroes = Boolean(featuredHeroGame || bottomHeroGame)
  const showEmpty = webShell && filterActive && visibleGames.length === 0

  const getGameRoute = (game: (typeof GAMES)[0]) => {
    if (game.id === 'card') return '/card'
    return READY_GAME_ROUTES[game.id] ?? `/game/${game.id}`
  }

  const renderGameCard = (game: (typeof GAMES)[0], i: number) => {
    const isReady = game.status === 'ready'
    const isLocked = isReady && isGameLocked(game.id, isPremium)
    const route = getGameRoute(game)
    const hasImage = 'image' in game && game.image
    const cardClass = `games-grid__card card ${isReady ? 'games-grid__card--ready tile--active' : 'games-grid__card--stub'}${hasImage ? ' games-grid__card--image' : ''} games-grid__card--glow-${i % 2 === 0 ? 'a' : 'b'}`
    const cardContent = (
      <>
        {hasImage ? (
          <div className="games-grid__card-image-wrap">
            <SmartImage
              src={game.image!}
              alt=""
              className="games-grid__card-img"
              priority={i < 6}
              aspectRatio=""
              objectFit="contain"
            />
            {game.catalogBadge === 'new' && !isLocked ? (
              <span className="games-card-badge games-card-badge--new">NEW</span>
            ) : null}
            {isLocked ? (
              <span className="games-card-badge games-card-badge--premium">PREMIUM</span>
            ) : null}
          </div>
        ) : (
          <span className="games-grid__emoji" aria-hidden>{game.emoji}</span>
        )}
        <div className="games-grid__card-body">
          <h2 className="games-grid__title">{game.title}</h2>
          <p className="games-grid__desc">{formatGameTags(game.description)}</p>
        </div>
      </>
    )

    if (isReady) {
      return (
        <Link
          key={game.id}
          to={route}
          className={cardClass}
          style={{ animationDelay: `${i * 0.05}s` }}
          onPointerEnter={() => {
            const warm = READY_GAME_ROUTES[game.id]
            if (game.id === 'card') void import('./CardGameEntry')
            else if (game.id === 'russia-travel') void import('./RussiaTravel')
            else if (warm?.startsWith('/play')) void import('./Play')
            else if (warm === '/alias') void import('./AliasLayout')
            else if (warm === '/activity') void import('./ActivityLayout')
            else if (warm === '/mafia') void import('./MafiaLayout')
            else if (warm === '/quiz') void import('./QuizLayout')
            else if (warm === '/truth-dare') void import('./TruthDareLayout')
            else if (warm === '/comics') void import('./Comics')
          }}
          onClick={() => {
            hapticSelection()
            if (game.id === 'card') requestFullscreenOnUserGesture()
          }}
        >
          {cardContent}
        </Link>
      )
    }

    return (
      <button
        key={game.id}
        type="button"
        className={cardClass}
        style={{ animationDelay: `${i * 0.05}s` }}
        onClick={() => {
          hapticSelection()
          navigate(`/game/${game.id}`)
        }}
      >
        {cardContent}
        <span className="badge badge--soon">SOON</span>
      </button>
    )
  }

  return (
    <div className="games-page">
      <div className="games-page__top">
        <HomeButton className="games-page__nav-btn" />
        <BackButton onClick={handleBack} className="games-page__nav-btn games-page__back" />
      </div>
      <GamesPageHeader tagline="что запускаем сегодня?" />
      {webShell ? (
        <div className="games-catalog-toolbar">
          <CatalogTabs active="games" />
          <WebCatalogFilters
            category={category}
            searchQuery={searchQuery}
            onCategoryChange={handleCategoryChange}
            onSearchChange={handleSearchChange}
            resultCount={visibleGames.length}
            filterActive={Boolean(filterActive)}
          />
        </div>
      ) : (
        <CatalogTabs active="games" />
      )}
      {showEmpty ? (
        <div className="web-catalog-empty" role="status">
          <p className="web-catalog-empty__title">Ничего не найдено</p>
          <p className="web-catalog-empty__text">
            Попробуйте другой запрос или сбросьте категорию — каталог снова покажет все игры.
          </p>
          <button
            type="button"
            className="web-catalog-empty__reset"
            onClick={() => {
              hapticSelection()
              handleResetFilters()
            }}
          >
            Сбросить фильтры
          </button>
        </div>
      ) : (
        <>
          {showTopHeroes ? (
            <div className="games-heroes games-heroes--top">
              {eveningHeroGame && (
                <HeroGameCard
                  game={eveningHeroGame}
                  isLocked={isGameLocked(eveningHeroGame.id, isPremium)}
                  to="/evening-under-the-tree"
                  badge="3 ИГРЫ"
                  badgeVariant="season"
                  imageFit="contain"
                  artwork={
                    webShell
                      ? {
                          ...RESPONSIVE_ARTWORK['evening-under-the-tree'],
                          mobileMaxWidth: 899,
                        }
                      : undefined
                  }
                  onNavigate={unlockEveningCollectionMusicFromGesture}
                />
              )}
              {heroGame && (
                <HeroGameCard
                  game={heroGame}
                  isLocked={isGameLocked(heroGame.id, isPremium)}
                  artwork={RESPONSIVE_ARTWORK.card}
                />
              )}
            </div>
          ) : null}
          {otherGames.length > 0 ? (
            <GamesGrid games={otherGames} renderCard={renderGameCard} />
          ) : null}
          {showBottomHeroes ? (
            <div className="games-heroes games-heroes--bottom">
              {featuredHeroGame && (
                <HeroGameCard
                  game={featuredHeroGame}
                  isLocked={isGameLocked(featuredHeroGame.id, isPremium)}
                  to="/who-is-who"
                  badge="NEW"
                  badgeVariant="new"
                  position="bottom"
                  artwork={RESPONSIVE_ARTWORK['who-is-who']}
                />
              )}
              {bottomHeroGame && (
                <HeroGameCard
                  game={bottomHeroGame}
                  isLocked={isGameLocked(bottomHeroGame.id, isPremium)}
                  to="/russia-travel"
                  badge="NEW"
                  badgeVariant="new"
                  position="bottom"
                  artwork={RESPONSIVE_ARTWORK['russia-travel']}
                />
              )}
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}

export default Games
