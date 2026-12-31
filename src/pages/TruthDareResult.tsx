import { useNavigate } from 'react-router-dom'
import { useTruthDare } from '../games/truth-dare/TruthDareContext'
import { useBack } from '../hooks/useBack'
import { hapticSelection } from '../utils/haptics'
import HomeButton from '../components/HomeButton'
import BackButton from '../components/BackButton'
import './TruthDareResult.css'

function TruthDareResult() {
  const navigate = useNavigate()
  const { state, dispatch } = useTruthDare()

  const leaders = (score: (p: typeof state.players[number]) => number) => {
    const best = Math.max(0, ...state.players.map(score))
    return best ? state.players.filter(p => score(p) === best).map(p => p.name).join(', ') : ''
  }
  const mostHonest = leaders(p => p.truthCounted)
  const mostDaring = leaders(p => p.dareCounted)
  const mostCunning = leaders(p => p.shame + p.notCounted)

  const handleContinue = () => {
    hapticSelection()
    dispatch({ type: 'CONTINUE_10' })
  }

  const handleNewGame = () => {
    hapticSelection()
    dispatch({ type: 'RESET' })
    navigate('/truth-dare')
  }

  const handleBack = useBack('/games')
  const onBack = () => {
    dispatch({ type: 'RESET' })
    handleBack()
  }

  return (
    <div className="game-page truth-dare-result">
      <div className="game-page__top">
        <HomeButton className="game-page__nav-btn" />
        <BackButton onClick={onBack} className="game-page__nav-btn game-page__back" />
      </div>

      <div className="game-setup-scroll game-results-scroll">
        <h1 className="game-page__screen-title">Игра окончена</h1>

        <div className="truth-dare-result__titles game-page__panel game-page__panel--glow-a">
          <h2 className="game-page__section-title">Титулы</h2>
          {mostHonest && (
            <p className="truth-dare-result__award">
              <span className="truth-dare-result__award-emoji" aria-hidden>💬</span>
              <span className="truth-dare-result__award-label">Самый честный</span>
              <span className="truth-dare-result__award-name">{mostHonest}</span>
            </p>
          )}
          {mostCunning && (
            <p className="truth-dare-result__award">
              <span className="truth-dare-result__award-emoji" aria-hidden>🦊</span>
              <span className="truth-dare-result__award-label">Самый хитрый</span>
              <span className="truth-dare-result__award-name">{mostCunning}</span>
            </p>
          )}
          {mostDaring && (
            <p className="truth-dare-result__award">
              <span className="truth-dare-result__award-emoji" aria-hidden>🔥</span>
              <span className="truth-dare-result__award-label">Самый смелый</span>
              <span className="truth-dare-result__award-name">{mostDaring}</span>
            </p>
          )}
        </div>

        <div className="truth-dare-result__table game-page__panel game-page__panel--glow-b">
          <h2 className="game-page__section-title">Итоги</h2>
          {state.players.map((p) => (
            <div key={p.id} className="truth-dare-result__row">
              <span className="truth-dare-result__name">{p.name}</span>
              <span className="truth-dare-result__stat">
                Засчитано: {p.truthCounted + p.dareCounted}
              </span>
              <span className="truth-dare-result__stat">Не зачли: {p.notCounted}</span>
              <span className="truth-dare-result__stat">Отказы: {p.shame}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="game-page__actions">
        <button
          type="button"
          className="game-page__cta"
          onClick={handleContinue}
        >
          Ещё 10 ходов
        </button>
        <button
          type="button"
          className="game-page__btn game-page__btn--secondary"
          onClick={handleNewGame}
        >
          Новая игра
        </button>
      </div>
    </div>
  )
}

export default TruthDareResult
