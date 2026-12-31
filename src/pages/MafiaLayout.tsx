import { Navigate, Route, Routes } from 'react-router-dom'
import MafiaSetup from './MafiaSetup'
import MafiaRoles from './MafiaRoles'
import MafiaNight from './MafiaNight'
import MafiaDay from './MafiaDay'
import MafiaVoting from './MafiaVoting'
import MafiaResult from './MafiaResult'
import { useEffect } from 'react'
import { MafiaGameProvider } from '../games/mafia/MafiaGameContext'
import { preloadImages } from '../utils/preloadImages'
import { PRELOAD_MAFIA_URLS } from '../assets/images'
import './MafiaPage.css'

export default function MafiaLayout() {
  useEffect(() => {
    preloadImages(PRELOAD_MAFIA_URLS)
  }, [])

  return (
    <MafiaGameProvider>
      <Routes>
        <Route index element={<MafiaSetup />} />
        <Route path="roles" element={<MafiaRoles />} />
        <Route path="night" element={<MafiaNight />} />
        <Route path="day" element={<MafiaDay />} />
        <Route path="voting" element={<MafiaVoting />} />
        <Route path="result" element={<MafiaResult />} />
        <Route path="*" element={<Navigate to="/mafia" replace />} />
      </Routes>
    </MafiaGameProvider>
  )
}
