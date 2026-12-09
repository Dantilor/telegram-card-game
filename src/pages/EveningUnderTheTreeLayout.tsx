import { Link } from 'react-router-dom'
import HomeButton from '../components/HomeButton'
import BackButton from '../components/BackButton'
import { useBack } from '../hooks/useBack'
import { hapticSelection } from '../utils/haptics'
import '../styles/GamePageShell.css'
import '../games/evening-under-the-tree/EveningGameHost.css'
import './EveningCollection.css'

const ART = '/evening-under-the-tree/catalog/art'
const HEADER = `${ART}/winter-header.webp`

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

  return (
    <div
      className="evening-collection evening-host game-page game-page--enter"
      data-evening-game="Вечер под ёлкой"
    >
      <div className="evening-collection__hero" aria-hidden>
        <img
          className="evening-collection__hero-img"
          src={HEADER}
          alt=""
          width={1586}
          height={992}
          decoding="async"
          fetchPriority="high"
        />
        <div className="evening-collection__hero-fade" />
      </div>

      <div className="game-page__top">
        <HomeButton className="game-page__nav-btn" />
        <BackButton onClick={handleBack} className="game-page__nav-btn game-page__back" />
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
            onClick={() => hapticSelection()}
          >
            <div
              className="evening-collection__art"
              style={{ ['--ec-art' as string]: `url('${game.art}')` }}
              aria-hidden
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
