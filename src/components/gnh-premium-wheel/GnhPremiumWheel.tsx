import { createPortal } from 'react-dom'
import PremiumPoster from '../../web-design/PremiumPoster'
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import {
  mountGnhExperience,
  type CatalogGame,
  type PremiumPlan,
  type ReturnContext,
  type ExperienceHandle,
} from './gnh-experience.js'
import './gnh-experience.css'

type Props = {
  catalog: CatalogGame[]
  plans: PremiumPlan[]
  isPremium: boolean
  assetBase?: string
  /** Vite-emitted URLs for kit assets (brand.webp, ambient.webp, …). */
  resolveAsset?: (file: string) => string | undefined
  featuredGameIds?: string[]
  initialView?: 'premium' | 'wheel' | 'plans'
  fromFavorites?: boolean
  showHeader?: boolean
  showFooter?: boolean
  onCheckout: (plan: PremiumPlan, context: ReturnContext) => void | Promise<void>
  onStartGame: (gameId: string) => void | Promise<void>
  onNeedPremium?: (gameId: string) => void
  onViewChange?: (view: 'premium' | 'wheel') => void
  onGoHome?: () => void
}

export const GnhPremiumWheel = forwardRef<Pick<ExperienceHandle, 'showPremium' | 'showWheel'>, Props>(
  function GnhPremiumWheel(props, ref) {
    const [poster, setPoster] = useState<HTMLElement | null>(null)
    const element = useRef<HTMLDivElement>(null)
    const widget = useRef<ExperienceHandle | null>(null)
    const latest = useRef(props)
    latest.current = props

    useImperativeHandle(
      ref,
      () => ({
        showPremium: () => widget.current?.showPremium(),
        showWheel: () => widget.current?.showWheel(),
      }),
      []
    )

    useEffect(() => {
      if (!element.current) return
      const instance = mountGnhExperience(element.current, {
        onPosterMount: setPoster,
        catalog: props.catalog,
        plans: props.plans,
        assetBase: props.assetBase,
        resolveAsset: (file) => latest.current.resolveAsset?.(file),
        featuredGameIds: props.featuredGameIds,
        initialView: props.initialView,
        fromFavorites: props.fromFavorites,
        demoMode: false,
        showHeader: props.showHeader !== false,
        showFooter: props.showFooter !== false,
        isPremium: () => latest.current.isPremium,
        onCheckout: (plan, context) => latest.current.onCheckout(plan, context),
        onStartGame: (gameId) => latest.current.onStartGame(gameId),
        onNeedPremium: (gameId) => latest.current.onNeedPremium?.(gameId),
        onViewChange: (view) => latest.current.onViewChange?.(view),
        onGoHome: () => latest.current.onGoHome?.(),
      })
      widget.current = instance
      return () => {
        instance.destroy()
        widget.current = null
      }
    }, [
      props.catalog,
      props.plans,
      props.assetBase,
      props.featuredGameIds,
      props.initialView,
      props.fromFavorites,
      props.showHeader,
      props.showFooter,
    ])

    useEffect(() => {
      widget.current?.refreshAccess()
    }, [props.isPremium])

    return <><div ref={element} />{poster && createPortal(<PremiumPoster/>, poster)}</>
  }
)