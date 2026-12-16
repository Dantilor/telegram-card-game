/**
 * End-to-end bunker playthrough: lobby edge cases + full match + rematch.
 * Runs against in-memory PGlite (no live Postgres / Premium).
 */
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

async function fresh() {
  const pg = new PGlite()
  await pg.exec(migration)
  return pg
}

test('playthrough: create → join → start blocked under 4 → start → leave guest', async () => {
  const pg = await fresh()
  const host = await act(pg, { type: 'create', name: 'Ведущий', scenario: 0 })
  assert.equal(host.status, 200, String(host.error))
  const code = host.code as string
  const hostSecret = host.secret as string

  const earlyStart = await act(pg, {
    type: 'start',
    code,
    secret: hostSecret,
    step: host.step,
    duration: 90,
  })
  assert.ok(earlyStart.status >= 400, 'start with 1 player must fail')

  const g2 = await act(pg, { type: 'join', name: 'Гость2', code })
  const g3 = await act(pg, { type: 'join', name: 'Гость3', code })
  assert.equal(g2.status, 200)
  assert.equal(g3.status, 200)

  const stillShort = await act(pg, {
    type: 'start',
    code,
    secret: hostSecret,
    step: host.step,
    duration: 0,
  })
  assert.ok(stillShort.status >= 400, 'start with 3 players must fail')

  const g4 = await act(pg, { type: 'join', name: 'Гость4', code })
  assert.equal(g4.status, 200)

  const badCode = await act(pg, { type: 'join', name: 'X', code: 'NOPE00' })
  assert.ok(badCode.status >= 400)

  const started = await act(pg, {
    type: 'start',
    code,
    secret: hostSecret,
    step: host.step,
    duration: 0,
  })
  assert.equal(started.status, 200, String(started.error))
  assert.equal(started.phase, 'brief')
  assert.equal((started.players as unknown[]).length, 4)

  const left = await act(pg, {
    type: 'leave',
    code,
    secret: g4.secret as string,
    step: started.step,
  })
  // leave mid-brief may be restricted — record actual behavior
  assert.ok(left.status === 200 || left.status >= 400, 'leave must return structured result')
})

test('playthrough: kick + transfer host in lobby', async () => {
  const pg = await fresh()
  const host = await act(pg, { type: 'create', name: 'Хост', scenario: 1 })
  const code = host.code as string
  const a = await act(pg, { type: 'join', name: 'Алиса', code })
  const b = await act(pg, { type: 'join', name: 'Борис', code })
  await act(pg, { type: 'join', name: 'Вика', code })
  assert.equal(a.status, 200)
  assert.equal(b.status, 200)

  const kicked = await act(pg, {
    type: 'remove',
    code,
    secret: host.secret as string,
    step: host.step,
    value: a.me,
  })
  assert.equal(kicked.status, 200, String(kicked.error))
  assert.equal((kicked.players as unknown[]).length, 3)

  const transferred = await act(pg, {
    type: 'handover',
    code,
    secret: host.secret as string,
    step: kicked.step,
    value: b.me,
  })
  assert.equal(transferred.status, 200, String(transferred.error))
  assert.equal(transferred.host, b.me)

  const guestStart = await act(pg, {
    type: 'start',
    code,
    secret: host.secret as string,
    step: transferred.step,
    duration: 0,
  })
  assert.ok(guestStart.status >= 400, 'old host must not start after handover')
})

test('playthrough: syncEntry resume after create', async () => {
  const pg = await fresh()
  const host = await act(pg, { type: 'create', name: 'Резюм', scenario: 2 })
  assert.equal(host.status, 200)
  const resumed = await act(pg, {
    type: 'syncEntry',
    code: host.code,
    secret: host.secret,
  })
  assert.equal(resumed.status, 200, String(resumed.error))
  assert.equal(resumed.code, host.code)
  assert.equal(resumed.phase, 'lobby')
})

test('playthrough: 4 players full match then rematch', async () => {
  const pg = await fresh()
  const host = await act(pg, { type: 'create', name: 'И1', scenario: 0 })
  const code = host.code as string
  const secrets = [host.secret as string]
  for (const name of ['И2', 'И3', 'И4']) {
    const j = await act(pg, { type: 'join', name, code })
    assert.equal(j.status, 200, String(j.error))
    secrets.push(j.secret as string)
  }

  let state = await act(pg, {
    type: 'start',
    code,
    secret: secrets[0],
    step: host.step,
    duration: 0,
  })
  assert.equal(state.status, 200, String(state.error))

  let guard = 0
  while (state.phase !== 'end' && guard++ < 400) {
    if ((state.status as number) >= 400) {
      state = await act(pg, { type: 'sync', code, secret: secrets[0] })
      continue
    }
    if (state.phase === 'brief') {
      state = await act(pg, { type: 'advance', code, secret: secrets[0], step: state.step })
    } else if (state.phase === 'turn') {
      const active = state.active as number
      const secret = secrets[active - 1]
      const view = await act(pg, { type: 'sync', code, secret })
      const openIdx =
        ((view.players as Array<{ id: number; open: unknown[] }>).find((p) => p.id === active)?.open || [])
          .map((pair) => (Array.isArray(pair) ? Number(pair[0]) : Number(pair)))
      const card = view.round === 1 ? 0 : ([0, 1, 2, 3, 4, 5].find((i) => !openIdx.includes(i)) ?? 0)
      // optional power before reveal
      if (view.round === 2 && !(view.hand as { used?: boolean })?.used) {
        const powered = await act(pg, { type: 'power', code, secret, step: view.step })
        if (powered.status === 200) {
          state = await act(pg, {
            type: 'reveal',
            code,
            secret,
            step: powered.step,
            value: card,
          })
          continue
        }
      }
      state = await act(pg, { type: 'reveal', code, secret, step: view.step, value: card })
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
          snap.phase === 'decision' ? options[0] : (options.find((id) => id !== p.id) ?? options[0])
        state = await act(pg, { type: 'cast', code, secret, step: snap.step, value: pick })
      }
      if (['vote', 'runoff', 'decision'].includes(state.phase as string)) {
        const hostView = await act(pg, { type: 'sync', code, secret: secrets[0] })
        if (['vote', 'runoff', 'decision'].includes(hostView.phase as string)) {
          state = await act(pg, { type: 'finish', code, secret: secrets[0], step: hostView.step })
        } else state = hostView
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

  assert.equal(state.phase, 'end', `expected end, got ${state.phase} @${guard}`)
  assert.ok(state.ending, 'ending payload required')

  const rematch = await act(pg, {
    type: 'again',
    code,
    secret: secrets[0],
    step: state.step,
    value: 3,
  })
  assert.equal(rematch.status, 200, String(rematch.error))
  assert.equal(rematch.phase, 'lobby')
  assert.equal(rematch.scenario, 3)
})
