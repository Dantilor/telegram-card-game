import { type ReactNode } from 'react'
import { WebSessionProvider } from './WebSessionContext'
import WebConnectionNotice from '../web-design/WebConnectionNotice'
import './WebAuthGate.css'

/**
 * WEB bootstrap: anonymous account cookie, no mandatory login.
 * Session resolves in the background; children paint immediately.
 */
export function WebAuthGate({ children }: { children: ReactNode }) {
  if (import.meta.env.MODE === 'web') return <WebSessionProvider><WebConnectionNotice />{children}</WebSessionProvider>
  return <WebSessionProvider>{children}</WebSessionProvider>
}
