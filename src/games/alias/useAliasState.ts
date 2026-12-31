import { useState, useCallback } from 'react'
import { useGameAutosave } from '../../hooks/useGameAutosave'
import type { AliasState } from './state'
import { loadAliasState, saveAliasState } from './state'
import { aliasReducer, type AliasAction } from './reducer'

export function useAliasState() {
  const [state, setState] = useState<AliasState>(loadAliasState)
  useGameAutosave(state, saveAliasState)
  const dispatch = useCallback((action: AliasAction) => {
    setState(prev => aliasReducer(prev, action))
  }, [])

  return [state, setState, dispatch] as const
}
