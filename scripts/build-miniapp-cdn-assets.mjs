#!/usr/bin/env node
/**
 * Local/test Mini App production build with hashed assets on Selectel CDN.
 * HTML shell remains for Timeweb origin (a2cc). Does not publish.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  MINIAPP_ASSET_CDN_ORIGIN,
  MINIAPP_PROD_API_ORIGIN,
  MINIAPP_PROD_BASE,
} from './miniapp-production-config.mjs'
import { MINIAPP_BUILD_NODE_ENV, withProductionBuildEnv } from './miniapp-build-mode.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(root)

const assetCdn = String(process.env.VITE_MINIAPP_ASSET_CDN || MINIAPP_ASSET_CDN_ORIGIN)
  .trim()
  .replace(/\/$/, '')

function run(cmd, args, opts = {}) {
  console.log('>', [cmd, ...args].join(' '))
  const res = spawnSync(cmd, args, {
    stdio: 'inherit',
    shell: false,
    ...opts,
    env: withProductionBuildEnv({ ...process.env, ...(opts.env || {}) }),
  })
  if (res.error) {
    console.error(res.error)
    process.exit(1)
  }
  if (res.status !== 0) process.exit(res.status ?? 1)
}

const inheritedNodeEnv = process.env.NODE_ENV
process.env.NODE_ENV = MINIAPP_BUILD_NODE_ENV
if (inheritedNodeEnv && inheritedNodeEnv !== MINIAPP_BUILD_NODE_ENV) {
  console.warn(
    `[build-miniapp-cdn-assets] terminal NODE_ENV=${inheritedNodeEnv} overridden to ${MINIAPP_BUILD_NODE_ENV}`,
  )
}
process.env.VITE_API_URL = MINIAPP_PROD_API_ORIGIN
process.env.VITE_API_BASE = MINIAPP_PROD_API_ORIGIN
process.env.VITE_API_BASE_URL = MINIAPP_PROD_API_ORIGIN
process.env.VITE_MINIAPP_ASSET_CDN = assetCdn
delete process.env.VITE_GNH_SHELL
delete process.env.VITE_GNH_METRIKA_ENABLED

console.log('[build-miniapp-cdn-assets] NODE_ENV=' + process.env.NODE_ENV)
console.log('[build-miniapp-cdn-assets] ASSET_CDN=' + assetCdn)

run(process.execPath, ['scripts/check-miniapp-build-env.mjs', '--require-prod'])
run(process.execPath, [
  path.join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
  '-b',
  '--pretty',
  'false',
])
// Absolute CDN base so CSS url(), public assets, modulepreload, and legacy
// chunks resolve on Selectel. App document still served from Timeweb a2cc.
const cdnBase = `${assetCdn}/`
run(process.execPath, [
  path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'),
  'build',
  '--mode',
  'production',
  `--base=${cdnBase}`,
])
run(process.execPath, ['scripts/patch-miniapp-cdn-html.mjs', 'dist'])
run(process.execPath, ['scripts/check-miniapp-dist.mjs', 'dist', '--allow-asset-cdn'])

const html = fs.readFileSync(path.join(root, 'dist', 'index.html'), 'utf8')
const js = (html.match(/assets\/(index-[^"'`]+\.js)/) || [])[1]
const css = (html.match(/assets\/(index-[^"']+\.css)/) || [])[1]
console.log('[build-miniapp-cdn-assets] DONE', {
  api: MINIAPP_PROD_API_ORIGIN,
  documentBase: MINIAPP_PROD_BASE,
  viteAssetBase: cdnBase,
  assetCdn,
  entryJs: js,
  entryCss: css,
  appOriginHint: 'https://dantilor-telegram-card-game-a2cc.twc1.net/',
})
