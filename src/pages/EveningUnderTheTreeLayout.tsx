import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import HomeButton from '../components/HomeButton'
import BackButton from '../components/BackButton'
import { useBack } from '../hooks/useBack'
import '../styles/GamePageShell.css'
import '../games/evening-under-the-tree/EveningGameHost.css'

const CATALOG_CSS = '/evening-under-the-tree/catalog/catalog.css'
const ART = '/evening-under-the-tree/catalog/art'

/**
 * Hub for the seasonal pack «Вечер под ёлкой» — original catalog layout,
 * then open one of the three games. Does not remount GNH shell design.
 */
export default function EveningUnderTheTreeLayout() {
  const handleBack = useBack('/games')

  useEffect(() => {
    const existing = document.querySelector<HTMLLinkElement>(`link[data-gnh-evening="${CATALOG_CSS}"]`)
    if (existing) return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = CATALOG_CSS
    link.dataset.gnhEvening = CATALOG_CSS
    document.head.appendChild(link)
  }, [])

  return (
    <div className="evening-host game-page game-page--enter" data-evening-game="Вечер под ёлкой">
      <div className="game-page__top">
        <HomeButton className="game-page__nav-btn" />
        <BackButton onClick={handleBack} className="game-page__nav-btn game-page__back" />
      </div>
      <main>
        <header>
          <h1>
            Вечер <em>под ёлкой</em>
          </h1>
          <p>
            За окном снег, в комнате горит гирлянда. Устраивайтесь поближе и выбирайте, как провести
            вечер: раскрыть дело, перехитрить друзей или вспомнить год вместе.
          </p>
          <img className="window" src={`${ART}/window.webp`} alt="" width={718} height={307} />
        </header>
        <nav aria-label="Выбор игры">
          <Link className="card mystery" to="/new-year-mystery" aria-labelledby="detective">
            <div className="scene" aria-hidden />
            <div className="caption">
              <span>Детектив</span>
              <h2 id="detective">Кто украл Новый год?</h2>
              <p>Сопоставьте улики и найдите пропавший ключ.</p>
            </div>
          </Link>
          <Link className="card snow" to="/last-snowflake" aria-labelledby="snow">
            <div className="scene" aria-hidden />
            <div className="caption">
              <span>Блеф</span>
              <h2 id="snow">Последняя снежинка</h2>
              <p>Рискните запасом и перехитрите друзей.</p>
            </div>
          </Link>
          <Link className="card year" to="/year-review" aria-labelledby="review">
            <div className="scene" aria-hidden />
            <div className="caption">
              <span>Разговорная</span>
              <h2 id="review">Итоги года</h2>
              <p>Вытяните вопрос и вспомните год вместе.</p>
            </div>
          </Link>
        </nav>
      </main>
    </div>
  )
}
