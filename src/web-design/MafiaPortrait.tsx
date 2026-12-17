import { portrait } from './mafiaArt'
import type { Role } from '../games/mafia/types'

export default function MafiaPortrait({ role, variant }: { role: Role; variant?: number }) {
  return <img src={portrait(role, variant)} alt="" className="mafia-roles__role-img" decoding="async"/>
}
