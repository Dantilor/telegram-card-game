import { Route } from 'react-router-dom'
import ActivityHome from './ActivityHome'
import ActivityPlay from './ActivityPlay'
import ActivityResult from './ActivityResult'
import GameSessionOutlet from '../components/GameSessionOutlet'
import { ActivityProvider, useActivityStateContext } from '../games/activity/ActivityStateContext'
import '../styles/GamePageShell.css'

function Session() {
  const { state } = useActivityStateContext()
  const step = state.phase === 'setup' ? null : state.phase === 'game_over' ? 'result' : 'play'
  return (
    <GameSessionOutlet base="/activity" step={step}>
      <Route index element={<ActivityHome />} />
      <Route path="play" element={<ActivityPlay />} />
      <Route path="result" element={<ActivityResult />} />
    </GameSessionOutlet>
  )
}

export default function ActivityLayout() {
  return (
    <ActivityProvider>
      <Session />
    </ActivityProvider>
  )
}
