import { isWebShell } from '../config/shell'
import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { MafiaGameProvider } from '../games/mafia/MafiaGameContext'
import { preloadImages } from '../utils/preloadImages'
import { PRELOAD_MAFIA_URLS } from '../assets/images'
import './MafiaPage.css'
if (import.meta.env.MODE === 'web') void import('../web-design/mafiaNightMobile.css')

export default function MafiaLayout() {
  useEffect(() => {
    if (isWebShell()) {
      void import('../web-design/mafiaArt').then(({ mafiaPreload }) => preloadImages(mafiaPreload))
    } else preloadImages(PRELOAD_MAFIA_URLS)
  }, [])

  return (
    <MafiaGameProvider>
      <Outlet />
    </MafiaGameProvider>
  )
}
