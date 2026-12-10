#!/usr/bin/env node
/**
 * Download live production index.html + deployment-info.json for rollback artifacts.
 * Read-only against the website; does not mutate the bucket.
 */
import fs from 'node:fs'
import path from 'node:path'
import { MINIAPP_PROD_STATIC_URL } from '../miniapp-production-config.mjs'

const website = String(process.env.MINIAPP_WEBSITE_URL || MINIAPP_PROD_STATIC_URL).replace(/\/?$/, '/')
const outDir = path.resolve(process.argv[2] || 'rollback-shell')

async function get(url) {
  const res = await fetch(url, {
    redirect: 'follow',
    headers: { 'User-Agent': 'gnh-yc-os-snapshot/1.0', Accept: '*/*' },
  })
  const buf = Buffer.from(await res.arrayBuffer())
  return { ok: res.ok, status: res.status, buf, contentType: res.headers.get('content-type') }
}

fs.mkdirSync(outDir, { recursive: true })

const html = await get(website)
if (!html.ok) {
  console.error('[yc-os-snapshot] FAIL index.html HTTP', html.status)
  process.exit(1)
}
fs.writeFileSync(path.join(outDir, 'index.html'), html.buf)

let infoStatus = 0
try {
  const info = await get(new URL('deployment-info.json', website).href)
  infoStatus = info.status
  if (info.ok) {
    fs.writeFileSync(path.join(outDir, 'deployment-info.json'), info.buf)
  }
} catch (err) {
  console.warn('[yc-os-snapshot] deployment-info.json skip:', err instanceof Error ? err.message : err)
}

const meta = {
  website,
  captured_at: new Date().toISOString(),
  index_bytes: html.buf.length,
  deployment_info_status: infoStatus,
}
fs.writeFileSync(path.join(outDir, 'snapshot-meta.json'), `${JSON.stringify(meta, null, 2)}\n`)
console.log('[yc-os-snapshot] OK', meta)
