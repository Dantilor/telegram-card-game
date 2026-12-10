#!/usr/bin/env node
/**
 * Parallel upload to Yandex OS (no delete). Phases:
 * 1) assets/  2) other  3) deployment-info.json  4) index.html
 * Env: same as upload-miniapp-dist.mjs + CONCURRENCY (default 12)
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

function loadCredsFile(filePath) {
  if (!filePath) return {}
  const out = {}
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const t = line.trim()
    if (!t || t.startsWith('#') || !t.includes('=')) continue
    const i = t.indexOf('=')
    let v = t.slice(i + 1).trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
    out[t.slice(0, i).trim()] = v
  }
  return out
}

function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase()
  const map = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.map': 'application/json',
    '.txt': 'text/plain; charset=utf-8',
    '.webmanifest': 'application/manifest+json',
  }
  return map[ext] || 'application/octet-stream'
}

function cacheControlFor(rel) {
  const base = path.posix.basename(rel)
  if (base === 'index.html' || base === 'deployment-info.json' || base === '.nojekyll') {
    return 'no-cache, no-store, must-revalidate'
  }
  if (rel.startsWith('assets/')) return 'public, max-age=31536000, immutable'
  if (base === 'telegram-web-app.js') return 'public, max-age=86400'
  return 'public, max-age=3600'
}

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    if (name === '.DS_Store') continue
    const full = path.join(dir, name)
    if (fs.statSync(full).isDirectory()) walk(full, acc)
    else acc.push(full)
  }
  return acc
}

function resolveAwsBin() {
  for (const c of ['/opt/homebrew/bin/aws', '/usr/local/bin/aws', `${process.env.HOME}/.local/bin/aws`]) {
    if (c && fs.existsSync(c)) return c
  }
  return 'aws'
}

function cpOne({ awsBin, endpoint, bucket, full, rel, accessKey, secretKey, region }) {
  return new Promise((resolve, reject) => {
    const args = [
      '--endpoint-url', endpoint,
      's3', 'cp', full, `s3://${bucket}/${rel}`,
      '--no-guess-mime-type',
      '--content-type', contentTypeFor(full),
      '--cache-control', cacheControlFor(rel),
    ]
    const child = spawn(awsBin, args, {
      env: {
        ...process.env,
        AWS_ACCESS_KEY_ID: accessKey,
        AWS_SECRET_ACCESS_KEY: secretKey,
        AWS_DEFAULT_REGION: region,
        AWS_EC2_METADATA_DISABLED: 'true',
      },
      stdio: ['ignore', 'ignore', 'pipe'],
    })
    let err = ''
    child.stderr.on('data', (d) => { err += d.toString() })
    child.on('close', (code) => {
      if (code === 0) resolve(rel)
      else reject(new Error(`${rel}: ${(err || 'aws failed').replaceAll(accessKey, '[REDACTED]').replaceAll(secretKey, '[REDACTED]').slice(0, 300)}`))
    })
  })
}

async function mapPool(items, concurrency, fn) {
  let i = 0
  let done = 0
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++
      await fn(items[idx], idx)
      done += 1
      if (done % 50 === 0 || done === items.length) {
        console.log(`[yc-os-parallel] progress ${done}/${items.length}`)
      }
    }
  })
  await Promise.all(workers)
}

async function main() {
  const distDir = path.resolve(root, process.env.DIST_DIR || 'dist')
  const bucket = String(process.env.YC_S3_BUCKET || 'gamenight-miniapp-test').trim()
  const endpoint = String(process.env.YC_S3_ENDPOINT || 'https://storage.yandexcloud.net').replace(/\/$/, '')
  const region = String(process.env.YC_S3_REGION || 'ru-central1').trim()
  const concurrency = Number(process.env.CONCURRENCY || 12)
  const fileCreds = loadCredsFile(process.env.YC_S3_CREDS_FILE || '')
  const accessKey = process.env.YC_S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID || fileCreds.YC_S3_ACCESS_KEY_ID || fileCreds.AWS_ACCESS_KEY_ID || ''
  const secretKey = process.env.YC_S3_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY || fileCreds.YC_S3_SECRET_ACCESS_KEY || fileCreds.AWS_SECRET_ACCESS_KEY || ''
  if (!accessKey || !secretKey) {
    console.error('[yc-os-parallel] missing credentials')
    process.exit(1)
  }
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    console.error('[yc-os-parallel] missing dist/index.html')
    process.exit(1)
  }
  const awsBin = resolveAwsBin()
  const all = walk(distDir).map((full) => ({
    full,
    rel: path.relative(distDir, full).split(path.sep).join('/'),
  }))
  const assets = all.filter((x) => x.rel.startsWith('assets/'))
  const shell = all.filter((x) => x.rel === 'index.html')
  const info = all.filter((x) => x.rel === 'deployment-info.json')
  const other = all.filter((x) => !x.rel.startsWith('assets/') && x.rel !== 'index.html' && x.rel !== 'deployment-info.json')

  console.log('[yc-os-parallel]', {
    bucket,
    concurrency,
    counts: { assets: assets.length, other: other.length, info: info.length, shell: shell.length, total: all.length },
    credentialsPresent: true,
  })

  const opts = { awsBin, endpoint, bucket, accessKey, secretKey, region }
  const runPhase = async (name, items) => {
    console.log(`[yc-os-parallel] phase ${name} (${items.length})`)
    await mapPool(items, concurrency, (item) => cpOne({ ...opts, ...item }))
  }

  await runPhase('assets', assets)
  await runPhase('other', other)
  await runPhase('deployment-info', info)
  await runPhase('index.html', shell)
  console.log('[yc-os-parallel] DONE', { uploaded: all.length, mode: 'upload-no-delete-parallel' })
  console.log('[yc-os-parallel] website URL:', `https://${bucket}.website.yandexcloud.net/`)
}

main().catch((e) => {
  console.error('[yc-os-parallel] FAIL', String(e.message || e).slice(0, 400))
  process.exit(1)
})
