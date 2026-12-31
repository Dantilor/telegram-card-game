import { Route } from 'react-router-dom'
import TruthDareSetup from './TruthDareSetup'
import TruthDareTurn from './TruthDareTurn'
import TruthDareCard from './TruthDareCard'
import TruthDareVote from './TruthDareVote'
import TruthDareResult from './TruthDareResult'
import GameSessionOutlet from '../components/GameSessionOutlet'
import { TruthDareProvider, useTruthDare } from '../games/truth-dare/TruthDareContext'
import '../styles/GamePageShell.css'

function Session() {
  const { state } = useTruthDare()
  const step = state.phase === 'setup' ? null : state.phase === 'choice' ? 'turn' : state.phase
  return (
    <GameSessionOutlet base="/truth-dare" step={step}>
      <Route index element={<TruthDareSetup />} />
      <Route path="turn" element={<TruthDareTurn />} />
      <Route path="card" element={<TruthDareCard />} />
      <Route path="vote" element={<TruthDareVote />} />
      <Route path="result" element={<TruthDareResult />} />
    </GameSessionOutlet>
  )
}

export default function TruthDareLayout() {
  return (
    <TruthDareProvider>
      <Session />
    </TruthDareProvider>
  )
}
