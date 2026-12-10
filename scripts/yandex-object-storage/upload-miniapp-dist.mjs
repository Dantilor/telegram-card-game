#!/usr/bin/env node
/**
 * Upload Mini App dist/ to Yandex Object Storage without deleting existing objects.
 *
 * - Uses `aws s3 cp` per file (never `sync --delete`).
 * - Sets Content-Type + Cache-Control explicitly.
 * - Does not print access keys.
 *
 * Env:
 *   YC_S3_ACCESS_KEY_ID / YC_S3_SECRET_ACCESS_KEY (or AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY)
 *   YC_S3_BUCKET          (default: gamenight-miniapp-test)
 *   YC_S3_ENDPOINT        (default: https://storage.yandexcloud.net)
 *   YC_S3_REGION          (default: ru-central1)
 *   DIST_DIR              (default: dist)
 *   DRY_RUN=1             (list actions only)
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const distDir = path.resolve(root, process.env.DIST_DIR || 'dist')
const bucket = String(process.env.YC_S3_BUCKET || 'gamenight-miniapp-test').trim()
const endpoint = String(process.env.YC_S3_ENDPOINT || 'https://storage.yandexcloud.net').replace(/\/$/, '')
const region = String(process.env.YC_S3_REGION || 'ru-central1').trim()
const dryRun = process.env.DRY_RUN === '1' || process.argv.includes('--dry-run')

/** Optional creds file outside the repo (KEY=value). Never logged. */
function loadCredsFile(filePath) {
  if (!filePath) return {}
  const abs = path.resolve(filePath)
  if (!fs.existsSync(abs)) {
    console.error('[yc-os-upload] creds file not found')
    process.exit(1)
  }
  const out = {}
  for (const line of fs.readFileSync(abs, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq <= 0) continue
    const key = trimmed.slice(0, eq).trim()
    let val = trimmed.slice(eq + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    out[key] = val
  }
  return out
}

const fileCreds = loadCredsFile(process.env.YC_S3_CREDS_FILE || '')
const accessKey =
  process.env.YC_S3_ACCESS_KEY_ID ||
  process.env.AWS_ACCESS_KEY_ID ||
  fileCreds.YC_S3_ACCESS_KEY_ID ||
  fileCreds.AWS_ACCESS_KEY_ID ||
  ''
const secretKey =
  process.env.YC_S3_SECRET_ACCESS_KEY ||
  process.env.AWS_SECRET_ACCESS_KEY ||
  fileCreds.YC_S3_SECRET_ACCESS_KEY ||
  fileCreds.AWS_SECRET_ACCESS_KEY ||
  ''

if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error('[yc-os-upload] missing dist/index.html — run build:miniapp:production first')
  process.exit(1)
}

if (!dryRun && (!accessKey || !secretKey)) {
  console.error('[yc-os-upload] missing YC_S3_ACCESS_KEY_ID / YC_S3_SECRET_ACCESS_KEY')
  process.exit(1)
}

function resolveAwsBin() {
  const fromEnv = process.env.AWS_CLI_PATH
  if (fromEnv && fs.existsSync(fromEnv)) return fromEnv
  for (const candidate of [
    'aws',
    '/opt/homebrew/bin/aws',
    '/usr/local/bin/aws',
    `${process.env.HOME || ''}/.local/bin/aws`,
  ]) {
    if (!candidate) continue
    if (candidate === 'aws') {
      const which = spawnSync('which', ['aws'], { encoding: 'utf8' })
      if (which.status === 0) return which.stdout.trim()
      continue
    }
    if (fs.existsSync(candidate)) return candidate
  }
  return null
}

function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase()
  switch (ext) {
    case '.html':
      return 'text/html; charset=utf-8'
    case '.js':
    case '.mjs':
      return 'text/javascript; charset=utf-8'
    case '.css':
      return 'text/css; charset=utf-8'
    case '.json':
      return 'application/json; charset=utf-8'
    case '.svg':
      return 'image/svg+xml'
    case '.png':
      return 'image/png'
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg'
    case '.webp':
      return 'image/webp'
    case '.avif':
      return 'image/avif'
    case '.woff':
      return 'font/woff'
    case '.woff2':
      return 'font/woff2'
    case '.map':
      return 'application/json'
    case '.txt':
      return 'text/plain; charset=utf-8'
    case '.webmanifest':
      return 'application/manifest+json'
    default:
      return 'application/octet-stream'
  }
}

function cacheControlFor(relPosix) {
  const base = path.posix.basename(relPosix)
  if (base === 'index.html' || base === 'deployment-info.json' || base === '.nojekyll') {
    return 'no-cache, no-store, must-revalidate'
  }
  // Hashed Vite assets under assets/ — long immutable cache.
  if (relPosix.startsWith('assets/')) {
    return 'public, max-age=31536000, immutable'
  }
  if (base === 'telegram-web-app.js') {
    return 'public, max-age=86400'
  }
  // Other root files (favicon, etc.)
  return 'public, max-age=3600'
}

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    if (name === '.DS_Store') continue
    const full = path.join(dir, name)
    const st = fs.statSync(full)
    if (st.isDirectory()) walk(full, acc)
    else acc.push(full)
  }
  return acc
}

const files = walk(distDir)
/** Assets first, then other files, shell (index.html) last — avoids broken refs mid-upload. */
function uploadRank(rel) {
  if (rel === 'index.html') return 3
  if (rel === 'deployment-info.json') return 2
  if (rel.startsWith('assets/')) return 0
  return 1
}
files.sort((a, b) => {
  const ra = path.relative(distDir, a).split(path.sep).join('/')
  const rb = path.relative(distDir, b).split(path.sep).join('/')
  const d = uploadRank(ra) - uploadRank(rb)
  return d !== 0 ? d : ra.localeCompare(rb)
})

const awsBin = dryRun ? 'aws' : resolveAwsBin()
if (!dryRun && !awsBin) {
  console.error('[yc-os-upload] AWS CLI not found. Install: brew install awscli')
  process.exit(1)
}

console.log('[yc-os-upload]', {
  bucket,
  endpoint,
  region,
  distDir,
  fileCount: files.length,
  dryRun,
  order: 'assets → other → deployment-info → index.html',
  // Never log key material — only presence.
  credentialsPresent: Boolean(accessKey && secretKey),
})

const env = {
  ...process.env,
  AWS_ACCESS_KEY_ID: accessKey,
  AWS_SECRET_ACCESS_KEY: secretKey,
  AWS_DEFAULT_REGION: region,
  // Avoid AWS CLI picking unrelated profiles that might log account ids.
  AWS_EC2_METADATA_DISABLED: 'true',
}

let uploaded = 0
for (const full of files) {
  const rel = path.relative(distDir, full).split(path.sep).join('/')
  const contentType = contentTypeFor(full)
  const cacheControl = cacheControlFor(rel)
  const dest = `s3://${bucket}/${rel}`
  console.log(`[yc-os-upload] ${dryRun ? 'DRY ' : ''}put ${rel} (${contentType}; ${cacheControl})`)
  if (dryRun) {
    uploaded += 1
    continue
  }
  const args = [
    '--endpoint-url',
    endpoint,
    's3',
    'cp',
    full,
    dest,
    '--only-show-errors',
    '--no-guess-mime-type',
    '--content-type',
    contentType,
    '--cache-control',
    cacheControl,
  ]
  const res = spawnSync(awsBin, args, { env, encoding: 'utf8' })
  if (res.status !== 0) {
    const err = (res.stderr || res.stdout || res.error?.message || 'aws s3 cp failed').trim()
    // Redact accidental secret echoes (should not happen with --only-show-errors).
    const safe = err.replaceAll(accessKey, '[REDACTED]').replaceAll(secretKey, '[REDACTED]')
    console.error('[yc-os-upload] FAIL', rel, safe.slice(0, 400))
    process.exit(res.status ?? 1)
  }
  uploaded += 1
}

console.log('[yc-os-upload] DONE', { uploaded, mode: dryRun ? 'dry-run' : 'upload-no-delete' })
console.log('[yc-os-upload] website URL (typical):', `https://${bucket}.website.yandexcloud.net/`)
