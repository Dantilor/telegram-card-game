import { Link } from 'react-router-dom'
import { useCustomDecks } from '../hooks/useCustomDecks'
import { useBack } from '../hooks/useBack'
import { haptic } from '../utils/telegram'
import HomeButton from '../components/HomeButton'
import BackButton from '../components/BackButton'
import '../styles/GamePageShell.css'
import './MyDecks.css'

export default function MyDecks() {
  const { decks } = useCustomDecks()
  const back = useBack('/decks')

  return (
    <div className="game-page my-decks-page game-page--enter">
      <div className="game-page__top">
        <HomeButton className="game-page__nav-btn" />
        <BackButton onClick={back} className="game-page__nav-btn game-page__back" />
      </div>
      <h1 className="my-decks-page__title">Мои колоды</h1>
      <p className="my-decks-page__note">Колоды хранятся на этом устройстве. Для игры нужен Premium.</p>
      <Link to="/decks/custom/new" className="game-page__cta my-decks-page__create" onClick={() => haptic('light')}>
        Создать колоду
      </Link>
      <ul className="my-decks-list">
        {decks.map(deck => (
          <li key={deck.id} className="my-decks-item game-page__panel game-page__panel--glow-a">
            <Link to={`/play/${deck.id}`} className="my-decks-item__link">
              <strong>{deck.title}</strong>
              <span>Вопросов · {deck.questions.length}</span>
            </Link>
            <Link
              to={`/decks/custom/${deck.id}/edit`}
              className="game-page__btn game-page__btn--secondary"
              onClick={() => haptic('light')}
            >
              Редактировать
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
