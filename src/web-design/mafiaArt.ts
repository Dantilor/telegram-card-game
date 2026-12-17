import type { Role } from '../games/mafia/types'
import civilian1 from './mafia/mafia_civilian1.webp'
import civilian2 from './mafia/mafia_civilian2.webp'
import doctor from './mafia/mafia_doctor.webp'
import sheriff from './mafia/mafia_sheriff.webp'
import mafia from './mafia/mafia_role.webp'
import host from './mafia/mafia_host.webp'

export const portraits = { civilian: civilian1, doctor, sheriff, mafia }
export const mafiaPreload = [...Object.values(portraits), civilian2, host]
export { host }
export function portrait(role: Role, variant?: number) {
  return role === 'civilian' && variant === 1 ? civilian2 : portraits[role]
}
