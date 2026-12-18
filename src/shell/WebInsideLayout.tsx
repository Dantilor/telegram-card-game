import { lazy, Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { isWebShell } from '../config/shell'
import GnhInsideFrame from '../pages/gnh-inside/GnhInsideFrame'

if (import.meta.env.MODE === 'web') void import('./webPartyScenes.css')

const Interior = lazy(() => import('../web-design/Interior'))
const WebRoomCreateGate = import.meta.env.MODE === 'web' ? lazy(() => import('./WebRoomCreateGate')) : null
const roomGames = new Set(['/bunker', '/v-teme', '/new-year-mystery', '/last-snowflake'])
const designRoutes = new Set([
  'legal', 'premium', 'wheel', 'games', 'game', 'comics', 'decks', 'favorites', 'mode', 'card', 'play', 'profile', 'login',
  'recover', 'email', 'link-web', 'alias', 'activity', 'quiz', 'mafia', 'sabotage', 'truth-dare',
  'who-is-who', 'phrase-translator', 'freebie-trash', 'russia-travel',
])

/** WEB interiors get the GNH chrome; Mini App stays as-is. */
export default function WebInsideLayout() {
  const { pathname } = useLocation()
  if (!isWebShell()) return <Outlet />
  if (designRoutes.has(pathname.split('/')[1])) return <Suspense fallback={null}><Interior/></Suspense>
  return (
    <GnhInsideFrame>
      {WebRoomCreateGate && roomGames.has(pathname.replace(/\/$/, ''))
        ? <WebRoomCreateGate key={pathname}><Outlet /></WebRoomCreateGate>
        : <Outlet />}
    </GnhInsideFrame>
  )
}
