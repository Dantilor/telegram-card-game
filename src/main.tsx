import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { normalizeHash, parseAndCacheFromHash } from './utils/telegramInitCache'
import { initTheme, type ThemeId } from './hooks/useTheme'
import { initTelegramUI, applyTelegramColorsRetry } from './lib/telegramTheme'
import { ensureTelegramSdkLoaded, isTelegramSdkReady, whenTelegramSdkReady, subscribeTelegramSdkReady } from './lib/telegramSdk'
import { publishLoadTimingReport } from './lib/loadTiming'
import { installChunkRecovery } from './lib/chunkRecovery'
import { scheduleWhenIdle } from './utils/scheduleWhenIdle'
// Critical path fonts only (latin + cyrillic). Extra weights load after idle.
import '@fontsource/manrope/latin-400.css'
import '@fontsource/manrope/latin-600.css'
import '@fontsource/manrope/latin-700.css'
import '@fontsource/manrope/cyrillic-400.css'
import '@fontsource/manrope/cyrillic-600.css'
import '@fontsource/manrope/cyrillic-700.css'
import '@fontsource/unbounded/latin-700.css'
import '@fontsource/unbounded/cyrillic-700.css'
import './index.css'
import './styles/tg.css'
import App from './App.tsx'

function loadDeferredFonts(): void {
  void Promise.all([
    import('@fontsource/manrope/latin-500.css'),
    import('@fontsource/manrope/cyrillic-500.css'),
    import('@fontsource/unbounded/latin-500.css'),
    import('@fontsource/unbounded/latin-600.css'),
    import('@fontsource/unbounded/cyrillic-500.css'),
    import('@fontsource/unbounded/cyrillic-600.css'),
  ]).catch(() => undefined)
}

// Capture Telegram launch parameters in the SDK before HashRouter normalizes
// #tgWebAppData=... to #/. The deferred same-origin script in index.html
// normally finishes before the Vite module executes.
let theme: ThemeId
try {
  theme = initTheme()
} catch {
  theme = 'neon-light'
}

// Install before React and lazy routes, so old chunks do not blank the app.
installChunkRecovery()

function applyTelegramWhenReady(): void {
  try {
    initTelegramUI()
    applyTelegramColorsRetry(theme)
  } catch {
    // Outside Telegram / unsupported WebView.
  }
}

let mounted = false
function mountApp(): void {
  if (mounted) return
  // Guard against a CDN→origin entry retry that somehow evaluates twice.
  const bootFlag = window as Window & { __GNH_APP_MOUNTED__?: boolean }
  if (bootFlag.__GNH_APP_MOUNTED__) return
  mounted = true
  bootFlag.__GNH_APP_MOUNTED__ = true
  // Preserve Telegram's launch parameters before starting the async SDK.
  // If the SDK has already executed but storage was unavailable, it is now
  // safe to normalize the original hash for HashRouter.
  const captured = parseAndCacheFromHash()
  if (!captured && isTelegramSdkReady()) normalizeHash()

  const rootEl = document.getElementById('root')!
  createRoot(rootEl).render(
    <StrictMode>
      <HashRouter>
        <App />
      </HashRouter>
    </StrictMode>,
  )

  // Start Telegram SDK after scheduling the first React commit so its ~125KB
  // fetch does not contend with remaining critical work on slow links.
  // Auth still uses primed launch cache / hash; SDK is never required to invent identity.
  ensureTelegramSdkLoaded().catch(() => undefined)
  applyTelegramWhenReady()
  subscribeTelegramSdkReady(applyTelegramWhenReady)

  // Opt-in VPN/cold-start report. Does not include Telegram identity.
  publishLoadTimingReport()
  // Secondary weights must not compete with first paint / hero image.
  scheduleWhenIdle(loadDeferredFonts, 3500)
}

// The local SDK is fetched asynchronously instead of blocking module execution.
// Seed the SDK's own sessionStorage launch cache before HashRouter rewrites #.
// For storage-restricted WebViews, retain the previous safe wait as a fallback.
const hasTelegramLaunchHash = typeof window !== 'undefined' && window.location.hash.includes('tgWebAppData=')
const launchCaptured = !hasTelegramLaunchHash || isTelegramSdkReady() || Boolean(parseAndCacheFromHash())
if (launchCaptured) {
  mountApp()
} else {
  // Storage-restricted launch: keep Telegram hash until SDK reads it.
  // Prefer SDK-ready subscription for speed; keep 3500ms timeout as safety net
  // (removed timeout in 9723085 left the shell stuck when ready never fired).
  const unsubscribe = subscribeTelegramSdkReady(() => {
    unsubscribe()
    mountApp()
  })
  void whenTelegramSdkReady(3500).then(mountApp, mountApp)
}
