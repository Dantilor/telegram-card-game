#!/usr/bin/env node
/**
 * Upload Mini App dist/ to Yandex Object Storage without deleting existing objects.
 *
 * - Uses AWS CLI `s3 cp --recursive` in MIME/Cache-Control batches (native
 *   max_concurrent_requests parallelism). Never `sync --delete`.
 * - Order: assets → other → deployment-info.json → index.html last.
 * - Immutable guard on assets/*: skip identical keys; FAIL if same key has
 *   different content (protects long-cache hashed URLs).
 * - Does not print access keys.
 *
 * Env:
 *   YC_S3_ACCESS_KEY_ID / YC_S3_SECRET_ACCESS_KEY (or AWS_*)
 *   YC_S3_BUCKET / YC_S3_ENDPOINT / YC_S3_REGION
 *   DIST_DIR (default: dist)
 *   DRY_RUN=1
 *   AWS_S3_MAX_CONCURRENT_REQUESTS (default: 20)
 *   SKIP_IMMUTABLE_GUARD=1 (emergency only; not for normal prod)
 */
import { spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const distDir = path.resolve(process.env.DIST_DIR || 'dist')
const bucket = String(process.env.YC_S3_BUCKET || 'gamenight-miniapp-test').trim()
const endpoint = String(process.env.YC_S3_ENDPOINT || 'https://storage.yandexcloud.net').replace(/\/$/, '')
const region = String(process.env.YC_S3_REGION || 'ru-central1').trim()
const dryRun = process.env.DRY_RUN === '1' || process.argv.includes('--dry-run')
const skipImmutableGuard = process.env.SKIP_IMMUTABLE_GUARD === '1'
const maxConcurrent = Math.max(
  1,
  Number(process.env.AWS_S3_MAX_CONCURRENT_REQUESTS || 20) || 20
)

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
  if (relPosix.startsWith('assets/')) {
    return 'public, max-age=31536000, immutable'
  }
  if (base === 'telegram-web-app.js') {
    return 'public, max-age=86400'
  }
  return 'public, max-age=3600'
}

/** Phase rank: assets → other → deployment-info → index.html */
function uploadPhase(rel) {
  if (rel === 'index.html') return 'index'
  if (rel === 'deployment-info.json') return 'meta'
  if (rel.startsWith('assets/')) return 'assets'
  return 'other'
}

function phaseRank(phase) {
  return { assets: 0, other: 1, meta: 2, index: 3 }[phase] ?? 9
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

function md5File(full) {
  const hash = crypto.createHash('md5')
  hash.update(fs.readFileSync(full))
  return hash.digest('hex')
}

function redact(text) {
  return String(text || '')
    .replaceAll(accessKey, '[REDACTED]')
    .replaceAll(secretKey, '[REDACTED]')
}

const awsBin = resolveAwsBin()
if (!dryRun && !awsBin) {
  console.error('[yc-os-upload] AWS CLI not found. Install: brew install awscli')
  process.exit(1)
}

const files = walk(distDir).map((full) => {
  const rel = path.relative(distDir, full).split(path.sep).join('/')
  return {
    full,
    rel,
    size: fs.statSync(full).size,
    contentType: contentTypeFor(full),
    cacheControl: cacheControlFor(rel),
    phase: uploadPhase(rel),
  }
})

files.sort((a, b) => {
  const d = phaseRank(a.phase) - phaseRank(b.phase)
  if (d !== 0) return d
  const k = `${a.contentType}\0${a.cacheControl}`.localeCompare(
    `${b.contentType}\0${b.cacheControl}`
  )
  return k !== 0 ? k : a.rel.localeCompare(b.rel)
})

const awsConfigDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gnh-aws-cfg-'))
const awsConfigPath = path.join(awsConfigDir, 'config')
fs.writeFileSync(
  awsConfigPath,
  `[default]\nregion = ${region}\ns3 =\n  max_concurrent_requests = ${maxConcurrent}\n  max_queue_size = 1000\n`
)

const env = {
  ...process.env,
  AWS_ACCESS_KEY_ID: accessKey,
  AWS_SECRET_ACCESS_KEY: secretKey,
  AWS_DEFAULT_REGION: region,
  AWS_CONFIG_FILE: awsConfigPath,
  AWS_EC2_METADATA_DISABLED: 'true',
  AWS_PAGER: '',
}

function aws(args, { allowFail = false } = {}) {
  const bin = awsBin || 'aws'
  const res = spawnSync(bin, args, { env, encoding: 'utf8' })
  if (!allowFail && res.status !== 0) {
    const err = redact((res.stderr || res.stdout || res.error?.message || 'aws failed').trim())
    console.error('[yc-os-upload] FAIL', err.slice(0, 500))
    process.exit(res.status ?? 1)
  }
  return res
}

function headObject(rel) {
  const res = aws(
    [
      '--endpoint-url',
      endpoint,
      's3api',
      'head-object',
      '--bucket',
      bucket,
      '--key',
      rel,
    ],
    { allowFail: true }
  )
  if (res.status !== 0) return null
  try {
    return JSON.parse(res.stdout || '{}')
  } catch {
    return null
  }
}

function etagMatches(head, localMd5) {
  const raw = String(head?.ETag || '').replaceAll('"', '').trim().toLowerCase()
  // Multipart ETags contain '-' and are not plain MD5 — fall back to size-only then.
  if (!raw || raw.includes('-')) return null
  return raw === localMd5
}

/** Immutable assets: skip identical, fail on divergent content, upload missing. */
function filterAssetsWithGuard(assetFiles) {
  if (skipImmutableGuard || dryRun) {
    return { toUpload: assetFiles, skipped: [], conflicts: [] }
  }
  if (!awsBin) {
    console.error('[yc-os-upload] AWS CLI required for immutable guard')
    process.exit(1)
  }
  const toUpload = []
  const skipped = []
  const conflicts = []
  for (const item of assetFiles) {
    const head = headObject(item.rel)
    if (!head) {
      toUpload.push(item)
      continue
    }
    const remoteSize = Number(head.ContentLength)
    const localMd5 = md5File(item.full)
    const etagOk = etagMatches(head, localMd5)
    if (etagOk === true) {
      skipped.push(item.rel)
      continue
    }
    if (etagOk === false || remoteSize !== item.size) {
      conflicts.push({
        rel: item.rel,
        localSize: item.size,
        remoteSize,
        localMd5,
        remoteETag: head.ETag,
      })
      continue
    }
    // Multipart/unknown ETag with equal size: skip (cannot prove divergence without GET).
    skipped.push(item.rel)
  }
  return { toUpload, skipped, conflicts }
}

function stageBatch(items, stageRoot) {
  for (const item of items) {
    const dest = path.join(stageRoot, item.rel)
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.copyFileSync(item.full, dest)
  }
}

function uploadBatch(items, contentType, cacheControl, label) {
  if (items.length === 0) return 0
  console.log(
    `[yc-os-upload] batch ${label} files=${items.length} type=${contentType} cache=${cacheControl}`
  )
  if (dryRun) {
    for (const item of items) {
      console.log(`[yc-os-upload] DRY put ${item.rel}`)
    }
    return items.length
  }
  const stageRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'gnh-yc-batch-'))
  try {
    stageBatch(items, stageRoot)
    aws([
      '--endpoint-url',
      endpoint,
      's3',
      'cp',
      `${stageRoot}/`,
      `s3://${bucket}/`,
      '--recursive',
      '--only-show-errors',
      '--no-guess-mime-type',
      '--content-type',
      contentType,
      '--cache-control',
      cacheControl,
    ])
  } finally {
    fs.rmSync(stageRoot, { recursive: true, force: true })
  }
  return items.length
}

console.log('[yc-os-upload]', {
  bucket,
  endpoint,
  region,
  distDir,
  fileCount: files.length,
  dryRun,
  maxConcurrent,
  immutableGuard: !skipImmutableGuard && !dryRun,
  order: 'assets → other → deployment-info → index.html',
  mode: 'aws-cli-recursive-batches',
  credentialsPresent: Boolean(accessKey && secretKey),
})

const byPhase = { assets: [], other: [], meta: [], index: [] }
for (const f of files) byPhase[f.phase].push(f)

let uploaded = 0
let skipped = 0

// Phase A: assets with immutable guard, then MIME batches
{
  const { toUpload, skipped: skipList, conflicts } = filterAssetsWithGuard(byPhase.assets)
  if (conflicts.length) {
    console.error('[yc-os-upload] FAIL immutable asset content conflict (refusing overwrite):')
    for (const c of conflicts.slice(0, 20)) {
      console.error(
        `  ${c.rel} localSize=${c.localSize} remoteSize=${c.remoteSize} localMd5=${c.localMd5} remoteETag=${c.remoteETag}`
      )
    }
    process.exit(1)
  }
  skipped += skipList.length
  if (skipList.length) {
    console.log(`[yc-os-upload] immutable skip identical assets: ${skipList.length}`)
  }
  const groups = new Map()
  for (const item of toUpload) {
    const key = `${item.contentType}\0${item.cacheControl}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  }
  for (const [, group] of groups) {
    uploaded += uploadBatch(
      group,
      group[0].contentType,
      group[0].cacheControl,
      'assets'
    )
  }
}

// Phase B/C/D: other → meta → index (overwrite allowed)
for (const phase of ['other', 'meta', 'index']) {
  const groups = new Map()
  for (const item of byPhase[phase]) {
    const key = `${item.contentType}\0${item.cacheControl}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  }
  for (const [, group] of groups) {
    uploaded += uploadBatch(group, group[0].contentType, group[0].cacheControl, phase)
  }
}

try {
  fs.rmSync(awsConfigDir, { recursive: true, force: true })
} catch {
  /* ignore */
}

console.log('[yc-os-upload] DONE', {
  uploaded,
  skippedIdenticalAssets: skipped,
  mode: dryRun ? 'dry-run' : 'upload-no-delete-batches',
  maxConcurrent,
})
console.log('[yc-os-upload] website URL (typical):', `https://${bucket}.website.yandexcloud.net/`)
