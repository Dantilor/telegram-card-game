import { useTruthDare } from '../games/truth-dare/TruthDareContext'
import { useBack } from '../hooks/useBack'
import { hapticSelection } from '../utils/haptics'
import HomeButton from '../components/HomeButton'
import BackButton from '../components/BackButton'
import './TruthDareTurn.css'

function TruthDareTurn() {
  const { state, dispatch } = useTruthDare()

  const player = state.players[state.currentPlayerIndex]
  const shameActive = player && player.refusalsSinceChallenge >= 3

  const handleChoice = (choice: 'truth' | 'dare') => {
    hapticSelection()
    dispatch({ type: 'CHOICE', choice })
  }

  const handleBack = useBack('/truth-dare')

  if (!player) {
    return null
  }

  return (
    <div className="game-page truth-dare-turn">
      <div className="game-page__top">
        <HomeButton className="game-page__nav-btn" />
        <BackButton onClick={handleBack} className="game-page__nav-btn game-page__back" />
      </div>

      <span className="game-page__progress">
        Ход {state.stepCount + 1} / {state.totalStepsTarget}
      </span>

      <div className="truth-dare-turn__player game-page__panel game-page__panel--glow-a">
        <h2 className="truth-dare-turn__name">{player.name}</h2>
        <div className="truth-dare-turn__stats">
          <span>Засчитано: {player.truthCounted + player.dareCounted}</span>
          <span>Не засчитано: {player.notCounted}</span>
        </div>
      </div>

      {shameActive && (
        <p className="truth-dare-turn__shame-text">Бонусный вызов после трёх отказов. Выполните без голосования или пропустите.</p>
      )}
      <div className="truth-dare-turn__choices">
        <button
          type="button"
          className="game-page__cta truth-dare-turn__choice--truth"
          onClick={() => handleChoice('truth')}
        >
          Правда
        </button>
        <button
          type="button"
          className="game-page__cta truth-dare-turn__choice--dare"
          onClick={() => handleChoice('dare')}
        >
          Действие
        </button>
      </div>
    </div>
  )
}

export default TruthDareTurn
