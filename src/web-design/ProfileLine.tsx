import type { ReactNode } from 'react'
import { ChevronRight, type LucideIcon } from 'lucide-react'

export function ProfileLine({ icon: Icon, children, detail, onClick, disabled, danger }: {
  icon: LucideIcon; children: ReactNode; detail?: string; onClick: () => void; disabled?: boolean; danger?: boolean
}) {
  return <button type="button" className={'line' + (danger ? ' danger' : '')} onClick={onClick} disabled={disabled}>
    <Icon aria-hidden/><span>{detail ? <><strong>{children}</strong><small>{detail}</small></> : children}</span>
    <ChevronRight aria-hidden/>
  </button>
}
