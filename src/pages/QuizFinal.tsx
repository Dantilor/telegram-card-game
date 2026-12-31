import { useNavigate } from 'react-router-dom'
import { points } from '../games/standings'
import { quizStandings } from '../games/quiz/gameEngine'
import { useQuizGame } from '../games/quiz/QuizGameContext'
import { haptic } from '../utils/telegram'
import { hapticSelection } from '../utils/haptics'
import HomeButton from '../components/HomeButton'
import './QuizFinal.css'

function QuizFinal() {
  const navigate = useNavigate()
  const { state, dispatch } = useQuizGame()

  const board = quizStandings(state.players)
  const leaders = board.filter(p => p.rank === 1).map(p => p.entry.name)
  const winner = board[0]?.entry

  const handlePlayAgain = () => {
    hapticSelection()
    dispatch({ type: 'RESET' })
    navigate('/quiz')
  }

  const handleBackToMenu = () => {
    haptic('light')
    dispatch({ type: 'RESET' })
    navigate('/games')
  }

  const handleHomeClick = () => {
    dispatch({ type: 'RESET' })
    return false
  }

  return (
    <div className="game-page quiz-final game-page--enter">
      <div className="game-page__top game-page__top--solo">
        <HomeButton className="game-page__nav-btn" onBeforeNavigate={handleHomeClick} />
      </div>

      <div className="game-setup-scroll game-results-scroll">
        <header className="quiz-final__header">
          <h1 className="quiz-final__title">Игра окончена!</h1>
          {winner && (
            <div className="quiz-final__winner">
              <span className="quiz-final__winner-label">{leaders.length > 1 ? 'Ничья' : 'Победитель'}</span>
              <span className="quiz-final__winner-name">{leaders.join(', ')}</span>
              <span className="quiz-final__winner-score">{winner.correctCount} верно · {points(winner.score)}</span>
            </div>
          )}
        </header>

        <section className="quiz-final__scores">
          <h2 className="quiz-final__scores-title">Результаты</h2>
          <div className="quiz-final__scores-list">
            {board.map(({ entry: p, rank }) => (
              <div
                key={p.id}
                className={`quiz-final__row game-page__panel game-page__panel--glow-a ${rank === 1 ? 'quiz-final__row--winner' : ''}`}
              >
                <span className="quiz-final__rank">{rank}</span>
                <span className="quiz-final__name">{p.name}</span>
                <span className="quiz-final__correct">{p.correctCount} верно</span>
                <span className="quiz-final__wrong">{p.wrongCount} неверно</span>
                <span className="quiz-final__score">{p.score}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="quiz-final__actions">
        <button type="button" className="game-page__cta" onClick={handlePlayAgain}>
          Играть ещё
        </button>
        <button type="button" className="game-page__btn game-page__btn--secondary" onClick={handleBackToMenu}>
          Назад в меню
        </button>
      </div>
    </div>
  )
}

export default QuizFinal
