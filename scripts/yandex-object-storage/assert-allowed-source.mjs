#!/usr/bin/env node
/**
 * Refuse builds/publishes unless:
 * - DEPLOY_GATE=branch and GITHUB_REF / DEPLOY_BRANCH is prod/miniapp, or
 * - SOURCE_COMMIT is on the production SHA allow-list (workflow_dispatch).
 */
import {
  MINIAPP_PROD_ALLOWED_SOURCE_SHAS,
  MINIAPP_PROD_DEPLOY_BRANCH,
  isAllowedMiniappSourceSha,
  isMiniappProdDeployBranch,
} from '../miniapp-production-config.mjs'

const gate = String(process.env.DEPLOY_GATE || 'allow-list').trim().toLowerCase()
const branch = String(
  process.env.DEPLOY_BRANCH || process.env.GITHUB_REF_NAME || process.env.GITHUB_REF || ''
).trim()

if (gate === 'branch') {
  if (!isMiniappProdDeployBranch(branch)) {
    console.error('[yc-os-source] REFUSED deploy branch=', branch || '(empty)')
    console.error('[yc-os-source] required=', MINIAPP_PROD_DEPLOY_BRANCH)
    process.exit(1)
  }
  const source = String(process.env.SOURCE_COMMIT || process.argv[2] || '').trim()
  console.log('[yc-os-source] OK branch-gate', MINIAPP_PROD_DEPLOY_BRANCH, 'source=', source || '(unset)')
  process.exit(0)
}

const source = String(process.env.SOURCE_COMMIT || process.argv[2] || '').trim()
if (!isAllowedMiniappSourceSha(source)) {
  console.error('[yc-os-source] REFUSED source_commit=', source || '(empty)')
  console.error('[yc-os-source] allow-list=', MINIAPP_PROD_ALLOWED_SOURCE_SHAS.join(', '))
  console.error(
    '[yc-os-source] tip: push to',
    MINIAPP_PROD_DEPLOY_BRANCH,
    'for branch-gated auto-deploy, or pass an allow-listed SHA'
  )
  process.exit(1)
}
console.log('[yc-os-source] OK allow-list', source)
