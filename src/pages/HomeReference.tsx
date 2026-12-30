import { lazy, Suspense, useState, useEffect } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { usePremium } from '../contexts/PremiumContext'
import { apiGet } from '../lib/api'
import { isModeLocked } from '../utils/access'
import { type ModeId } from '../data/modes'
import { getGameById } from '../data/games'
import { hapticSelection, hapticImpact } from '../utils/haptics'
import { requestFullscreenOnUserGesture } from '../lib/telegramTheme'
import { markWebWelcomePending } from '../components/web/WebWelcomeSheet'
import HomeCommunitySection from '../components/web/HomeCommunitySection'
import WebSiteFooter from '../components/web/WebSiteFooter'
import DesignFrame from '../web-design/DesignFrame'
import { Modes, ComicInvite } from '../web-design/Front'
import { Start } from '../web-design/Start'
import { InkHeading } from '../web-design/InkHeading'
import { Offer } from '../web-design/Offer'
import { useGamePreview } from '../web-design/useGamePreview'
import { ArtCard, DrawDialog } from '../web-design/DesignCatalog'
import { artKeys } from '../web-design/data'

const AdultConfirmModal = lazy(() => import('../components/AdultConfirmModal'))

function usePlayerCount() {
  const [usersCount, setUsersCount] = useState<number | null>(null)
  useEffect(() => {
    let cancelled = false
    apiGet<{ usersCount: number }>('/api/public-stats')
      .then((data) => {
        if (!cancelled && Number.isSafeInteger(data.usersCount) && data.usersCount >= 0) {
          setUsersCount(data.usersCount)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])
  return usersCount
}

function PlayerCount({ usersCount, className }: { usersCount: number; className: string }) {
  const formatted = new Intl.NumberFormat('ru-RU').format(usersCount)
  const form = new Intl.PluralRules('ru').select(usersCount)
  const caption = form === 'one' ? 'игрок выбирает GNH' : form === 'few' ? 'игрока выбирают GNH' : 'игроков выбирают GNH'
  return (
    <p className={className} aria-label={`${formatted} ${caption}`}>
      <strong>{formatted}</strong>
      <span>{caption}</span>
    </p>
  )
}

type Props = {
  plansPriceLabel: string
  plansLoading: boolean
  showPremium: boolean
  onPremium: () => void
  onPremiumGate: () => void
  onWheel: () => void
  onPick: (to: string) => void
}

export default function HomeReference(props: Props) {
  const navigate = useNavigate()
  const { isPremium } = usePremium()
  const [adultOpen, setAdultOpen] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const usersCount = usePlayerCount()
  const openMode = (id: ModeId) => {
    hapticSelection()
    if (isModeLocked(id, isPremium)) props.onPremiumGate()
    else if (id === 'adult') setAdultOpen(true)
    else navigate('/mode/' + id)
  }
  const { inspect, preview } = useGamePreview(game => props.onPick('/' + game.id))
  const pick = (index: number) => {
    setDrawing(false)
    const game = getGameById(artKeys[index])
    if (game) inspect(game)
  }
  return <DesignFrame>
    <Start catalog={() => {
      hapticImpact('light')
      requestFullscreenOnUserGesture()
      markWebWelcomePending()
      navigate('/games')
    }} draw={() => setDrawing(true)} wheel={props.onWheel} motion select={pick}
      modes={<Modes comics={() => navigate('/comics')} premium={isPremium} select={openMode}/>}/>
    <div className="wrap extras">
      {props.showPremium && <Offer label={props.plansLoading ? 'Проверяем…' : props.plansPriceLabel} open={props.onPremium}/>}
      <section className="shelf"><div className="heading"><InkHeading kind="fresh"/><Link className="link" to="/games">Весь каталог<ChevronRight aria-hidden/></Link></div>
        <div className="games rail">{['ne-po-pravilam','who-is-who','russia-travel','infected','sled'].map(key =>
          <ArtCard key={key} game={getGameById(key)!} premium={isPremium} open={() => inspect(getGameById(key)!)}/>
        )}</div>
      </section>
      <ComicInvite comics={() => navigate('/comics')}/>
      {usersCount !== null && <PlayerCount usersCount={usersCount} className="webPlayers"/>}
      <HomeCommunitySection/>
    </div>
    <WebSiteFooter/>
    {preview}
    {drawing && <DrawDialog pool={artKeys.map((_, i) => i)} close={() => setDrawing(false)} select={pick}/>}
    {adultOpen && <Suspense fallback={null}><AdultConfirmModal isOpen onConfirm={() => {
      setAdultOpen(false)
      navigate('/mode/adult')
    }} onCancel={() => setAdultOpen(false)}/></Suspense>}
  </DesignFrame>
}
