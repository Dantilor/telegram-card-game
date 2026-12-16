/**
 * Dark Telegram header/background while inside evening hub / snowflake,
 * then restore GameNight Host theme colors on leave.
 */
import type { ThemeId } from '../../hooks/useTheme'
import { applyTelegramColorsRetry } from '../../lib/telegramTheme'

export const EVENING_TG_CHROME = {
  snowflake: { header: '#12342f', background: '#102e2a' },
  /** Night-sky top of winter-header art */
  collection: { header: '#1c1738', background: '#1c1738' },
  mystery: { header: '#191724', background: '#191724' },
  yearReview: { header: '#f8f4e9', background: '#f8f4e9' },
  /** «Ты вообще в теме?» — dark purple board chrome while the route is open */
  vTeme: { header: '#1a1028', background: '#140c22' },
} as const

type Chrome = { header: string; background: string }

type EveningTg = {
  version?: string
  setHeaderColor?: (color: string) => void
  setBackgroundColor?: (color: string) => void
}

function getTg(): EveningTg | null {
  if (typeof window === 'undefined') return null
  return (window.Telegram?.WebApp as EveningTg | undefined) ?? null
}

function supportsColors(tg: EveningTg): boolean {
  const v = tg.version
  if (!v) return false
  return parseFloat(v) > 6
}

function readThemeId(): ThemeId {
  const raw = document.documentElement.dataset.theme
  if (raw === 'neon-dark' || raw === 'neon-light' || raw === 'sunset' || raw === 'minimal-calm') {
    return raw
  }
  return 'neon-light'
}

function isStillOnEveningRoute(): boolean {
  if (typeof location === 'undefined') return false
  const h = location.hash || ''
  const p = location.pathname || ''
  const hit = (s: string) => h.includes(s) || p.includes(s)
  return (
    hit('/evening-under-the-tree') ||
    hit('/last-snowflake') ||
    hit('/new-year-mystery') ||
    hit('/year-review') ||
    hit('/v-teme')
  )
}

export function applyEveningTelegramChrome(chrome: Chrome): () => void {
  const tg = getTg()
  if (tg && supportsColors(tg)) {
    try {
      tg.setHeaderColor?.(chrome.header)
      tg.setBackgroundColor?.(chrome.background)
    } catch {
      /* outside Telegram */
    }
  }

  return () => {
    // Defer so the next evening screen can paint its chrome first (no light flash).
    queueMicrotask(() => {
      if (isStillOnEveningRoute()) return
      restoreAppTelegramChrome()
    })
  }
}

export function restoreAppTelegramChrome(): void {
  applyTelegramColorsRetry(readThemeId())
}
