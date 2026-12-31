import { points, standings } from '../games/standings'
import { useNavigate } from 'react-router-dom'
import { useActivityStateContext } from '../games/activity/ActivityStateContext'
import { saveActivityState, getInitialActivityState } from '../games/activity/state'
import { haptic } from '../utils/telegram'
import { hapticSelection } from '../utils/haptics'
import HomeButton from '../components/HomeButton'
import './ActivityResult.css'

function ActivityResult() {
  const navigate = useNavigate()
  const { state, dispatch } = useActivityStateContext()

  const teamsWithScores = state.activeTeamSlots
    .map((slotIdx) => ({
      name: state.teams[slotIdx]?.name.trim() || `Команда ${slotIdx + 1}`,
      score: state.teamScores[slotIdx] ?? 0,
      guessed: state.teamGuessed[slotIdx] ?? 0,
    }))

  const board = standings(teamsWithScores, (a, b) => b.score - a.score)
  const leaders = board.filter(t => t.rank === 1).map(t => t.entry.name)
  const winner = board[0]?.entry

  const handlePlayAgain = () => {
    hapticSelection()
    dispatch({ type: 'START_NEXT_ROUND' })
    navigate('/activity/play')
  }

  const handleBackToMenu = () => {
    haptic('light')
    const initialState = getInitialActivityState()
    saveActivityState(initialState)
    dispatch({ type: 'RESET_ALL' })
    navigate('/games')
  }

  const handleHomeClick = () => {
    const initialState = getInitialActivityState()
    saveActivityState(initialState)
    dispatch({ type: 'RESET_ALL' })
    return false
  }

  return (
    <div className="game-page activity-result game-page--enter">
      <div className="game-page__top game-page__top--solo">
        <HomeButton className="game-page__nav-btn" onBeforeNavigate={handleHomeClick} />
      </div>

      <div className="game-setup-scroll game-results-scroll">
        <header className="activity-result__header">
          <h1 className="activity-result__title">Итоги раунда {state.roundNumber}</h1>
          {winner && (
            <div className="activity-result__winner">
              <span className="activity-result__winner-label">{leaders.length > 1 ? 'Ничья' : 'Победитель'}</span>
              <span className="activity-result__winner-name">{leaders.join(', ')}</span>
              <span className="activity-result__winner-score">{points(winner.score)}</span>
            </div>
          )}
        </header>

        <section className="activity-result__scores">
          <h2 className="activity-result__scores-title">Результаты</h2>
          <div className="activity-result__scores-list">
            {board.map(({ entry: team, rank }, index) => (
              <div
                key={index}
                className={`activity-result__score-row game-page__panel game-page__panel--glow-a ${rank === 1 ? 'activity-result__score-row--winner' : ''}`}
              >
                <div className="activity-result__score-position">{rank}</div>
                <div className="activity-result__score-info">
                  <span className="activity-result__score-name">{team.name}</span>
                  <span className="activity-result__score-guessed">Угадано: {team.guessed}</span>
                </div>
                <div className="activity-result__score-value">{team.score}</div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="activity-result__actions">
        <button
          type="button"
          className="game-page__cta"
          onClick={handlePlayAgain}
        >
          Следующий раунд
        </button>
        <button
          type="button"
          className="game-page__btn game-page__btn--secondary"
          onClick={handleBackToMenu}
        >
          Назад в меню
        </button>
      </div>
    </div>
  )
}

export default ActivityResult
