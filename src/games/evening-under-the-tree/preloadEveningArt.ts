/** Preload key evening art when the hub opens — does not touch the main app bundle. */

const KEY_ART = [
  '/evening-under-the-tree/catalog/art/winter-header.webp',
  '/evening-under-the-tree/catalog/art/winter-header-desktop.webp',
  '/evening-under-the-tree/catalog/art/window-desktop.webp',
  '/evening-under-the-tree/catalog/art/mystery.webp',
  '/evening-under-the-tree/catalog/art/snowflake.webp',
  '/evening-under-the-tree/catalog/art/year-review.webp',
  '/evening-under-the-tree/last-snowflake/winter.webp',
  '/evening-under-the-tree/gnh-new-year-mystery/assets/lobby-night.webp',
] as const

let primed = false

export function preloadEveningKeyArt(): void {
  if (primed || typeof window === 'undefined') return
  primed = true
  for (const src of KEY_ART) {
    const img = new Image()
    img.decoding = 'async'
    img.src = src
  }
}
