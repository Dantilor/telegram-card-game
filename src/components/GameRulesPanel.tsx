import type { ReactNode } from 'react'
import { isWebShell } from '../config/shell'

export default function GameRulesPanel({ className, title, titleClass, children }: {
  className: string; title: string; titleClass: string; children: ReactNode
}) {
  if (isWebShell()) return <details className={'ws-how ' + className}><summary>{title}</summary>{children}</details>
  return <div className={className}><h3 className={titleClass}>{title}</h3>{children}</div>
}
