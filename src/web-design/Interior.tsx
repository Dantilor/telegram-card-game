import { Outlet, useLocation } from 'react-router-dom'
import DesignFrame from './DesignFrame'
import { WebGameStage } from './WebGameStage'

export default function Interior() {
  const { pathname } = useLocation()
  return <DesignFrame>{['/games', '/premium', '/wheel', '/profile', '/comics'].includes(pathname) ? <Outlet/> :
    <div className="webInterior"><WebGameStage><Outlet/></WebGameStage></div>}
  </DesignFrame>
}
