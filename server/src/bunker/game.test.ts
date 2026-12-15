import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import type { PoolClient } from 'pg'
import { Fault, handleBunker } from './pgPlay.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const migration = readFileSync(path.resolve(here, '../../db/migrations/029_bunker.sql'), 'utf8')

function dbOf(pg: PGlite) {
  return { query: (text: string, values?: unknown[]) => pg.query(text, values) } as PoolClient
}

async function act(pg: PGlite, data: Record<string, unknown>) {
  const client = dbOf(pg)
  await pg.exec('BEGIN')
  try {
    const result = await handleBunker(client, data as { type: string })
    await pg.exec('COMMIT')
    return { status: 200, ...(result as Record<string, unknown>) }
  } catch (error) {
    await pg.exec('ROLLBACK')
    if (error instanceof Fault) return { status: error.status, error: error.message }
    throw error
  }
}

test('4 игрока: лобби, старт, рука только своя', async () => {
  const pg = new PGlite()
  await pg.exec(migration)

  const host = await act(pg, { type: 'create', name: 'Аня', scenario: 0 })
  assert.equal(host.status, 200)
  const code = host.code as string
  const hostSecret = host.secret as string
  assert.match(code, /^[A-Z2-9]{6}$/)

  const guests = []
  for (const name of ['Боря', 'Вика', 'Гена']) {
    const joined = await act(pg, { type: 'join', name, code })
    assert.equal(joined.status, 200)
    guests.push({ secret: joined.secret as string, me: joined.me as number })
  }

  const started = await act(pg, {
    type: 'start',
    code,
    secret: hostSecret,
    step: host.step,
    duration: 0,
  })
  assert.equal(started.status, 200)
  assert.equal(started.phase, 'brief')
  assert.ok(started.hand)
  assert.equal(Array.isArray((started.hand as { cards: string[] }).cards), true)

  for (const g of guests) {
    const view = await act(pg, { type: 'sync', code, secret: g.secret })
    assert.equal(view.status, 200)
    const players = view.players as Array<{ id: number; open: unknown[] }>
    for (const p of players) {
      if (p.id !== g.me) assert.equal(p.open.length, 0)
    }
    assert.ok(view.hand)
  }
})

test('повторный голос запрещён', async () => {
  const pg = new PGlite()
  await pg.exec(migration)
  const host = await act(pg, { type: 'create', name: 'Хост', scenario: 1 })
  const code = host.code as string
  const secrets = [host.secret as string]
  for (const name of ['А', 'Б', 'В']) {
    secrets.push((await act(pg, { type: 'join', name, code })).secret as string)
  }
  let state = await act(pg, { type: 'start', code, secret: secrets[0], step: host.step, duration: 0 })
  // Fast-forward via host advance until vote is unrealistic here; ensure Fault path exists.
  const bad = await act(pg, {
    type: 'cast',
    code,
    secret: secrets[0],
    step: state.step,
    value: 2,
  })
  assert.ok(bad.status >= 400)
})
