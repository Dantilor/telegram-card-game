import {
  createContext,
  useContext,
  useReducer,
  type ReactNode,
} from 'react'
import type { TDState } from './types'
import { tdReducer, initialState, type TDAction } from './reducer'

const TDContext = createContext<{
  state: TDState
  dispatch: React.Dispatch<TDAction>
} | null>(null)

export function TruthDareProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(tdReducer, initialState)
  return <TDContext.Provider value={{ state, dispatch }}>{children}</TDContext.Provider>
}

export function useTruthDare() {
  const ctx = useContext(TDContext)
  if (!ctx) throw new Error('useTruthDare must be used within TruthDareProvider')
  return ctx
}
