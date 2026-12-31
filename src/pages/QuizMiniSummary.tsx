import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { quizStandings } from '../games/quiz/gameEngine'
import { useQuizGame } from '../games/quiz/QuizGameContext'
import { haptic } from '../utils/telegram'
import { hapticSelection } from '../utils/haptics'
import HomeButton from '../components/HomeButton'
import BackButton from '../components/BackButton'
import GameExitConfirmModal from '../components/GameExitConfirmModal'
import './QuizMiniSummary.css'

function QuizMiniSummary() {
  const navigate = useNavigate()
  const { state, dispatch } = useQuizGame()
  const [showExitConfirm, setShowExitConfirm] = useState(false)

  const board = quizStandings(state.players)
  const leaders = board.filter(p => p.rank === 1).map(p => p.entry.name)
  const leader = board[0]?.entry

  const handleContinue = () => {
    hapticSelection()
    dispatch({ type: 'CONTINUE_5' })
  }

  const handleBack = () => {
    setShowExitConfirm(true)
  }

  const handleExitConfirm = (confirmed: boolean) => {
    setShowExitConfirm(false)
    if (!confirmed) return
    haptic('light')
    dispatch({ type: 'RESET' })
    navigate('/quiz')
  }

  const handleHomeClick = () => {
    setShowExitConfirm(true)
    return true
  }

  return (
    <div className="game-page quiz-mini-summary">
      <div className="game-page__top">
        <HomeButton className="game-page__nav-btn" onBeforeNavigate={handleHomeClick} />
        <BackButton onClick={handleBack} className="game-page__nav-btn game-page__back" />
      </div>

      <div className="game-setup-scroll game-results-scroll">
        <h1 className="quiz-mini-summary__title">Мини-итог</h1>
        <p className="quiz-mini-summary__subtitle">После {state.questionsAnswered} вопросов</p>
        {leader && (
          <p className="quiz-mini-summary__leader-label">{leaders.length > 1 ? 'Лидируют' : 'Лидер'} — {leaders.join(', ')}</p>
        )}

        <div className="quiz-mini-summary__leaderboard game-page__panel game-page__panel--glow-a">
          {board.map(({ entry: p, rank }) => (
            <div key={p.id} className={`quiz-mini-summary__row ${rank === 1 ? 'quiz-mini-summary__row--leader' : ''}`}>
              <span className="quiz-mini-summary__rank">{rank}</span>
              <span className="quiz-mini-summary__name">{p.name}</span>
              <span className="quiz-mini-summary__correct">{p.correctCount} верно</span>
              <span className="quiz-mini-summary__wrong">{p.wrongCount} неверно</span>
              <span className="quiz-mini-summary__score">{p.score}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="quiz-mini-summary__actions">
        <button type="button" className="game-page__cta" onClick={handleContinue}>
          Продолжить игру
        </button>
        <button type="button" className="game-page__btn game-page__btn--secondary" onClick={handleBack}>
          Выйти из игры
        </button>
      </div>

      {showExitConfirm && (
        <GameExitConfirmModal
          hint="Если выйти, весь прогресс будет сброшен."
          onCancel={() => handleExitConfirm(false)}
          onConfirm={() => handleExitConfirm(true)}
        />
      )}
    </div>
  )
}

export default QuizMiniSummary
