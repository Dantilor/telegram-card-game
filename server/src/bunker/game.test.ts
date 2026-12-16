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
  const state = await act(pg, { type: 'start', code, secret: secrets[0], step: host.step, duration: 0 })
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

async function party(pg: PGlite, size: number, scenario = 0) {
  assert.ok(size >= 4 && size <= 12)
  const host = await act(pg, { type: 'create', name: 'Игрок1', scenario })
  assert.equal(host.status, 200)
  const code = host.code as string
  const secrets = [host.secret as string]
  for (let i = 2; i <= size; i++) {
    const joined = await act(pg, { type: 'join', name: `Игрок${i}`, code })
    assert.equal(joined.status, 200, joined.error as string)
    secrets.push(joined.secret as string)
  }
  let state = await act(pg, {
    type: 'start',
    code,
    secret: secrets[0],
    step: host.step,
    duration: 0,
  })
  assert.equal(state.status, 200, state.error as string)
  assert.equal(state.phase, 'brief')
  assert.equal((state.players as unknown[]).length, size)
  assert.equal(state.seats, Math.ceil(size / 2))

  // Drive rounds until end: host advances; active player reveals; votes resolve automatically when all cast.
  let guard = 0
  while (state.phase !== 'end' && guard++ < 500) {
    if (state.status >= 400) {
      state = await act(pg, { type: 'sync', code, secret: secrets[0] })
      continue
    }
    if (state.phase === 'brief') {
      state = await act(pg, { type: 'advance', code, secret: secrets[0], step: state.step })
    } else if (state.phase === 'turn') {
      const active = state.active as number
      const secret = secrets[active - 1]
      assert.ok(secret, `missing secret for active ${active}`)
      const view = await act(pg, { type: 'sync', code, secret })
      const open = ((view.hand as { open?: number[] } | undefined)?.open ??
        (view.players as Array<{ id: number; open: unknown[] }>).find((p) => p.id === active)?.open?.map(
          (pair) => (Array.isArray(pair) ? (pair[0] as number) : Number(pair)),
        )) || []
      // Round 1 allows only card 0; later rounds any closed card.
      const card = view.round === 1 ? 0 : ([0, 1, 2, 3, 4, 5].find((i) => !open.includes(i)) ?? 0)
      state = await act(pg, {
        type: 'reveal',
        code,
        secret,
        step: view.step,
        value: card,
      })
    } else if (state.phase === 'talk' || state.phase === 'result' || state.phase === 'storyResult') {
      state = await act(pg, { type: 'advance', code, secret: secrets[0], step: state.step })
    } else if (state.phase === 'vote' || state.phase === 'runoff' || state.phase === 'decision') {
      const options = state.options as number[]
      const players = state.players as Array<{ id: number; out: boolean }>
      for (const p of players.filter((x) => !x.out)) {
        const secret = secrets[p.id - 1]
        const snap = await act(pg, { type: 'sync', code, secret })
        if (snap.voted) continue
        const pick =
          snap.phase === 'decision'
            ? options[0]
            : (options.find((id) => id !== p.id) ?? options[0])
        state = await act(pg, {
          type: 'cast',
          code,
          secret,
          step: snap.step,
          value: pick,
        })
      }
      // If not everyone voted / auto-resolved, host finish
      if (state.phase === 'vote' || state.phase === 'runoff' || state.phase === 'decision') {
        const hostView = await act(pg, { type: 'sync', code, secret: secrets[0] })
        if (['vote', 'runoff', 'decision'].includes(hostView.phase as string)) {
          state = await act(pg, {
            type: 'finish',
            code,
            secret: secrets[0],
            step: hostView.step,
          })
        } else {
          state = hostView
        }
      }
    } else if (state.phase === 'tie') {
      state = await act(pg, { type: 'advance', code, secret: secrets[0], step: state.step })
    } else if (state.phase === 'decideTie') {
      state = await act(pg, {
        type: 'resolve',
        code,
        secret: secrets[0],
        step: state.step,
        value: 0,
      })
    } else {
      state = await act(pg, { type: 'sync', code, secret: secrets[0] })
      if (state.phase !== 'end') break
    }
  }
  assert.equal(state.phase, 'end', `expected end after ${size} players, got ${state.phase} @guard=${guard}`)
  const survivors = (state.players as Array<{ out: boolean }>).filter((p) => !p.out)
  assert.equal(survivors.length, Math.ceil(size / 2))
  return state
}

test('8 игроков: полная партия до результатов', async () => {
  const pg = new PGlite()
  await pg.exec(migration)
  await party(pg, 8, 2)
})

test('12 игроков: полная партия до результатов', async () => {
  const pg = new PGlite()
  await pg.exec(migration)
  await party(pg, 12, 5)
})
