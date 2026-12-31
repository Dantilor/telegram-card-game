import {
  createContext,
  useContext,
  useReducer,
  type ReactNode,
} from 'react'
import type { SabotageState } from './types'
import { sabotageReducer, initialState, type SabotageAction } from './reducer'

const SabotageContext = createContext<{
  state: SabotageState
  dispatch: React.Dispatch<SabotageAction>
} | null>(null)

export function SabotageGameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(sabotageReducer, initialState)
  return (
    <SabotageContext.Provider value={{ state, dispatch }}>
      {children}
    </SabotageContext.Provider>
  )
}

export function useSabotageGame() {
  const ctx = useContext(SabotageContext)
  if (!ctx) throw new Error('useSabotageGame must be used within SabotageGameProvider')
  return ctx
}
