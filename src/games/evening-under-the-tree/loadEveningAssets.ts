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
    link.onerror = () => {
      link.remove()
      reject(new Error('Не удалось загрузить оформление игры.'))
    }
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
          existing.addEventListener('error', () => reject(new Error(`script_failed:${src}`)), { once: true })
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
    script.onerror = () => {
      script.remove()
      reject(new Error('Не удалось загрузить игру.'))
    }
    document.body.appendChild(script)
  })
}

async function loadBundle(key: string, css: string[], scripts: string[]): Promise<LoadedBundle> {
  const cached = loaded.get(key)
  if (cached) return cached
  const promise = (async () => {
    for (const href of css) await loadCss(href)
    for (const src of scripts) await loadScript(src)
    return { cssHrefs: css, scriptSrcs: scripts }
  })().catch((error) => {
    loaded.delete(key)
    throw error
  })
  loaded.set(key, promise)
  return promise
}

const BASE = '/evening-under-the-tree'

export function loadYearReviewAssets() {
  return loadBundle('year-review', [`${BASE}/gnh-year-review/year-review.css?v=bg-arch-2`], [
    `${BASE}/gnh-year-review/questions.js`,
    `${BASE}/gnh-year-review/year-review.js?v=bg-arch-2`,
  ])
}

export function loadNewYearMysteryAssets() {
  return loadBundle('new-year-mystery', [`${BASE}/gnh-new-year-mystery/style.css?v=local-fonts-3`], [
    `${BASE}/gnh-new-year-mystery/app.js?v=bg-arch-2`,
  ])
}

export function loadLastSnowflakeAssets() {
  return loadBundle('last-snowflake', [`${BASE}/last-snowflake/style.css?v=bg-arch-2`], [
    `${BASE}/last-snowflake/config.js`,
    `${BASE}/last-snowflake/app.js?v=bg-arch-2`,
  ])
}
