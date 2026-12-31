import { useEffect, type ReactNode } from 'react'
import { Routes, useLocation, useNavigate } from 'react-router-dom'

type Props = { base: string; step: string | null; children: ReactNode }

/** Keep setup reachable for resume/back. During play the game owns the current step. */
export default function GameSessionOutlet({ base, step, children }: Props) {
  const location = useLocation()
  const navigate = useNavigate()
  const path = location.pathname.replace(/\/+$/, '')
  const target = path === base || !step ? base : `${base}/${step}`

  useEffect(() => {
    if (path !== target) navigate(target, { replace: true })
  }, [path, target, navigate])

  // Show the next step immediately, including while the hash change is pending.
  return <Routes location={{ ...location, pathname: target }}>{children}</Routes>
}
