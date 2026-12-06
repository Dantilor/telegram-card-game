import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { MINIAPP_PROD_API_ORIGIN, MINIAPP_PROD_BASE } from './miniapp-production-config.mjs'
import { MINIAPP_BUILD_NODE_ENV, withProductionBuildEnv } from './miniapp-build-mode.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
process.chdir(root)

function run(cmd, args, opts = {}) {
  console.log('>', [cmd, ...args].join(' '))
  const res = spawnSync(cmd, args, {
    stdio: 'inherit',
    // Avoid shell splitting on Windows paths with spaces (Program Files).
    shell: false,
    // NODE_ENV is forced last so no caller/terminal value can leak into children.
    ...opts,
    env: withProductionBuildEnv({ ...process.env, ...(opts.env || {}) }),
  })
  if (res.error) {
    console.error(res.error)
    process.exit(1)
  }
  if (res.status !== 0) process.exit(res.status ?? 1)
}

function runNpm(args) {
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  console.log('>', npmCmd, args.join(' '))
  const res = spawnSync(npmCmd, args, { stdio: 'inherit', shell: true, env: withProductionBuildEnv(process.env) })
  if (res.status !== 0) process.exit(res.status ?? 1)
}

// Terminal may have NODE_ENV=development; that makes Vite emit dev React (jsxDEV, DEV:true).
// Override for this process tree only (not the OS/user environment).
const inheritedNodeEnv = process.env.NODE_ENV
process.env.NODE_ENV = MINIAPP_BUILD_NODE_ENV
if (inheritedNodeEnv && inheritedNodeEnv !== MINIAPP_BUILD_NODE_ENV) {
  console.warn(`[build-miniapp-production] terminal NODE_ENV=${inheritedNodeEnv} overridden to ${MINIAPP_BUILD_NODE_ENV} for this build`)
}
console.log('[build-miniapp-production] NODE_ENV=' + process.env.NODE_ENV)
process.env.VITE_API_URL = MINIAPP_PROD_API_ORIGIN
process.env.VITE_API_BASE = MINIAPP_PROD_API_ORIGIN
process.env.VITE_API_BASE_URL = MINIAPP_PROD_API_ORIGIN
delete process.env.VITE_GNH_SHELL
delete process.env.VITE_GNH_METRIKA_ENABLED

run(process.execPath, ['scripts/check-miniapp-build-env.mjs', '--require-prod'])
run(process.execPath, [
  path.join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
  '-b',
  '--pretty',
  'false',
])
run(process.execPath, [
  path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'),
  'build',
  '--mode',
  'production',
  `--base=${MINIAPP_PROD_BASE}`,
])
// Keep the shell and its retry button usable even when the entry stylesheet stalls.
// Body stylesheets still apply before the following module renders the application.
const htmlPath = path.join(root, 'dist', 'index.html')
const generatedHtml = fs.readFileSync(htmlPath, 'utf8')
const entryCssTag = generatedHtml.match(/<link\b[^>]*rel="stylesheet"[^>]*href="\/assets\/index-[^"]+\.css"[^>]*>/)?.[0]
if (!entryCssTag || !generatedHtml.includes('</body>')) throw new Error('Cannot locate entry CSS or body in Mini App HTML')
const html = generatedHtml.replace(entryCssTag, '').replace('</body>', entryCssTag + '\n  </body>')
fs.writeFileSync(htmlPath, html)
run(process.execPath, ['scripts/check-miniapp-dist.mjs', 'dist'])

const js = (html.match(/assets\/(index-[^"']+\.js)/) || [])[1]
const css = (html.match(/assets\/(index-[^"']+\.css)/) || [])[1]
const jsBytes = js ? fs.statSync(path.join(root, 'dist', 'assets', js)).size : 0
const cssBytes = css ? fs.statSync(path.join(root, 'dist', 'assets', css)).size : 0
console.log('[build-miniapp-production] DONE', {
  api: MINIAPP_PROD_API_ORIGIN,
  base: MINIAPP_PROD_BASE,
  nodeEnv: process.env.NODE_ENV,
  entryJs: js,
  entryCss: css,
  jsBytes,
  cssBytes,
})
