import { randomBytes } from 'node:crypto'
import type { PoolClient } from 'pg'
import { ending, evidence, stages, suspects } from './case.js'

export class MysteryApiError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

export type MysteryBody = {
  action?: string
  code?: string
  token?: string
  stage?: number
  name?: string
  message?: string
  i?: number
  first?: number
  answers?: number[]
}

type RoomRow = {
  id: string
  code: string
  stage: number
  deadline: string | number | null
  version: number
  shared_json: unknown
  ready_tokens_json: unknown
  messages_json: unknown
  touched_at: string | number
}

type PlayerRow = {
  id: string
  room_id: string
  token: string
  name: string
  is_host: boolean
  seat: number
  first_guess: number | null
  vote_json: unknown
  last_message_at: string | number | null
}

type Message = { name: string; message: string }

function fail(message: string, status = 400): never {
  throw new MysteryApiError(message, status)
}

function now() {
  return Date.now()
}

function num(value: string | number | null | undefined) {
  if (value == null) return null
  return typeof value === 'number' ? value : Number(value)
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => String(item))
}

function asMessages(value: unknown): Message[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const row = item as Record<string, unknown>
      return { name: String(row.name ?? ''), message: String(row.message ?? '') }
    })
}

function codeOf(value?: string) {
  return String(value ?? '').trim().toUpperCase()
}

function hexCode() {
  return randomBytes(3).toString('hex').toUpperCase()
}

function tokenOf() {
  return randomBytes(24).toString('hex')
}

function personalFor(stage: number, seat: number, playerCount: number) {
  return (evidence[stage] ?? []).flatMap((card, i) =>
    (i + stage - 1) % playerCount === seat ? [{ i, card }] : [],
  )
}

function publicPhase(stage: number) {
  const phase = stages[stage]
  if (!phase) return undefined
  const { title, intro, tasks } = phase
  return { title, intro, tasks }
}

function view(room: RoomRow, players: PlayerRow[], player: PlayerRow) {
  const roster = [...players].sort((a, b) => a.seat - b.seat)
  const ready = new Set(asStringArray(room.ready_tokens_json))
  const shared = asStringArray(room.shared_json)
  const personal = personalFor(room.stage, player.seat, roster.length)
  const vote = Array.isArray(player.vote_json) ? (player.vote_json as number[]) : null
  return {
    code: room.code,
    stage: room.stage,
    deadline: num(room.deadline),
    name: player.name,
    host: player.is_host,
    players: roster.map((p) => ({
      name: p.name,
      host: p.is_host,
      ready: ready.has(p.token),
      voted: Array.isArray(p.vote_json),
    })),
    phase: publicPhase(room.stage),
    previous: stages[room.stage - 1]?.reveal,
    suspects: room.stage >= 0 ? suspects : [],
    personal,
    published: shared.map((key) => {
      const [roundRaw, iRaw] = key.split(':')
      const round = Number(roundRaw)
      const i = Number(iRaw)
      const roundCards = evidence[round] ?? []
      return { i, round, card: roundCards[i] }
    }),
    mine: {
      ready: ready.has(player.token),
      first: player.first_guess,
      voted: Boolean(vote),
    },
    messages: asMessages(room.messages_json),
    results:
      room.stage === 5
        ? {
            ending,
            answers: stages[4]!.answers,
            questions: stages[4]!.tasks,
            players: roster.map((p) => {
              const ballot = Array.isArray(p.vote_json) ? (p.vote_json as number[]) : null
              const finalAnswers = stages[4]?.answers ?? []
              return {
                name: p.name,
                first: p.first_guess,
                vote: ballot,
                score: ballot?.filter((v, i) => v === finalAnswers[i]).length ?? 0,
              }
            }),
          }
        : undefined,
  }
}

async function lockRoom(client: PoolClient, code: string) {
  const found = await client.query<RoomRow>(
    'SELECT * FROM nym_rooms WHERE code = $1 FOR UPDATE',
    [code],
  )
  return found.rows[0] ?? null
}

async function roomPlayers(client: PoolClient, roomId: string) {
  const found = await client.query<PlayerRow>(
    'SELECT * FROM nym_players WHERE room_id = $1 ORDER BY seat ASC',
    [roomId],
  )
  return found.rows
}

async function persistRoom(
  client: PoolClient,
  room: RoomRow,
  patch: Partial<{
    stage: number
    deadline: number | null
    shared_json: string[]
    ready_tokens_json: string[]
    messages_json: Message[]
  }>,
) {
  const stage = patch.stage ?? room.stage
  const deadline = patch.deadline !== undefined ? patch.deadline : num(room.deadline)
  const shared = patch.shared_json ?? asStringArray(room.shared_json)
  const ready = patch.ready_tokens_json ?? asStringArray(room.ready_tokens_json)
  const messages = patch.messages_json ?? asMessages(room.messages_json)
  const touched = now()
  const updated = await client.query<RoomRow>(
    `UPDATE nym_rooms
     SET stage = $2, deadline = $3, shared_json = $4::jsonb, ready_tokens_json = $5::jsonb,
         messages_json = $6::jsonb, version = version + 1, touched_at = $7
     WHERE id = $1
     RETURNING *`,
    [
      room.id,
      stage,
      deadline,
      JSON.stringify(shared),
      JSON.stringify(ready),
      JSON.stringify(messages),
      touched,
    ],
  )
  return updated.rows[0]
}

async function advance(client: PoolClient, room: RoomRow) {
  const stage = room.stage + 1
  const deadline = stage <= 4 ? now() + stages[stage].minutes * 60000 : null
  return persistRoom(client, room, {
    stage,
    deadline,
    ready_tokens_json: [],
  })
}

export async function handleMystery(client: PoolClient, data: MysteryBody, telegramId?: number | null) {
  const action = data.action
  if (action === 'create' || action === 'join') {
    const name = typeof data.name === 'string' ? data.name.trim().slice(0, 24) : ''
    if (!name) fail('Введите имя.')
    if (action === 'create') {
      let code = ''
      for (let attempt = 0; attempt < 16; attempt += 1) {
        const candidate = hexCode()
        const exists = await client.query('SELECT 1 FROM nym_rooms WHERE code = $1', [candidate])
        if (!exists.rowCount) {
          code = candidate
          break
        }
      }
      if (!code) fail('Не удалось создать код комнаты.', 503)
      const roomId = crypto.randomUUID()
      const token = tokenOf()
      const touched = now()
      await client.query(
        `INSERT INTO nym_rooms (id, code, stage, deadline, shared_json, ready_tokens_json, messages_json, touched_at, created_at)
         VALUES ($1, $2, -1, NULL, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb, $3, $3)`,
        [roomId, code, touched],
      )
      await client.query(
        `INSERT INTO nym_players (id, room_id, token, name, is_host, seat, telegram_id, joined_at)
         VALUES ($1, $2, $3, $4, true, 0, $5, $6)`,
        [crypto.randomUUID(), roomId, token, name, telegramId ?? null, touched],
      )
      const room = await lockRoom(client, code)
      const players = await roomPlayers(client, roomId)
      return { ...view(room!, players, players[0]), token }
    }

    const code = codeOf(data.code)
    const room = await lockRoom(client, code)
    if (!room) fail('Комната не найдена.', 404)
    if (room.stage !== -1) fail('Расследование уже началось.')
    const players = await roomPlayers(client, room.id)
    if (players.length >= 6) fail('В комнате уже шесть игроков.')
    if (players.some((p) => p.name.toLowerCase() === name.toLowerCase())) fail('Это имя уже занято.')
    const token = tokenOf()
    const seat = players.length
    const touched = now()
    await client.query(
      `INSERT INTO nym_players (id, room_id, token, name, is_host, seat, telegram_id, joined_at)
       VALUES ($1, $2, $3, $4, false, $5, $6, $7)`,
      [crypto.randomUUID(), room.id, token, name, seat, telegramId ?? null, touched],
    )
    await client.query('UPDATE nym_rooms SET touched_at = $2, version = version + 1 WHERE id = $1', [
      room.id,
      touched,
    ])
    const nextPlayers = await roomPlayers(client, room.id)
    const me = nextPlayers.find((p) => p.token === token)!
    const refreshed = (await lockRoom(client, code))!
    return { ...view(refreshed, nextPlayers, me), token }
  }

  const code = codeOf(data.code)
  const room = await lockRoom(client, code)
  const players = room ? await roomPlayers(client, room.id) : []
  const player = players.find((p) => p.token === data.token)
  if (!room || !player) fail('Сеанс комнаты недоступен. Войдите по ссылке заново.', 401)
  await client.query('UPDATE nym_rooms SET touched_at = $2 WHERE id = $1', [room.id, now()])

  if (action === 'leave') {
    if (room.stage !== -1) fail('Расследование уже началось. Выход из комнаты ожидания недоступен.')
    await client.query('DELETE FROM nym_players WHERE id = $1', [player.id])
    const remaining = await roomPlayers(client, room.id)
    if (!remaining.length) {
      await client.query('DELETE FROM nym_rooms WHERE id = $1', [room.id])
    } else if (player.is_host) {
      await client.query('UPDATE nym_players SET is_host = true WHERE id = $1', [remaining[0].id])
    }
    const ready = asStringArray(room.ready_tokens_json).filter((token) => token !== player.token)
    await persistRoom(client, room, { ready_tokens_json: ready })
    return { left: true }
  }

  if (action === 'state') return view(room, players, player)

  if (action === 'chat') {
    const message = typeof data.message === 'string' ? data.message.trim().slice(0, 350) : ''
    if (!message) fail('Введите сообщение.')
    const last = num(player.last_message_at) ?? 0
    if (now() - last < 700) fail('Подождите секунду.')
    await client.query('UPDATE nym_players SET last_message_at = $2 WHERE id = $1', [player.id, now()])
    const messages = [...asMessages(room.messages_json), { name: player.name, message }]
    if (messages.length > 80) messages.splice(0, messages.length - 80)
    const nextRoom = await persistRoom(client, room, { messages_json: messages })
    return view(nextRoom, players, player)
  }

  const stage = data.stage
  if (stage !== room.stage) fail('Этап уже сменился.')

  if (action === 'start' && stage === -1 && player.is_host && players.length >= 2) {
    const nextRoom = await advance(client, room)
    return view(nextRoom, players, player)
  }

  if (action === 'publish' && stage != null && stage >= 1 && stage <= 3) {
    if (!personalFor(room.stage, player.seat, players.length).some((card) => card.i === data.i)) {
      fail('Эта улика не у вас.')
    }
    const shared = new Set(asStringArray(room.shared_json))
    shared.add(`${stage}:${data.i}`)
    const nextRoom = await persistRoom(client, room, { shared_json: [...shared] })
    return view(nextRoom, players, player)
  }

  if (action === 'ready' && stage != null && stage >= 0 && stage <= 3) {
    if (stage === 0) {
      if (!Number.isInteger(data.first) || !suspects[data.first!]) fail('Выберите первую версию.')
      await client.query('UPDATE nym_players SET first_guess = $2 WHERE id = $1', [player.id, data.first])
      player.first_guess = data.first!
    } else {
      const expected = stages[stage]?.answers
      if (!expected) fail('Неверный этап.')
      if (
        !Array.isArray(data.answers) ||
        expected.length !== data.answers.length ||
        !expected.every((answer, i) => answer === data.answers![i])
      ) {
        fail('Сверьте ответ с уликами на общей доске.')
      }
      const shared = new Set(asStringArray(room.shared_json))
      for (const { i } of personalFor(room.stage, player.seat, players.length)) {
        shared.add(`${stage}:${i}`)
      }
      room.shared_json = [...shared]
    }
    const ready = new Set(asStringArray(room.ready_tokens_json))
    ready.add(player.token)
    let nextRoom = await persistRoom(client, room, {
      shared_json: asStringArray(room.shared_json),
      ready_tokens_json: [...ready],
    })
    if (ready.size === players.length) nextRoom = await advance(client, nextRoom)
    const nextPlayers = await roomPlayers(client, room.id)
    const me = nextPlayers.find((p) => p.id === player.id)!
    return view(nextRoom, nextPlayers, me)
  }

  if (action === 'vote' && stage === 4 && !Array.isArray(player.vote_json)) {
    const tasks = stages[4]?.tasks
    if (!tasks) fail('Неверный этап.')
    if (
      !Array.isArray(data.answers) ||
      tasks.length !== data.answers.length ||
      !data.answers.every((v, i) => Number.isInteger(v) && v >= 0 && v < (tasks[i]?.length ?? 0) - 1)
    ) {
      fail('Ответьте на все три вопроса.')
    }
    await client.query('UPDATE nym_players SET vote_json = $2::jsonb WHERE id = $1', [
      player.id,
      JSON.stringify(data.answers),
    ])
    const nextPlayers = await roomPlayers(client, room.id)
    let nextRoom = room
    if (nextPlayers.every((p) => Array.isArray(p.vote_json))) {
      nextRoom = await advance(client, room)
    }
    const me = nextPlayers.find((p) => p.id === player.id)!
    return view(nextRoom, nextPlayers, me)
  }

  if (
    action === 'next' &&
    player.is_host &&
    stage != null &&
    stage >= 0 &&
    stage <= 4 &&
    now() >= (num(room.deadline) ?? 0)
  ) {
    const shared = new Set(asStringArray(room.shared_json))
    for (let i = 0; i < (evidence[stage]?.length ?? 0); i += 1) shared.add(`${stage}:${i}`)
    const withShared = await persistRoom(client, room, { shared_json: [...shared] })
    const nextRoom = await advance(client, withShared)
    return view(nextRoom, players, player)
  }

  fail('Действие сейчас недоступно.')
}

export async function cleanupMysteryRooms(client: PoolClient) {
  const cutoff = now() - 4 * 3600000
  await client.query('DELETE FROM nym_rooms WHERE touched_at < $1', [cutoff])
}
