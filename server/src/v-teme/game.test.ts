import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import type { PoolClient } from 'pg'
import {
  cleanupStaleVTemePlayers,
  handleVTeme,
  STALE_PLAYER_MS,
  VTemeApiError,
  type VTemeBody,
} from './engine.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(here, '../../..')
const catalog = JSON.parse(readFileSync(new URL('./catalog.json', import.meta.url), 'utf8')) as Array<{
  name: string
  topics: Array<{ name: string; words: string[] }>
}>

const migration = readFileSync(path.resolve(here, '../../db/migrations/027_v_teme.sql'), 'utf8')

function dbOf(pg: PGlite) {
  return { query: (text: string, values?: unknown[]) => pg.query(text, values) } as PoolClient
}

async function post(pg: PGlite, op: string, data: VTemeBody = {}, player?: { code?: string; token?: string }) {
  const db = dbOf(pg)
  await pg.exec('BEGIN')
  try {
    const result = await handleVTeme(
      db,
      op,
      { ...data, code: data.code ?? player?.code, token: data.token ?? player?.token },
      null,
    )
    await pg.exec('COMMIT')
    return { status: 200, ...(result as Record<string, unknown>) }
  } catch (error) {
    await pg.exec('ROLLBACK')
    if (error instanceof VTemeApiError) return { status: error.status, error: error.message }
    throw error
  }
}

test('каталог не отдаётся клиенту, а статика игры лежит в public/v-teme', () => {
  assert.equal(catalog.length, 6)
  assert.ok(
    catalog.every(
      (category) =>
        category.topics.length === 4 &&
        category.topics.every(
          (topic) => topic.words.length === 10 && topic.words.every((word) => !word.includes(' ')),
        ),
    ),
  )
  assert.equal(existsSync(path.join(repoRoot, 'public/v-teme/catalog.json')), false)
  assert.equal(existsSync(path.join(repoRoot, 'public/v-teme/server.js')), false)
  for (const file of ['app.js', 'style.css', 'assets/cards.webp', 'assets/display.woff']) {
    assert.equal(existsSync(path.join(repoRoot, 'public/v-teme', file)), true, file)
  }
  const app = readFileSync(path.join(repoRoot, 'public/v-teme/app.js'), 'utf8')
  assert.match(app, /api = '\/api\/games\/v-teme'/)
  assert.match(app, /platform === 'site' \? 'path' : 'query'/)
  assert.match(app, /gnh_csrf/)
  assert.match(app, /X-Telegram-Init-Data/)
  assert.match(app, /credentials: platform === 'site' \? 'include' : 'omit'/)
  assert.match(app, /onPremiumRequired/)
  assert.match(app, /startapp=vt_/)
  assert.match(app, /\/v-teme\?room=/)
  assert.match(app, /script\[data-vteme\]/)
  assert.match(app, /vt_/)
  assert.match(app, /__GNH_EVENING_HOST_BACK__/)
  assert.match(app, /viewportChanged/)
  assert.match(app, /BackButton\.show/)
  assert.match(app, /X-Telegram-Init-Data/)
  assert.match(app, /disableVerticalSwipes/)
  const routes = readFileSync(path.join(here, 'routes.ts'), 'utf8')
  assert.match(routes, /callerIsPremium/)
  assert.match(routes, /optionalVerifiedTelegramId/)
  assert.match(routes, /op === 'create'/)
})

test('личные карточки, все исходы, повторный раунд и выход', async () => {
  const pg = new PGlite()
  await pg.exec(migration)

  const create = await post(pg, 'create', { name: 'Даниил' })
  assert.equal(create.status, 200)
  const created = create.state as { code: string; me: string }
  const code = created.code
  const host = { code, id: created.me, token: create.token as string }
  const players = [host]

  const get = (player: { code: string; token: string }) => post(pg, 'state', {}, player)
  const act = async (
    player: { code: string; token: string; id: string },
    type: string,
    data: VTemeBody = {},
  ) => {
    const current = (await get(player)) as Record<string, unknown>
    return post(pg, 'action', { type, round: current.round as number, phase: current.phase as VTemeBody['phase'], revote: current.revote as boolean, ...data }, player)
  }

  assert.equal((await act(host, 'start')).status, 409)
  for (const name of ['Лера', 'Илья']) {
    const joined = await post(pg, 'join', { code, name })
    assert.equal(joined.status, 200)
    const joinedState = joined.state as { me: string }
    players.push({ code, id: joinedState.me, token: joined.token as string })
  }
  assert.equal((await post(pg, 'state', { code })).status, 401)

  await act(host, 'choose', { cat: 3, topic: 0 })
  const words = new Set<string>()
  const expected = new Map(players.map((player) => [player.id, { spy: 0, wins: 0, spyWins: 0, hits: 0 }]))

  for (let roundIndex = 0; roundIndex < 10; roundIndex += 1) {
    const reason = (['escaped', 'caught', 'guessed', 'tie'] as const)[roundIndex % 4]
    const started = (await act(host, roundIndex === 0 ? 'start' : 'again')) as Record<string, unknown>
    assert.equal(started.stats, null)
    assert.equal(started.tally, null)
    assert.equal(started.step, roundIndex + 1)
    assert.equal(started.phase, 'role')
    const startedMenu = started.menu as Array<{ topics: string[] }>
    assert.equal(startedMenu[3].topics[0], 'Заберу на ПВЗ')

    const roles = await Promise.all(
      players.map((player) => post(pg, 'role', { round: started.round as number }, player)),
    )
    const index = roles.findIndex((role) => role.spy)
    const spy = players[index]
    const ordinary = players.filter((player) => player !== spy)
    assert.equal(roles.filter((role) => role.spy).length, 1)
    const word = roles.find((role) => !role.spy)?.label as string
    assert.ok(catalog[3].topics[0].words.includes(word))
    assert.ok(!words.has(word))
    words.add(word)
    assert.ok(roles.every((role) => (role.spy ? role.label === 'Ты не в теме' : role.label === word)))
    assert.ok(!JSON.stringify(await get(spy)).includes(`"${word}"`))
    assert.ok(!JSON.stringify(roles[index]).includes(word))
    assert.equal((await post(pg, 'join', { code, name: 'Гость' })).status, 409)

    for (const player of players) await act(player, 'ready')
    assert.equal((await post(pg, 'role', { round: started.round as number }, spy)).status, 409)

    for (let turn = 0; turn < 3; turn += 1) {
      const state = (await get(host)) as { phase: string; speaker: string }
      assert.equal(state.phase, 'turn')
      await act(players.find((player) => player.id === state.speaker)!, 'next')
    }
    await act(host, 'openVote')
    assert.equal((await act(host, 'vote', { target: host.id })).status, 409)

    const ballots: Record<string, string> = {}
    async function cast(player: (typeof players)[number], target: string) {
      ballots[player.id] = target
      return act(player, 'vote', { target })
    }
    if (reason === 'tie') {
      for (let pass = 0; pass < 2; pass += 1) {
        for (let indexPlayer = 0; indexPlayer < 3; indexPlayer += 1) {
          await cast(players[indexPlayer], players[(indexPlayer + 1) % 3].id)
        }
      }
    } else {
      const target = reason === 'escaped' ? ordinary[0] : spy
      for (const player of players) {
        await cast(player, (player === target ? players.find((other) => other !== player)! : target).id)
      }
      if (reason !== 'escaped') {
        const accused = (await get(spy)) as { phase: string; judge: string; result: unknown }
        assert.equal(accused.phase, 'guess')
        assert.notEqual(accused.judge, spy.id)
        assert.equal(accused.result, null)
        assert.equal((await act(spy, 'judge', { correct: true })).status, 409)
        await act(
          players.find((player) => player.id === accused.judge)!,
          'judge',
          { correct: reason === 'guessed' },
        )
      }
    }

    const end = (await get(host)) as {
      result: { reason: string; word: string; spy: string }
      tally: Array<{ count: number }>
      stats: Array<Record<string, number> & { id: string }> | null
      completed: number
    }
    assert.equal(end.result.reason, reason)
    assert.equal(end.result.word, word)
    assert.equal(end.result.spy, spy.id)
    assert.equal(
      end.tally.reduce((sum, row) => sum + row.count, 0),
      3,
    )
    for (const player of players) {
      const row = expected.get(player.id)!
      const isSpy = player === spy
      row.spy += Number(isSpy)
      row.wins += Number(isSpy === (reason !== 'caught'))
      row.spyWins += Number(isSpy && reason !== 'caught')
      row.hits += Number(!isSpy && ballots[player.id] === spy.id)
    }
    if (roundIndex < 9) assert.equal(end.stats, null)
    else {
      for (const row of end.stats ?? []) {
        assert.equal(row.rounds, 10)
        for (const [key, value] of Object.entries(expected.get(row.id)!)) {
          assert.equal(row[key], value)
        }
      }
    }
    assert.equal(end.completed, roundIndex + 1)
    assert.equal((await act(host, 'choose', { cat: 0, topic: 0 })).status, 409)
  }

  assert.equal((await act(host, 'again') as { phase?: string }).phase, 'lobby')
  assert.equal((await act(host, 'choose', { cat: 1, topic: 2 }) as { cat?: number }).cat, 1)
  await act(host, 'leave')
  assert.equal((await get(players[1]) as { host?: string }).host, players[1].id)
})

test('молчащий игрок удаляется через 3 минуты', async () => {
  const pg = new PGlite()
  await pg.exec(migration)
  const created = await post(pg, 'create', { name: 'Даниил' })
  assert.equal(created.status, 200)
  const state = created.state as { code: string }
  await pg.query('UPDATE vteme_players SET seen = $1', [Date.now() - STALE_PLAYER_MS - 1000])
  const db = dbOf(pg)
  await pg.exec('BEGIN')
  await cleanupStaleVTemePlayers(db)
  await pg.exec('COMMIT')
  const again = await post(pg, 'state', { code: state.code, token: created.token as string })
  assert.equal(again.status, 401)
})
