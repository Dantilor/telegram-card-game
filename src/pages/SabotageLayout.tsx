import { Route } from 'react-router-dom'
import SabotageSetup from './SabotageSetup'
import SabotageRole from './SabotageRole'
import SabotageTask from './SabotageTask'
import SabotageVote from './SabotageVote'
import SabotageResult from './SabotageResult'
import GameSessionOutlet from '../components/GameSessionOutlet'
import { SabotageGameProvider, useSabotageGame } from '../games/sabotage/SabotageGameContext'
import '../styles/GamePageShell.css'
import './SabotageFlow.css'

function Session() {
  const { state } = useSabotageGame()
  const step = state.phase === 'setup' ? null : state.phase
  return (
    <GameSessionOutlet base="/sabotage" step={step}>
      <Route index element={<SabotageSetup />} />
      <Route path="role" element={<SabotageRole />} />
      <Route path="task" element={<SabotageTask />} />
      <Route path="vote" element={<SabotageVote />} />
      <Route path="result" element={<SabotageResult />} />
    </GameSessionOutlet>
  )
}

export default function SabotageLayout() {
  return (
    <SabotageGameProvider>
      <Session />
    </SabotageGameProvider>
  )
}
