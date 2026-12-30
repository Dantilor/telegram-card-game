/** WEB shell chrome helpers — hide nav / immersive paths. Mini App untouched. */

/** Browser chrome / theme-color must match the painted screen (no light wash over dark scenes). */
export function resolveWebThemeColor(pathname: string): string {
  const p = pathname || '/'
  if (/^\/evening-under-the-tree(\/|$)/.test(p)) return '#eee5fa'
  if (/^\/new-year-mystery(\/|$)/.test(p)) return '#12151f'
  if (/^\/last-snowflake(\/|$)/.test(p)) return '#102e2a'
  if (/^\/year-review(\/|$)/.test(p)) return '#f8f4e9'
  if (/^\/(sled)(\/|$)/.test(p)) return '#090d29'
  if (/^\/(infected|doubles|mafia-shadows|ne-po-pravilam|bunker|v-teme)(\/|$)/.test(p)) return '#070914'
  return '#efe7ff'
}

export function applyWebThemeColor(pathname: string): void {
  if (typeof document === 'undefined') return
  const color = resolveWebThemeColor(pathname)
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
  if (metas.length === 0) {
    const meta = document.createElement('meta')
    meta.name = 'theme-color'
    meta.content = color
    document.head.appendChild(meta)
    return
  }
  metas.forEach((meta) => {
    meta.content = color
  })
}

export function isImmersiveWebPath(pathname: string): boolean {
  const p = pathname || '/'
  if (p === '/premium' || p === '/wheel') return true
  if (p.startsWith('/play/')) return true
  if (p.startsWith('/comics/') && p !== '/comics' && p !== '/comics/') return true
  if (p === '/login' || p === '/recover' || p.startsWith('/email/')) return true
  if (/^\/russia-travel(\/|$)/.test(p)) return true
  /* Evening pack — full-bleed game space, hide WEB chrome (header + bottom nav). */
  if (
    /^\/(evening-under-the-tree|new-year-mystery|last-snowflake|year-review)(\/|$)/.test(p)
  ) {
    return true
  }
  if (
    /^\/(alias|activity|mafia|sabotage|quiz|truth-dare|sled|mafia-shadows|doubles|infected|ne-po-pravilam|bunker|v-teme|who-is-who|phrase-translator|freebie-trash|card)(\/|$)/.test(
      p
    )
  ) {
    return true
  }
  if (/^\/mode\//.test(p)) return true
  if (/^\/deck\//.test(p) || /^\/game\//.test(p)) return true
  return false
}

export function getWebScrollRoot(): HTMLElement | null {
  if (typeof document === 'undefined') return null
  return (
    (document.querySelector('.app.app--web > .gnh-design > .pageScroll') as HTMLElement | null) ||
    (document.querySelector('.app.app--web > .gnh-inside') as HTMLElement | null) ||
    (document.querySelector('.app.app--web > .gnh-home-scroll') as HTMLElement | null) ||
    (document.querySelector('.app.app--web .gnh-home-scroll') as HTMLElement | null) ||
    (document.querySelector('.app.app--web') as HTMLElement | null)
  )
}

/** Active scroll owners — prefer the real shell root, then window as fallback. */
export function getWebScrollSources(): Array<HTMLElement | Window> {
  if (typeof document === 'undefined' || typeof window === 'undefined') return []
  const primary = getWebScrollRoot()
  const out: Array<HTMLElement | Window> = []
  if (primary) out.push(primary)
  out.push(window)
  return out
}

export function getWebScrollY(): number {
  if (typeof window === 'undefined') return 0
  const root = getWebScrollRoot()
  const rootY = root && typeof root.scrollTop === 'number' ? root.scrollTop : 0
  return Math.max(rootY, window.scrollY || window.pageYOffset || 0)
}

export function scrollWebShellToTop(behavior: ScrollBehavior = 'auto'): void {
  const run = () => {
    // Re-query each pass — route mounts may replace the scroll root after first paint.
    const root = getWebScrollRoot()
    if (root) {
      root.scrollTop = 0
      if (typeof root.scrollTo === 'function') {
        root.scrollTo({ top: 0, left: 0, behavior })
      }
    }
    if (typeof document !== 'undefined') {
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }
    if (typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, left: 0, behavior })
    }
  }
  run()
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      run()
      // Second frame: heavy game shells (Sled/Mafia/etc.) often shift layout after images/fonts.
      requestAnimationFrame(run)
    })
  }
  // One short delayed pass for late layout — still cheap vs 50/200 thrash chains.
  if (typeof window !== 'undefined') {
    window.setTimeout(run, 120)
  }
}
