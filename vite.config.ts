import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import legacy from '@vitejs/plugin-legacy'

const assetCdn = String(
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
    ?.VITE_MINIAPP_ASSET_CDN || '',
)
  .trim()
  .replace(/\/$/, '')

export default defineConfig({
  base: '/telegram-card-game/',
  plugins: [
    react(),
    legacy({
      targets: ['defaults', 'not IE 11'],
    }),
  ],
  build: {
    target: 'es2018',
    assetsInlineLimit: 4096,
    // Не раздувать cold start автоматическим modulepreload всех lazy-чанков из entry.
    modulePreload: {
      resolveDependencies: (_filename, deps) => deps.filter((dep) => !dep.includes('Layout') && !dep.includes('WhoIsWho') && !dep.includes('Sled')),
    },
    rollupOptions: {
      output: {
        // Хешированные ассеты безопасны для долгого кэша на CDN/хостинге.
        assetFileNames: 'assets/[name]-[hash][extname]',
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        manualChunks(id) {
          // Match the paywall module itself — not LazyPremiumOverlay.tsx.
          if (/[/\\]PremiumOverlay\.(tsx|css)$/.test(id)) return 'premium-overlay'
          if (/[/\\](LegalChoices|LegalDocumentView)\.(tsx|css)$/.test(id)) return 'legal-ui'
          return undefined
        },
      },
    },
  },
  // When VITE_MINIAPP_ASSET_CDN is set, build uses CDN absolute base (see build script).
  // JS import URLs go through runtime helper for Timeweb fallback after CDN failure.
  experimental: assetCdn
    ? {
        renderBuiltUrl(filename, { hostType }) {
          const file = String(filename).replace(/^\//, '')
          if (hostType === 'js') {
            return { runtime: `window.__gnhAssetUrl(${JSON.stringify(file)})` }
          }
          // CSS / public / HTML references: absolute CDN (HTML patched for CSS onerror).
          return { relative: false }
        },
      }
    : undefined,
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
})
