#!/usr/bin/env node
/**
 * Deprecated entrypoint — use upload-miniapp-dist.mjs.
 *
 * Parallelism is now native AWS CLI recursive batches
 * (s3.max_concurrent_requests) inside upload-miniapp-dist.mjs.
 * This file remains so older docs/commands keep working.
 */
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const target = path.join(path.dirname(fileURLToPath(import.meta.url)), 'upload-miniapp-dist.mjs')
console.warn(
  '[yc-os-parallel] deprecated: forwarding to upload-miniapp-dist.mjs (AWS CLI recursive batches)'
)
const res = spawnSync(process.execPath, [target, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: process.env,
})
process.exit(res.status ?? 1)
