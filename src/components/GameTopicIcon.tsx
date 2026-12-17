import { lazy, Suspense } from 'react'
import { isWebShell } from '../config/shell'

const WebIcon = lazy(() => import('../web-design/StageIcon').then(m => ({ default: m.StageIcon })))

export default function GameTopicIcon({ topic, fallback }: { topic: string; fallback: string }) {
  if (!isWebShell()) return <>{fallback}</>
  return <Suspense fallback={fallback}><WebIcon topic={topic}/></Suspense>
}
