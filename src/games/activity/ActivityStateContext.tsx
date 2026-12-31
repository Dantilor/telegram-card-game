import { createContext, useContext, useReducer, type ReactNode } from 'react'
import { useGameAutosave } from '../../hooks/useGameAutosave'
import type { ActivityState } from './types'
import { activityReducer, type ActivityAction } from './reducer'
import { loadActivityState, saveActivityState } from './state'

type ActivityContextValue = {
  state: ActivityState
  dispatch: (action: ActivityAction) => void
}

const ActivityStateContext = createContext<ActivityContextValue | null>(null)

export function ActivityProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(activityReducer, null, loadActivityState)
  useGameAutosave(state, saveActivityState)

  return (
    <ActivityStateContext.Provider value={{ state, dispatch }}>
      {children}
    </ActivityStateContext.Provider>
  )
}

export function useActivityStateContext(): ActivityContextValue {
  const ctx = useContext(ActivityStateContext)
  if (!ctx) {
    throw new Error('useActivityStateContext must be used within ActivityProvider')
  }
  return ctx
}
