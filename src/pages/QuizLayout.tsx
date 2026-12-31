import { Route } from 'react-router-dom'
import QuizHome from './QuizHome'
import QuizQuestion from './QuizQuestion'
import QuizResult from './QuizResult'
import QuizMiniSummary from './QuizMiniSummary'
import QuizFinal from './QuizFinal'
import GameSessionOutlet from '../components/GameSessionOutlet'
import { QuizGameProvider, useQuizGame } from '../games/quiz/QuizGameContext'
import '../styles/GamePageShell.css'

function Session() {
  const { state } = useQuizGame()
  const step = state.phase === 'question' ? 'play' : state.phase === 'mini_summary' ? 'mini-summary' :
    state.phase === 'result' || state.phase === 'final' ? state.phase : null
  return (
    <GameSessionOutlet base="/quiz" step={step}>
      <Route index element={<QuizHome />} />
      <Route path="play" element={<QuizQuestion />} />
      <Route path="result" element={<QuizResult />} />
      <Route path="mini-summary" element={<QuizMiniSummary />} />
      <Route path="final" element={<QuizFinal />} />
    </GameSessionOutlet>
  )
}

export default function QuizLayout() {
  return (
    <QuizGameProvider>
      <Session />
    </QuizGameProvider>
  )
}
