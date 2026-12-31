import { Route } from 'react-router-dom'
import AliasHome from './AliasHome'
import AliasPlay from './AliasPlay'
import AliasResult from './AliasResult'
import GameSessionOutlet from '../components/GameSessionOutlet'
import { AliasProvider, useAliasStateContext } from '../games/alias/AliasStateContext'
import './AliasPage.css'
import '../styles/GamePageShell.css'

function Session() {
  const { state } = useAliasStateContext()
  const step = state.phase === 'setup' ? null : 'play'
  return (
    <GameSessionOutlet base="/alias" step={step}>
      <Route index element={<AliasHome />} />
      <Route path="play" element={<AliasPlay />} />
      <Route path="result" element={<AliasResult />} />
    </GameSessionOutlet>
  )
}

export default function AliasLayout() {
  return (
    <AliasProvider>
      <Session />
    </AliasProvider>
  )
}
