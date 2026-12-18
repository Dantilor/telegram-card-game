import { useEffect, useState } from 'react'
import { Wifi, X } from 'lucide-react'
import { listenForSlowWebLoad, watchWebLoad } from './slowWebLoad'
import { useWebSession } from '../shell/WebSessionContext'
import { usePremium } from '../contexts/PremiumContext'
import styles from './connectionNotice.css?inline'

export default function WebConnectionNotice() {
  const [visible, setVisible] = useState(false)
  const { ready } = useWebSession()
  const { loading } = usePremium()
  useEffect(() => listenForSlowWebLoad(() => setVisible(true)), [])
  useEffect(() => {
    if (!ready || loading) return watchWebLoad()
  }, [ready, loading])
  useEffect(() => {
    if (!visible) return
    const hide = () => setVisible(false)
    const timer = window.setTimeout(hide, 12000)
    window.addEventListener('offline', hide)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('offline', hide)
    }
  }, [visible])
  if (!visible) return null
  return (
    <aside className="gnh-connection-hint" aria-label="Подсказка о соединении">
      <style>{styles}</style>
      <span className="gnh-connection-hint__icon" aria-hidden="true"><Wifi size={19} /></span>
      <div role="status"><strong>Загрузка идёт медленно</strong><span>Если включён VPN, попробуйте его отключить.</span></div>
      <button type="button" aria-label="Закрыть подсказку о соединении" onClick={() => setVisible(false)}><X size={16} aria-hidden="true" /></button>
    </aside>
  )
}
