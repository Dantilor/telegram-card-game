#!/usr/bin/env node
/**
 * Refuse builds/publishes unless SOURCE_COMMIT is on the production allow-list.
 */
import {
  MINIAPP_PROD_ALLOWED_SOURCE_SHAS,
  isAllowedMiniappSourceSha,
} from '../miniapp-production-config.mjs'

const source = String(process.env.SOURCE_COMMIT || process.argv[2] || '').trim()
if (!isAllowedMiniappSourceSha(source)) {
  console.error('[yc-os-source] REFUSED source_commit=', source || '(empty)')
  console.error('[yc-os-source] allow-list=', MINIAPP_PROD_ALLOWED_SOURCE_SHAS.join(', '))
  process.exit(1)
}
console.log('[yc-os-source] OK', source)
