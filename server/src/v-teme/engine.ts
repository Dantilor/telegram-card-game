import { randomBytes, randomInt, randomUUID } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { PoolClient } from 'pg'

/** 3 minutes, same as the standalone server's stale-player sweep. */
export const STALE_PLAYER_MS = 180_000

export class VTemeApiError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

export type VTemeBody = {
  code?: string
  token?: string
  name?: string
  avatar?: number
  type?: string
  round?: number
  phase?: string
  cat?: number
  topic?: number
  target?: string
  revote?: boolean
  correct?: boolean
}

type CatalogTopic = { name: string; words: string[] }
type CatalogCategory = { name: string; topics: CatalogTopic[] }

type StatRow = {
  id: string
  name: string
  avatar: number
  rounds: number
  wins: number
  spy: number
  hits: number
  spyWins: number
}

type Player = {
  id: string
  token: string
  name: string
  avatar: number
  seen: number
  telegramId?: number | null
}

type Phase = 'lobby' | 'role' | 'turn' | 'discuss' | 'vote' | 'guess' | 'result'

type Room = {
  id: string
  code: string
  host: string
  players: Player[]
  round: number
  deck: string[]
  done: number
  v: number
  cat: number
  topic: number
  phase: Phase
  ready: string[]
  order: string[]
  turn: number
  spy: string | null
  word: string | null
  accused: string | null
  judge: string | null
  votes: Record<string, string>
  candidates: string[]
  revote: boolean
  reason: string | null
  notice: string
  stats: Record<string, StatRow>
  deleted?: boolean
}

type RoomRow = {
  id: string
  code: string
  state: unknown
  host: string | null
  version: number | string
}

type PlayerRow = {
  id: string
  token: string
  name: string
  avatar: number | string
  seen: number | string
}

function loadCatalog(): CatalogCategory[] {
  const here = path.dirname(fileURLToPath(import.meta.url))
  const candidates = [
    path.join(here, 'catalog.json'),
    path.resolve(here, '../../src/v-teme/catalog.json'),
  ]
  const file = candidates.find((item) => existsSync(item))
  if (!file) throw new Error('v-teme catalog.json is missing')
  return JSON.parse(readFileSync(file, 'utf8')) as CatalogCategory[]
}

const catalog = loadCatalog()
const menu = catalog.map((category) => ({
  name: category.name,
  topics: category.topics.map((topic) => topic.name),
}))

function fail(message: string, status = 400): never {
  throw new VTemeApiError(message, status)
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value === 'string') {
    try {
      return asRecord(JSON.parse(value))
    } catch {
      return {}
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return value as Record<string, unknown>
}

function asStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : []
}

function asVotes(value: unknown): Record<string, string> {
  const source = asRecord(value)
  const votes: Record<string, string> = {}
  for (const [key, item] of Object.entries(source)) votes[key] = String(item)
  return votes
}

function asStats(value: unknown): Record<string, StatRow> {
  const source = asRecord(value)
  const stats: Record<string, StatRow> = {}
  for (const [key, item] of Object.entries(source)) {
    const row = asRecord(item)
    stats[key] = {
      id: String(row.id ?? key),
      name: String(row.name ?? ''),
      avatar: Number(row.avatar) || 0,
      rounds: Number(row.rounds) || 0,
      wins: Number(row.wins) || 0,
      spy: Number(row.spy) || 0,
      hits: Number(row.hits) || 0,
      spyWins: Number(row.spyWins) || 0,
    }
  }
  return stats
}

function blankState(): Pick<
  Room,
  | 'phase'
  | 'ready'
  | 'order'
  | 'turn'
  | 'spy'
  | 'word'
  | 'accused'
  | 'judge'
  | 'votes'
  | 'candidates'
  | 'revote'
  | 'reason'
  | 'notice'
> {
  return {
    phase: 'lobby',
    ready: [],
    order: [],
    turn: 0,
    spy: null,
    word: null,
    accused: null,
    judge: null,
    votes: {},
    candidates: [],
    revote: false,
    reason: null,
    notice: '',
  }
}

function hydrate(row: RoomRow, players: PlayerRow[]): Room {
  const state = asRecord(row.state)
  const blank = blankState()
  const mapped = players.map((player) => ({
    id: player.id,
    token: player.token,
    name: player.name,
    avatar: Number(player.avatar) || 0,
    seen: Number(player.seen) || 0,
  }))
  return {
    id: row.id,
    code: row.code,
    host: row.host ?? mapped[0]?.id ?? '',
    players: mapped,
    round: Number(state.round) || 0,
    deck: asStringList(state.deck),
    done: Number(state.done) || 0,
    v: Number(row.version) || 0,
    cat: Number(state.cat) || 0,
    topic: Number(state.topic) || 0,
    phase: (typeof state.phase === 'string' ? state.phase : blank.phase) as Phase,
    ready: asStringList(state.ready),
    order: asStringList(state.order),
    turn: Number(state.turn) || 0,
    spy: state.spy == null ? null : String(state.spy),
    word: state.word == null ? null : String(state.word),
    accused: state.accused == null ? null : String(state.accused),
    judge: state.judge == null ? null : String(state.judge),
    votes: asVotes(state.votes),
    candidates: asStringList(state.candidates),
    revote: Boolean(state.revote),
    reason: state.reason == null ? null : String(state.reason),
    notice: typeof state.notice === 'string' ? state.notice : '',
    stats: asStats(state.stats),
  }
}

function stateJson(room: Room) {
  return {
    round: room.round,
    deck: room.deck,
    done: room.done,
    cat: room.cat,
    topic: room.topic,
    phase: room.phase,
    ready: room.ready,
    order: room.order,
    turn: room.turn,
    spy: room.spy,
    word: room.word,
    accused: room.accused,
    judge: room.judge,
    votes: room.votes,
    candidates: room.candidates,
    revote: room.revote,
    reason: room.reason,
    notice: room.notice,
    stats: room.stats,
  }
}

function playerFromInput(input: VTemeBody, telegramId?: number | null): Player {
  if (typeof input.name !== 'string' || !input.name.trim() || Array.from(input.name.trim()).length > 20) {
    fail('Введи имя длиной до 20 символов.')
  }
  const avatar =
    Number.isInteger(input.avatar) && (input.avatar as number) >= 0 && (input.avatar as number) < 8
      ? (input.avatar as number)
      : 0
  return {
    id: randomUUID(),
    token: randomBytes(24).toString('hex'),
    name: input.name.trim(),
    avatar,
    seen: Date.now(),
    telegramId: telegramId ?? null,
  }
}

function snapshot(room: Room, player: Player) {
  return {
    code: room.code,
    host: room.host,
    me: player.id,
    phase: room.phase,
    version: room.v,
    players: room.players.map(({ id, name, avatar }) => ({ id, name, avatar })),
    round: room.round,
    series: room.deck.length > 0,
    step: room.phase === 'result' ? room.done : Math.min(room.done + 1, 10),
    completed: room.done,
    menu,
    cat: room.cat,
    topic: room.topic,
    ready: room.ready || [],
    speaker: room.order?.[room.turn],
    turn: room.turn,
    notice: room.notice,
    votes: room.votes ? Object.keys(room.votes).length : 0,
    voted: Boolean(room.votes?.[player.id]),
    candidates: room.candidates,
    revote: room.revote,
    accused: room.accused,
    judge: room.phase === 'guess' ? room.judge : null,
    tally: ['guess', 'result'].includes(room.phase)
      ? room.candidates.map((id) => ({
          id,
          count: Object.values(room.votes).filter((vote) => vote === id).length,
        }))
      : null,
    stats: room.phase === 'result' && room.done === 10 ? Object.values(room.stats) : null,
    result:
      room.phase === 'result' ? { spy: room.spy, word: room.word, reason: room.reason } : null,
  }
}

function reset(room: Room, notice = '') {
  Object.assign(room, blankState(), { notice })
}

function remove(room: Room, id: string) {
  room.players = room.players.filter((player) => player.id !== id)
  if (!room.players.length) {
    room.deleted = true
    return
  }
  if (room.host === id) room.host = room.players[0].id
  if (room.done === 10) {
    room.deck = []
    room.done = 0
  }
  reset(room, 'Состав комнаты изменился. Можно начать новый раунд.')
  room.v += 1
}

function result(room: Room, reason: string) {
  for (const player of room.players) {
    const row = (room.stats[player.id] ??= {
      id: player.id,
      name: player.name,
      avatar: player.avatar,
      rounds: 0,
      wins: 0,
      spy: 0,
      hits: 0,
      spyWins: 0,
    })
    const spy = player.id === room.spy
    const won = spy ? reason !== 'caught' : reason === 'caught'
    row.rounds += 1
    row.wins += Number(won)
    row.spy += Number(spy)
    row.spyWins += Number(spy && won)
    row.hits += Number(!spy && room.votes[player.id] === room.spy)
  }
  room.done += 1
  room.phase = 'result'
  room.reason = reason
}

function beginRound(room: Room) {
  reset(room)
  if (!room.deck.length) {
    room.stats = {}
    const words = catalog[room.cat]?.topics[room.topic]?.words
    if (!words) fail('Выбери тему.')
    room.deck = [...words]
    for (let i = room.deck.length - 1; i > 0; i -= 1) {
      const j = randomInt(i + 1)
      ;[room.deck[i], room.deck[j]] = [room.deck[j], room.deck[i]]
    }
  }
  room.word = room.deck[room.done]
  room.spy = room.players[randomInt(room.players.length)].id
  const start = room.round % room.players.length
  room.order = [...room.players.slice(start), ...room.players.slice(0, start)].map((player) => player.id)
  room.round += 1
  room.phase = 'role'
}

function action(room: Room, player: Player, body: VTemeBody) {
  const host = room.host === player.id
  const requirePhase = (phase: Phase, allowed = true) => {
    if (room.phase !== phase || !allowed) fail('Это действие сейчас недоступно.', 409)
  }
  if (body.type === 'leave') {
    remove(room, player.id)
    return
  }
  if (body.round !== room.round || body.phase !== room.phase) {
    fail('Экран обновился. Повтори действие.', 409)
  }
  switch (body.type) {
    case 'choose':
      requirePhase('lobby', host && !room.deck.length)
      if (
        !Number.isInteger(body.cat) ||
        !Number.isInteger(body.topic) ||
        !catalog[body.cat as number]?.topics[body.topic as number]
      ) {
        fail('Выбери тему.')
      }
      room.cat = body.cat as number
      room.topic = body.topic as number
      break
    case 'start':
      requirePhase('lobby', host && room.players.length >= 3)
      beginRound(room)
      break
    case 'ready':
      requirePhase('role')
      if (!room.ready.includes(player.id)) room.ready.push(player.id)
      if (room.ready.length === room.players.length) room.phase = 'turn'
      break
    case 'next':
      requirePhase('turn', room.order[room.turn] === player.id)
      room.turn += 1
      if (room.turn === room.players.length) room.phase = 'discuss'
      break
    case 'openVote':
      requirePhase('discuss', host)
      room.phase = 'vote'
      room.candidates = room.players.map((item) => item.id)
      break
    case 'vote': {
      requirePhase(
        'vote',
        body.revote === room.revote &&
          !room.votes[player.id] &&
          body.target !== player.id &&
          room.candidates.includes(String(body.target)),
      )
      room.votes[player.id] = String(body.target)
      if (Object.keys(room.votes).length !== room.players.length) break
      const count = new Map<string, number>()
      for (const id of Object.values(room.votes)) count.set(id, (count.get(id) || 0) + 1)
      const max = Math.max(...count.values())
      const top = [...count.keys()].filter((id) => count.get(id) === max)
      if (top.length > 1) {
        if (room.revote) result(room, 'tie')
        else {
          room.candidates = top
          room.votes = {}
          room.revote = true
        }
      } else {
        room.accused = top[0]
        if (room.accused === room.spy) {
          room.phase = 'guess'
          const judge = room.players.find(
            (item) => item.id !== room.spy && (room.host === room.spy || item.id === room.host),
          )
          if (!judge) fail('Это действие сейчас недоступно.', 409)
          room.judge = judge.id
        } else result(room, 'escaped')
      }
      break
    }
    case 'judge':
      requirePhase('guess', player.id === room.judge && typeof body.correct === 'boolean')
      result(room, body.correct ? 'guessed' : 'caught')
      break
    case 'again':
      requirePhase('result', host)
      if (room.done < room.deck.length) beginRound(room)
      else {
        room.done = 0
        room.deck = []
        reset(room, 'Тема пройдена. Выберите следующую.')
      }
      break
    default:
      fail('Неизвестное действие.')
  }
  room.v += 1
}

async function lockRoom(client: PoolClient, code: string) {
  const found = await client.query<RoomRow>(
    'SELECT id, code, state, host, version FROM vteme_rooms WHERE code = $1 FOR UPDATE',
    [code],
  )
  const row = found.rows[0]
  if (!row) return null
  const players = await client.query<PlayerRow>(
    'SELECT id, token, name, avatar, seen FROM vteme_players WHERE room_id = $1 ORDER BY joined_at ASC, id ASC',
    [row.id],
  )
  return hydrate(row, players.rows)
}

async function insertPlayer(client: PoolClient, roomId: string, player: Player) {
  await client.query(
    `INSERT INTO vteme_players (id, room_id, token, name, avatar, seen, telegram_id, joined_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      player.id,
      roomId,
      player.token,
      player.name,
      player.avatar,
      player.seen,
      player.telegramId ?? null,
      player.seen,
    ],
  )
}

async function persist(client: PoolClient, room: Room) {
  if (room.deleted) {
    await client.query('DELETE FROM vteme_rooms WHERE id = $1', [room.id])
    return
  }
  const now = Date.now()
  await client.query(
    `UPDATE vteme_rooms
        SET state = $2::jsonb, host = $3, version = $4, touched_at = $5
      WHERE id = $1`,
    [room.id, JSON.stringify(stateJson(room)), room.host, room.v, now],
  )
  const ids = room.players.map((player) => player.id)
  await client.query(
    'DELETE FROM vteme_players WHERE room_id = $1 AND NOT (id = ANY($2::uuid[]))',
    [room.id, ids],
  )
  for (const player of room.players) {
    await client.query('UPDATE vteme_players SET name = $2, avatar = $3, seen = $4 WHERE id = $1', [
      player.id,
      player.name,
      player.avatar,
      player.seen,
    ])
  }
}

async function touch(client: PoolClient, room: Room, player: Player) {
  const now = Date.now()
  player.seen = now
  await client.query('UPDATE vteme_players SET seen = $2 WHERE id = $1', [player.id, now])
  await client.query('UPDATE vteme_rooms SET touched_at = $2 WHERE id = $1', [room.id, now])
}

async function freshCode(client: PoolClient) {
  for (let attempt = 0; attempt < 32; attempt += 1) {
    const code = String(randomInt(100_000, 1_000_000))
    const exists = await client.query('SELECT 1 FROM vteme_rooms WHERE code = $1', [code])
    if (!exists.rows.length) return code
  }
  fail('Не удалось создать код комнаты.', 503)
}

export async function handleVTeme(
  client: PoolClient,
  op: string,
  data: VTemeBody,
  telegramId?: number | null,
) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail('Некорректный запрос.')
  if (op === 'create' || op === 'join') {
    const player = playerFromInput(data, telegramId)
    if (op === 'create') {
      const code = await freshCode(client)
      const roomId = randomUUID()
      const room: Room = {
        id: roomId,
        code,
        host: player.id,
        players: [player],
        round: 0,
        deck: [],
        done: 0,
        v: 1,
        cat: 0,
        topic: 0,
        stats: {},
        ...blankState(),
      }
      const now = Date.now()
      await client.query(
        `INSERT INTO vteme_rooms (id, code, state, host, version, touched_at, created_at)
         VALUES ($1, $2, $3::jsonb, NULL, $4, $5, $5)`,
        [roomId, code, JSON.stringify(stateJson(room)), room.v, now],
      )
      await insertPlayer(client, roomId, player)
      await client.query('UPDATE vteme_rooms SET host = $2 WHERE id = $1', [roomId, player.id])
      return { token: player.token, state: snapshot(room, player) }
    }
    const code = String(data.code ?? '')
    const room = await lockRoom(client, code)
    if (!room) fail('Комната не найдена.', 404)
    if (room.phase !== 'lobby' || room.players.length >= 8) {
      fail('Вход возможен в лобби при наличии места.', 409)
    }
    room.players.push(player)
    room.v += 1
    await insertPlayer(client, room.id, player)
    await persist(client, room)
    return { token: player.token, state: snapshot(room, player) }
  }

  if (op !== 'state' && op !== 'role' && op !== 'action') fail('Не найдено', 404)
  const room = await lockRoom(client, String(data.code ?? ''))
  const player = room?.players.find((item) => item.token === data.token)
  if (!room || !player) fail('Комната закрыта. Войди снова.', 401)
  await touch(client, room, player)

  if (op === 'role') {
    if (room.phase !== 'role' || room.ready.includes(player.id) || room.round !== data.round) {
      fail('Карточка уже закрыта.', 409)
    }
    const spy = player.id === room.spy
    return { label: spy ? 'Ты не в теме' : room.word, spy }
  }
  if (op === 'action') {
    action(room, player, data)
    await persist(client, room)
    if (data.type === 'leave') return { left: true }
    const me = room.players.find((item) => item.id === player.id) ?? player
    return snapshot(room, me)
  }
  return snapshot(room, player)
}

export async function cleanupStaleVTemePlayers(client: PoolClient, now = Date.now()) {
  const cutoff = now - STALE_PLAYER_MS
  const stale = await client.query<{ room_id: string }>(
    'SELECT DISTINCT room_id FROM vteme_players WHERE seen < $1',
    [cutoff],
  )
  for (const row of stale.rows) {
    const locked = await client.query<RoomRow>(
      'SELECT id, code, state, host, version FROM vteme_rooms WHERE id = $1 FOR UPDATE',
      [row.room_id],
    )
    const head = locked.rows[0]
    if (!head) continue
    const players = await client.query<PlayerRow>(
      'SELECT id, token, name, avatar, seen FROM vteme_players WHERE room_id = $1 ORDER BY joined_at ASC, id ASC',
      [head.id],
    )
    const room = hydrate(head, players.rows)
    const doomed = room.players.filter((player) => player.seen < cutoff)
    for (const player of doomed) {
      remove(room, player.id)
      if (room.deleted) break
    }
    await persist(client, room)
  }
}
