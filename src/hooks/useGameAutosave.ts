import { useEffect, useRef } from 'react'

/** Coalesce rapid guesses and edits, but flush the latest turn before the WebView hides. */
export function useGameAutosave<T>(state: T, save: (snapshot: T) => void) {
  const saved = useRef(state)
  useEffect(() => {
    if (state === saved.current) return
    const flush = () => {
      if (saved.current === state) return
      save(state)
      saved.current = state
    }
    const onVisibilityChange = () => {
      if (document.hidden) flush()
    }
    const timer = setTimeout(flush, 300)
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [state, save])
}
