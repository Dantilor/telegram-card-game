#!/usr/bin/env node
/**
 * Local readiness audit for a Mini App dist destined for Yandex Object Storage.
 * Fails on secrets-like patterns, Selectel CDN inject, Render API, web-shell flag.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  MINIAPP_ASSET_CDN_ORIGIN,
  MINIAPP_PROD_API_ORIGIN,
  MINIAPP_PROD_S3_BUCKET,
  MINIAPP_PROD_STATIC_ORIGIN,
} from '../miniapp-production-config.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
// Resolve relative paths against cwd (Actions quality job runs under srcbuild/).
const distDir = path.resolve(process.argv[2] || 'dist')

function fail(msg) {
  console.error('[yc-os-audit] FAIL:', msg)
  process.exit(1)
}

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name)
    if (fs.statSync(full).isDirectory()) walk(full, acc)
    else acc.push(full)
  }
  return acc
}

function resolveSourceCommit() {
  // Prefer SOURCE_COMMIT (allow-listed Mini App tip). GITHUB_SHA in Actions is the
  // workflow-branch commit and must not overwrite production source metadata.
  const fromEnv = String(process.env.SOURCE_COMMIT || process.env.GITHUB_SHA || '').trim()
  if (/^[0-9a-f]{7,40}$/i.test(fromEnv)) return fromEnv
  const res = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' })
  if (res.status === 0) return res.stdout.trim()
  return 'unknown'
}

if (!fs.existsSync(path.join(distDir, 'index.html'))) fail('missing index.html')

const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8')
const files = walk(distDir)
const textFiles = files.filter((f) => /\.(html|js|css|json|map|txt|svg)$/i.test(f))
const blob = textFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n')

const checks = []

function check(name, ok, detail = '') {
  checks.push({ name, ok, detail })
  if (!ok) fail(`${name}${detail ? `: ${detail}` : ''}`)
}

check(
  'no_selectel_cdn_origin',
  !html.includes(MINIAPP_ASSET_CDN_ORIGIN) && !blob.includes('selcdn.net')
)
check(
  'cdn_helper_not_pointing_at_selectel',
  !/__GNH_ASSET_CDN\s*=\s*['"]https:\/\/[^'"]*selcdn/i.test(html)
)
check('relative_or_same_origin_assets', /src="\/assets\/index-[^"]+\.js"/.test(html))
check('css_in_head_entry', /<head[\s\S]*href="\/assets\/index-[^"]+\.css"/i.test(html))
check('api_points_at_timeweb_3706', blob.includes(MINIAPP_PROD_API_ORIGIN))
check(
  'vite_api_not_render',
  !/VITE_API_URL:"https:\/\/telegram-card-game\.onrender\.com"/.test(blob) &&
    !/VITE_API_BASE:"https:\/\/telegram-card-game\.onrender\.com"/.test(blob)
)
check('not_github_pages_base', !html.includes('/telegram-card-game/assets/'))
check('no_legacy_a2cc_as_api', !/VITE_API_URL:"https:\/\/dantilor-telegram-card-game-a2cc/.test(blob))

const secretPatterns = [
  [/YC_S3_SECRET_ACCESS_KEY\s*[:=]\s*['"][^'"]+['"]/i, 'YC_S3_SECRET inline'],
  [/AWS_SECRET_ACCESS_KEY\s*[:=]\s*['"][^'"]+['"]/i, 'AWS_SECRET inline'],
  [/YOOKASSA_SECRET_KEY\s*[:=]\s*['"][^'"]+['"]/i, 'YooKassa secret'],
  [/DATABASE_URL\s*[:=]\s*['"]postgres[^'"]+['"]/i, 'DATABASE_URL'],
  [/BOT_TOKEN\s*[:=]\s*['"]\d+:[A-Za-z0-9_-]{20,}['"]/i, 'Telegram bot token'],
  [/TELEGRAM_BOT_TOKEN\s*[:=]\s*['"]\d+:[A-Za-z0-9_-]{20,}['"]/i, 'Telegram bot token'],
  [/BEGIN (RSA |EC )?PRIVATE KEY/, 'private key PEM'],
  [/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/, 'JWT-like token'],
]

for (const [re, label] of secretPatterns) {
  check(`no_secret_${label.replace(/\W+/g, '_')}`, !re.test(blob), label)
}

check('no_server_env_example_leak', !blob.includes('POSTGRES_PASSWORD') && !blob.includes('ADMIN_TOKEN='))
check('no_web_shell_flag', !/VITE_GNH_SHELL\s*:\s*["']web["']/.test(blob))

const entryJs = (html.match(/src="(\/assets\/index-[^"]+\.js)"/) || [])[1]
const entryCss = (html.match(/href="(\/assets\/index-[^"]+\.css)"/) || [])[1]
check('entry_js_present', Boolean(entryJs && fs.existsSync(path.join(distDir, entryJs.slice(1)))))
check('entry_css_present', Boolean(entryCss && fs.existsSync(path.join(distDir, entryCss.slice(1)))))

const sourceCommit = resolveSourceCommit()
const info = {
  target: 'yandex-object-storage-prod',
  bucket: MINIAPP_PROD_S3_BUCKET,
  website: `${MINIAPP_PROD_STATIC_ORIGIN}/`,
  source_commit: sourceCommit,
  api_url: MINIAPP_PROD_API_ORIGIN,
  asset_cdn: null,
  base: '/',
  entry_js: entryJs?.replace('/assets/', ''),
  entry_css: entryCss?.replace('/assets/', ''),
  built_at: new Date().toISOString(),
  note: 'Production Mini App static on Yandex OS. API remains Timeweb 3706. No Selectel CDN.',
}

fs.writeFileSync(path.join(distDir, 'deployment-info.json'), `${JSON.stringify(info, null, 2)}\n`)

console.log('[yc-os-audit] OK', {
  distDir,
  fileCount: files.length,
  entryJs,
  entryCss,
  sourceCommit,
  website: info.website,
})
console.log('[yc-os-audit] checks', checks.length)
