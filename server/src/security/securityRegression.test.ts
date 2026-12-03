/**
 * Security regression suite — critical Premium / auth / admin / payment gates.
 * Uses synthetic fixtures only. Does not touch production DB.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createHash, timingSafeEqual } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  evaluateYookassaWebhookAuth,
  isYookassaNotificationIp,
  yookassaWebhookIpCheckEnabled,
} from '../payments/yookassaWebhookSecurity.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8')

describe('security regression: Premium grant surface inventory', () => {
  it('create payment takes planId only — client amount/isPremium are not read for pricing', () => {
    const src = read('src/routes/yookassa.ts')
    assert.match(src, /const planId = req\.body\?\.planId/)
    assert.match(src, /getActivePlanById\(planId/)
    assert.doesNotMatch(src, /req\.body\?\.(amount|price|isPremium|premiumUntil|role)/)
    // Price must come from catalog plan, not request body.
    assert.match(src, /plan\.price_rub|amount.*plan/)
  })

  it('webhook grants only after YooKassa API verification of succeeded', () => {
    const src = read('src/routes/yookassa.ts')
    assert.match(src, /Never grant from unverified webhook body alone/)
    assert.match(src, /API did not confirm succeeded/)
    assert.match(src, /premium_granted_at IS NULL/)
  })

  it('confirm rejects foreign WEB payments (owner mismatch)', () => {
    const src = read('src/routes/yookassa.ts')
    assert.match(src, /payment_owner_mismatch/)
    assert.match(src, /web_account_id !== auth\.webAccountId/)
  })

  it('admin grant/revoke require ADMIN_TOKEN middleware', () => {
    const src = read('src/routes/admin.ts')
    assert.match(src, /router\.use\(requireAdmin\)/)
    assert.match(src, /ADMIN_TOKEN not configured/)
    assert.match(src, /token !== expectedToken/)
  })

  it('resolveAuth never trusts client telegram_id / web_account_id body fields', () => {
    const src = read('src/auth/resolveAuth.ts')
    assert.match(src, /never trusted|Client-supplied telegram_id/i)
    assert.doesNotMatch(src, /req\.body\?\.(telegram_id|telegramId|web_account_id|webAccountId)/)
  })

  it('dev login and telegram-link mock are production-gated in source', () => {
    const src = read('src/routes/webAuth.ts')
    assert.match(src, /devLoginEnabled|WEB_DEV_LOGIN_ENABLED/)
    assert.match(src, /WEB_TELEGRAM_LINK_ECHO/)
    assert.match(src, /NODE_ENV.*production|GNH_PRODUCTION|production/)
  })
})

describe('security regression: YooKassa webhook authenticity helpers', () => {
  it('standard webhook without Authorization is accepted when REQUIRE_SECRET is off (API verify path)', () => {
    const d = evaluateYookassaWebhookAuth({ headers: {} }, { YOOKASSA_WEBHOOK_REQUIRE_SECRET: '0' })
    assert.equal(d.ok, true)
    if (d.ok) assert.equal(d.mode, 'api_verify')
  })

  it('REQUIRE_SECRET=1 rejects missing Bearer', () => {
    const d = evaluateYookassaWebhookAuth(
      { headers: {} },
      { YOOKASSA_WEBHOOK_REQUIRE_SECRET: '1', YOOKASSA_WEBHOOK_SECRET: 'test-secret' }
    )
    assert.equal(d.ok, false)
  })

  it('official YooKassa IPs are recognized; IP check is opt-in', () => {
    assert.equal(isYookassaNotificationIp('185.71.76.1'), true)
    assert.equal(isYookassaNotificationIp('8.8.8.8'), false)
    assert.equal(yookassaWebhookIpCheckEnabled({ YOOKASSA_WEBHOOK_IP_CHECK: '0' }), false)
    assert.equal(yookassaWebhookIpCheckEnabled({ YOOKASSA_WEBHOOK_IP_CHECK: '1' }), true)
  })
})

describe('security regression: known hardening gaps (documented, must not regress worse)', () => {
  it('unauthenticated /api/debug/db and /api/debug/ping still exist (High finding — gate or remove)', () => {
    const src = read('src/api.ts')
    assert.match(src, /\/debug\/ping/)
    assert.match(src, /\/debug\/db/)
    assert.match(src, /no initData needed/)
  })

  it('admin token compare is not timing-safe today (Medium finding)', () => {
    const src = read('src/routes/admin.ts')
    assert.match(src, /token !== expectedToken/)
    assert.equal(src.includes('timingSafeEqual'), false)
  })

  it('CSRF may fall back to cookie value in resolveAuth (Medium defense-in-depth)', () => {
    const src = read('src/auth/resolveAuth.ts')
    assert.match(src, /fromCookie|CSRF_COOKIE|gnh_csrf/)
    assert.match(src, /readCsrfToken/)
  })
})

describe('security regression: synthetic token hygiene', () => {
  it('timingSafeEqual works for equal buffers of same length (preferred pattern)', () => {
    const a = createHash('sha256').update('admin-token-example').digest()
    const b = createHash('sha256').update('admin-token-example').digest()
    assert.equal(timingSafeEqual(a, b), true)
  })
})