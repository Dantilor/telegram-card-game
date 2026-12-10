/** Ambient music for «Вечер под ёлкой» hub only — lazy Audio, no bundle weight. */

const STORAGE_KEY = 'gnh-evening-collection-music'
const SRC = '/evening-under-the-tree/catalog/audio/we-wish-you-merry-christmas.mp3'
const TARGET_VOLUME = 0.22
const FADE_MS = 700

let audio: HTMLAudioElement | null = null
let fadeTimer: number | null = null
let wantPlaying = false

function clearFade() {
  if (fadeTimer != null) {
    window.clearInterval(fadeTimer)
    fadeTimer = null
  }
}

function ensureAudio(): HTMLAudioElement {
  if (audio) return audio
  const el = new Audio()
  el.preload = 'none'
  el.loop = true
  el.volume = 0
  el.src = SRC
  audio = el
  return el
}

function fadeTo(target: number, onDone?: () => void) {
  clearFade()
  const el = ensureAudio()
  const start = el.volume
  const diff = target - start
  if (Math.abs(diff) < 0.01) {
    el.volume = target
    onDone?.()
    return
  }
  const steps = 14
  let i = 0
  fadeTimer = window.setInterval(() => {
    i += 1
    const t = Math.min(1, i / steps)
    el.volume = Math.max(0, Math.min(1, start + diff * t))
    if (t >= 1) {
      clearFade()
      onDone?.()
    }
  }, FADE_MS / steps)
}

export function readMusicPreference(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== '0'
  } catch {
    return true
  }
}

export function writeMusicPreference(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? '1' : '0')
  } catch {
    /* ignore */
  }
}

/** Start only after an explicit user gesture (Telegram WebView autoplay-safe). */
export async function playEveningCollectionMusic(): Promise<boolean> {
  wantPlaying = true
  writeMusicPreference(true)
  const el = ensureAudio()
  try {
    el.currentTime = el.currentTime || 0
    const playPromise = el.play()
    if (playPromise) await playPromise
    if (!wantPlaying) {
      el.pause()
      return false
    }
    fadeTo(TARGET_VOLUME)
    return true
  } catch {
    wantPlaying = false
    return false
  }
}

export function stopEveningCollectionMusic(opts?: { rememberOff?: boolean }) {
  wantPlaying = false
  if (opts?.rememberOff) writeMusicPreference(false)
  if (!audio) return
  const el = audio
  fadeTo(0, () => {
    try {
      el.pause()
    } catch {
      /* ignore */
    }
  })
}

export function isEveningCollectionMusicPlaying(): boolean {
  return Boolean(audio && !audio.paused && wantPlaying)
}

export function disposeEveningCollectionMusic() {
  wantPlaying = false
  clearFade()
  if (!audio) return
  try {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  } catch {
    /* ignore */
  }
  audio = null
}
