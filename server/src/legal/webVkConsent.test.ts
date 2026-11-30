import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { DOCUMENT_CATALOG } from './constants.js'
import { activateDocuments, importDocuments } from './documents.js'
import { sha256Utf8 } from './hash.js'
import type { ParsedDocument, Queryable, TransactionRunner } from './types.js'
import { VK_CONSENT_STATEMENT, VK_CONSENT_UI_VERSION, recordWebVkConsent } from './webVkConsent.js'
import {
  METRIKA_CONSENT_STATEMENT,
  METRIKA_CONSENT_UI_VERSION,
  recordWebMetrikaConsent,
} from './webMetrikaConsent.js'
import { isLegalVersionAtLeast } from './versionCompare.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const serverRoot = path.resolve(here, '../..')

function readSql(rel: string): string {
  return fs.readFileSync(path.join(serverRoot, rel), 'utf8')
}

function privacyDoc(version = '2026-11-30.1'): ParsedDocument {
  const text = `FICTIONAL privacy ${version}\n`
  const catalog = DOCUMENT_CATALOG.privacy
  return {
    id: 'privacy',
    version,
    title: 'Privacy',
    kind: catalog.kind,
    scope: catalog.scope,
    documentDate: '2026-11-26',
    sha256: sha256Utf8(text),
    bodyMarkdown: text,
    blocks: [{ type: 'paragraph', text: text.trim() }],
    requiresIndividualDetails: catalog.individual,
  }
}

async function createHarness(privacyVersion = '2026-11-30.1') {
  const pg = new PGlite()
  await pg.exec(readSql('db/schema.sql'))
  await pg.exec(readSql('db/migrations/005_legal_documents.sql'))
  await pg.exec(readSql('db/migrations/012_web_sessions.sql'))
  await pg.exec(readSql('db/migrations/013_web_session_profile.sql'))
  await pg.exec(readSql('db/migrations/017_web_anonymous_accounts.sql'))
  await pg.exec(readSql('db/migrations/019_web_legal_subjects.sql'))

  const wrap = (client: { query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }> }): Queryable => ({
    query: async <T>(sql: string, params?: unknown[]) => {
      const result = await client.query(sql, params)
      return { rows: result.rows as T[] }
    },
  })
  const query = wrap(pg)
  const withTransaction: TransactionRunner = (fn) => pg.transaction(async (tx) => fn(wrap(tx)))
  const privacy = privacyDoc(privacyVersion)
  await importDocuments(withTransaction, [privacy])
  await activateDocuments(withTransaction, [privacy])
  return { query, withTransaction, close: () => pg.close() }
}

async function newAccount(h: Awaited<ReturnType<typeof createHarness>>): Promise<string> {
  const account = await h.query.query<{ id: string }>(`INSERT INTO web_accounts DEFAULT VALUES RETURNING id`)
  return String(account.rows[0]!.id)
}

async function count(h: Awaited<ReturnType<typeof createHarness>>, table: string, id: string): Promise<string | undefined> {
  const r = await h.query.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM ${table} WHERE subject_web_account_id = $1::uuid`,
    [id]
  )
  return r.rows[0]?.n
}

test('legal edition comparison is chronological and strict about format', () => {
  assert.equal(isLegalVersionAtLeast('2026-11-30.1', '2026-11-30.1'), true)
  assert.equal(isLegalVersionAtLeast('2026-11-30.2', '2026-11-30.1'), true)
  assert.equal(isLegalVersionAtLeast('2026-12-01.1', '2026-11-30.9'), true)
  assert.equal(isLegalVersionAtLeast('2026-11-26.2', '2026-11-30.1'), false)
  assert.equal(isLegalVersionAtLeast('2026-11-30.1', '2026-11-30.2'), false)
  assert.equal(isLegalVersionAtLeast('garbage', '2026-11-30.1'), false)
})

test('web vk grant writes evidence on channel vk_pixel, then withdraw stops it', async () => {
  const h = await createHarness('2026-11-30.1')
  try {
    const webAccountId = await newAccount(h)
    const granted = await recordWebVkConsent(h.withTransaction, webAccountId, {
      action: 'grant',
      requestId: 'gnhvk_grant_00001',
      consentUiVersion: VK_CONSENT_UI_VERSION,
      statement: VK_CONSENT_STATEMENT,
    })
    assert.equal(granted.state, 'granted')
    assert.equal(granted.active, true)
    assert.equal(granted.channel, 'vk_pixel')
    assert.equal(granted.version, '2026-11-30.1')
    assert.equal(granted.action, 'grant_vk')

    const replay = await recordWebVkConsent(h.withTransaction, webAccountId, {
      action: 'grant',
      requestId: 'gnhvk_grant_00001',
      consentUiVersion: VK_CONSENT_UI_VERSION,
      statement: VK_CONSENT_STATEMENT,
    })
    assert.equal(replay.idempotent, true)
    assert.equal(await count(h, 'web_legal_evidence', webAccountId), '1')

    const withdrawn = await recordWebVkConsent(h.withTransaction, webAccountId, {
      action: 'withdraw',
      requestId: 'gnhvk_withdraw_001',
      consentUiVersion: VK_CONSENT_UI_VERSION,
    })
    assert.equal(withdrawn.state, 'withdrawn')
    assert.equal(withdrawn.active, false)
  } finally {
    await h.close()
  }
})

test('web vk grant is rejected until the VK-aware privacy edition is active (no evidence, no preference)', async () => {
  for (const old of ['2026-10-20.1', '2026-11-26.2']) {
    const h = await createHarness(old)
    try {
      const webAccountId = await newAccount(h)
      await assert.rejects(
        () =>
          recordWebVkConsent(h.withTransaction, webAccountId, {
            action: 'grant',
            requestId: `gnhvk_old_${old.replace(/\D/g, '')}`,
            consentUiVersion: VK_CONSENT_UI_VERSION,
            statement: VK_CONSENT_STATEMENT,
          }),
        (err: unknown) => (err as { code?: string }).code === 'privacy_not_active'
      )
      assert.equal(await count(h, 'web_legal_preferences', webAccountId), '0')
      assert.equal(await count(h, 'web_legal_evidence', webAccountId), '0')
    } finally {
      await h.close()
    }
  }
})

test('web vk grant rejects a wrong statement and a Yandex statement', async () => {
  const h = await createHarness('2026-11-30.1')
  try {
    const webAccountId = await newAccount(h)
    for (const [i, statement] of ['wrong', METRIKA_CONSENT_STATEMENT].entries()) {
      await assert.rejects(
        () =>
          recordWebVkConsent(h.withTransaction, webAccountId, {
            action: 'grant',
            requestId: `gnhvk_bad_stmt_${i}`,
            consentUiVersion: VK_CONSENT_UI_VERSION,
            statement,
          }),
        (err: unknown) => (err as { code?: string }).code === 'statement_mismatch'
      )
    }
    assert.equal(await count(h, 'web_legal_preferences', webAccountId), '0')
  } finally {
    await h.close()
  }
})

test('vk and yandex consents are independent rows; each changes without touching the other', async () => {
  const h = await createHarness('2026-11-30.1')
  try {
    const webAccountId = await newAccount(h)
    // Yandex granted, VK declined.
    await recordWebMetrikaConsent(h.withTransaction, webAccountId, {
      action: 'grant',
      requestId: 'gnhmetrika_both_001',
      consentUiVersion: METRIKA_CONSENT_UI_VERSION,
      statement: METRIKA_CONSENT_STATEMENT,
    })
    await recordWebVkConsent(h.withTransaction, webAccountId, {
      action: 'decline',
      requestId: 'gnhvk_both_000001',
      consentUiVersion: VK_CONSENT_UI_VERSION,
    })
    const rows = await h.query.query<{ channel: string; state: string }>(
      `SELECT channel, state FROM web_legal_preferences WHERE subject_web_account_id = $1::uuid ORDER BY channel`,
      [webAccountId]
    )
    assert.deepEqual(rows.rows, [
      { channel: 'vk_pixel', state: 'declined' },
      { channel: 'yandex_metrika', state: 'granted' },
    ])
    // Yandex withdrawn; VK later granted.
    await recordWebMetrikaConsent(h.withTransaction, webAccountId, {
      action: 'withdraw',
      requestId: 'gnhmetrika_both_002',
      consentUiVersion: METRIKA_CONSENT_UI_VERSION,
    })
    await recordWebVkConsent(h.withTransaction, webAccountId, {
      action: 'grant',
      requestId: 'gnhvk_both_000002',
      consentUiVersion: VK_CONSENT_UI_VERSION,
      statement: VK_CONSENT_STATEMENT,
    })
    const after = await h.query.query<{ channel: string; state: string }>(
      `SELECT channel, state FROM web_legal_preferences WHERE subject_web_account_id = $1::uuid ORDER BY channel`,
      [webAccountId]
    )
    assert.deepEqual(after.rows, [
      { channel: 'vk_pixel', state: 'granted' },
      { channel: 'yandex_metrika', state: 'withdrawn' },
    ])
  } finally {
    await h.close()
  }
})

test('yandex metrika consent keeps working after the newer VK-aware privacy edition is published', async () => {
  const h = await createHarness('2026-11-30.1')
  try {
    const webAccountId = await newAccount(h)
    const granted = await recordWebMetrikaConsent(h.withTransaction, webAccountId, {
      action: 'grant',
      requestId: 'gnhmetrika_newpriv_1',
      consentUiVersion: METRIKA_CONSENT_UI_VERSION,
      statement: METRIKA_CONSENT_STATEMENT,
    })
    assert.equal(granted.state, 'granted')
    assert.equal(granted.channel, 'yandex_metrika')
    assert.equal(granted.version, '2026-11-30.1')
  } finally {
    await h.close()
  }
})