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
    // Default ON — only explicit '0' means user muted.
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

/**
 * Call inside the click handler on the collection card (Games catalog).
 * Unlocks autoplay without competing for bandwidth against hub hero/cards:
 * a muted play/pause satisfies the gesture; real playback resumes on the hub
 * after first paint (see EveningUnderTheTreeLayout idle resume).
 */
export function unlockEveningCollectionMusicFromGesture(): void {
  if (!readMusicPreference()) return
  const el = ensureAudio()
  el.preload = 'metadata'
  const wasMuted = el.muted
  el.muted = true
  void el
    .play()
    .then(() => {
      el.pause()
      el.currentTime = 0
      el.muted = wasMuted
    })
    .catch(() => {
      el.muted = wasMuted
    })
}

/** Start playback. Default persists “on”; resume passes persistPreference: false. */
export async function playEveningCollectionMusic(opts?: {
  persistPreference?: boolean
}): Promise<boolean> {
  wantPlaying = true
  if (opts?.persistPreference !== false) writeMusicPreference(true)
  const el = ensureAudio()
  el.preload = 'auto'
  try {
    if (el.paused) {
      const playPromise = el.play()
      if (playPromise) await playPromise
    }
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

/** Resume on hub remount when the user has not muted manually. */
export async function tryResumeEveningCollectionMusic(): Promise<boolean> {
  if (!readMusicPreference()) return false
  return playEveningCollectionMusic({ persistPreference: false })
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

/** Tear down the singleton (pagehide / Mini App close). */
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
