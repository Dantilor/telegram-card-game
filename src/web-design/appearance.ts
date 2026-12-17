import { useSyncExternalStore } from 'react'
import { useWebSession } from '../shell/WebSessionContext'
import { asset } from './assets'

export const themes = [
  ['Хостик', 'hostik-sm'], ['Неоновый город', 'theme0'],
  ['Зимний вечер', 'theme1'], ['Хитрец', 'host-small'],
] as const
export const characters = ['Хитрец', 'Лис', 'Дракон', 'Кошка', 'Хостик']
type Appearance = { avatar: number | null; theme: number; motion: boolean }
const defaults: Appearance = { avatar: null, theme: 0, motion: true }
const sessionAppearance = new Map<string, string>()
const changeEvent = 'gnh-profile-appearance'

function subscribe(listener: () => void) {
  window.addEventListener(changeEvent, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(changeEvent, listener)
    window.removeEventListener('storage', listener)
  }
}

function read(key: string) {
  const storedInMemory = sessionAppearance.get(key)
  if (storedInMemory !== undefined) return storedInMemory
  try { return localStorage.getItem(key) || '' } catch { return '' }
}

function decode(raw: string): Appearance {
  try {
    const data = JSON.parse(raw)
    return {
      avatar: Number.isInteger(data.avatar) && characters[data.avatar] ? data.avatar : null,
      theme: Number.isInteger(data.theme) && themes[data.theme] ? data.theme : 0,
      motion: data.motion !== false,
    }
  } catch { return defaults }
}

export function useWebAppearance() {
  const { session } = useWebSession()
  const key = 'gnh_web_appearance_v1:' + (session?.webAccountId ?? 'device')
  const raw = useSyncExternalStore(subscribe, () => read(key), () => '')
  const appearance = decode(raw)
  function save(changes: Partial<Appearance>) {
    const value = JSON.stringify({ ...decode(read(key)), ...changes })
    try {
      localStorage.setItem(key, value)
      sessionAppearance.delete(key)
    } catch { sessionAppearance.set(key, value) }
    window.dispatchEvent(new Event(changeEvent))
  }
  const portrait = appearance.avatar === null && session?.pictureUrl
    ? session.pictureUrl : asset('/art/avatar' + (appearance.avatar ?? 4) + '.webp')
  return { appearance, portrait, save }
}
