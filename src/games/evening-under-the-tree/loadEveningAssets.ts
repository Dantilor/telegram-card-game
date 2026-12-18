import { webMysteryStylesheet, webSnowflakeStylesheet } from './eveningStylesheets'

type LoadedBundle = {
  cssHrefs: string[]
  scriptSrcs: string[]
}

const loaded = new Map<string, Promise<LoadedBundle>>()

function loadCss(href: string): Promise<void> {
  const existing = document.querySelector<HTMLLinkElement>(`link[data-gnh-evening="${href}"]`)
  if (existing) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = href
    link.dataset.gnhEvening = href
    link.onload = () => resolve()
    link.onerror = () => reject(new Error(`css_failed:${href}`))
    document.head.appendChild(link)
  })
}

function loadScript(src: string): Promise<void> {
  const existing = document.querySelector<HTMLScriptElement>(`script[data-gnh-evening="${src}"]`)
  if (existing) {
    return existing.dataset.gnhEveningReady === '1'
      ? Promise.resolve()
      : new Promise((resolve, reject) => {
          existing.addEventListener('load', () => resolve(), { once: true })
          existing.addEventListener('error', () => reject(new Error(`script_failed:${src}`)), {
            once: true,
          })
        })
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.async = false
    script.dataset.gnhEvening = src
    script.onload = () => {
      script.dataset.gnhEveningReady = '1'
      resolve()
    }
    script.onerror = () => reject(new Error(`script_failed:${src}`))
    document.body.appendChild(script)
  })
}

function ensurePreconnect(origin: string, crossOrigin = false): void {
  if (document.head.querySelector(`link[data-gnh-evening-pc="${origin}"]`)) return
  const link = document.createElement('link')
  link.rel = 'preconnect'
  link.href = origin
  if (crossOrigin) link.crossOrigin = 'anonymous'
  link.dataset.gnhEveningPc = origin
  document.head.appendChild(link)
}

function warmImage(src: string): void {
  if (!src) return
  const img = new Image()
  img.decoding = 'async'
  img.src = src
  if (typeof img.decode === 'function') void img.decode().catch(() => undefined)
}

async function loadBundle(
  key: string,
  css: string[],
  scripts: string[],
  options?: { images?: string[]; fontStylesheets?: string[] },
): Promise<LoadedBundle> {
  const cached = loaded.get(key)
  if (cached) return cached
  const promise = (async () => {
    for (const src of options?.images ?? []) warmImage(src)

    const fontJobs: Promise<void>[] = []
    if (options?.fontStylesheets?.length) {
      ensurePreconnect('https://fonts.googleapis.com')
      ensurePreconnect('https://fonts.gstatic.com', true)
      // Parallel with game CSS — do not serialize behind Google Fonts round-trip.
      for (const href of options.fontStylesheets) {
        fontJobs.push(loadCss(href).catch(() => undefined))
      }
    }

    // On the web only the local game styles are required before mounting.
    await Promise.all(import.meta.env.MODE === 'web'
      ? css.map((href) => loadCss(href))
      : [...fontJobs, ...css.map((href) => loadCss(href))])
    for (const src of scripts) await loadScript(src)
    return { cssHrefs: css, scriptSrcs: scripts }
  })()
  loaded.set(key, promise)
  return promise
}

const BASE = '/evening-under-the-tree'

const MYSTERY_FONTS =
  'https://fonts.googleapis.com/css2?family=Prata&family=Alegreya:wght@400;500;700&family=Manrope:wght@400;500;600;700;800&display=swap'
const SNOW_FONTS =
  'https://fonts.googleapis.com/css2?family=PT+Serif:ital,wght@0,400;0,500;0,700;1,400&display=swap'

export function loadYearReviewAssets() {
  return loadBundle(
    'year-review',
    [`${BASE}/gnh-year-review/year-review.css?v=bg-arch-2`],
    [
      `${BASE}/gnh-year-review/questions.js`,
      `${BASE}/gnh-year-review/year-review.js?v=bg-arch-2`,
    ],
    { images: [`${BASE}/gnh-year-review/assets/turntable.webp`] },
  )
}

export function loadNewYearMysteryAssets() {
  return loadBundle(
    'new-year-mystery',
    [import.meta.env.MODE === 'web' ? webMysteryStylesheet : `${BASE}/gnh-new-year-mystery/style.css?v=bg-arch-2`],
    [`${BASE}/gnh-new-year-mystery/app.js?v=bg-arch-2`],
    {
      images: [`${BASE}/gnh-new-year-mystery/assets/lobby-night.webp`],
      fontStylesheets: [MYSTERY_FONTS],
    },
  )
}

export function loadLastSnowflakeAssets() {
  return loadBundle(
    'last-snowflake',
    [import.meta.env.MODE === 'web' ? webSnowflakeStylesheet : `${BASE}/last-snowflake/style.css?v=bg-arch-3`],
    [`${BASE}/last-snowflake/config.js`, `${BASE}/last-snowflake/app.js?v=bg-arch-3`],
    {
      images: [`${BASE}/last-snowflake/winter.webp`],
      fontStylesheets: [SNOW_FONTS],
    },
  )
}
