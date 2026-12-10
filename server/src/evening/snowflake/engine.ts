import { randomBytes, randomInt } from 'node:crypto'
import type { PoolClient } from 'pg'
import { snowflakeRules, type SnowflakeAvatar } from './rules.js'

export class SnowflakeApiError extends Error {
  status: number
  constructor(message: string, status = 400) {
    super(message)
    this.status = status
  }
}

export type SnowflakeBody = {
  code?: string
  token?: string
  name?: string
  avatar?: string
  action?: string
  target?: string
  round?: number
}

type RoomRow = {
  id: string
  code: string
  stage: 'lobby' | 'round' | 'results' | 'finished'
  round: number
  deadline: string | number | null
  host_player_id: string | null
  moves_json: unknown
  winners_json: unknown
  version: number
  touched_at: string | number
}

type PlayerRow = {
  id: string
  room_id: string
  token: string
  name: string
  avatar: string
  balance: number
  change: number
}

type Move = { action: 'attack' | 'defend' | 'save'; target?: string }

function fail(message: string, status = 400): never {
  throw new SnowflakeApiError(message, status)
}

function requireRule(condition: unknown, message: string, status = 400): asserts condition {
  if (!condition) fail(message, status)
}

function now() {
  return Date.now()
}

function num(value: string | number | null | undefined) {
  if (value == null) return null
  return typeof value === 'number' ? value : Number(value)
}

function hexCode() {
  return randomBytes(3).toString('hex').toUpperCase()
}

function tokenOf() {
  return crypto.randomUUID()
}

function asMoves(value: unknown): Record<string, Move> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return value as Record<string, Move>
}

function asWinners(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.map(String)
}

function profile(data: SnowflakeBody) {
  const name = typeof data.name === 'string' ? data.name.trim() : ''
  requireRule(name.length >= 1 && name.length <= 18, 'Имя должно содержать от 1 до 18 символов.')
  requireRule(
    snowflakeRules.avatars.includes(data.avatar as SnowflakeAvatar),
    'Выбери аватар.',
  )
  return { name, avatar: data.avatar as SnowflakeAvatar }
}

function view(room: RoomRow, players: PlayerRow[], player: PlayerRow) {
  const moves = asMoves(room.moves_json)
  return {
    code: room.code,
    stage: room.stage,
    round: room.round,
    deadline: num(room.deadline),
    players: players.map(({ id, name, avatar, balance }) => ({
      id,
      name,
      avatar,
      out: balance === 0,
    })),
    me: player.id,
    host: room.host_player_id === player.id,
    hostId: room.host_player_id,
    balance: player.balance,
    change: player.change,
    submitted: Boolean(moves[player.id]),
    winners: asWinners(room.winners_json),
  }
}

async function lockRoom(client: PoolClient, code: string) {
  const found = await client.query<RoomRow>(
    'SELECT * FROM lsf_rooms WHERE code = $1 FOR UPDATE',
    [code.toUpperCase()],
  )
  return found.rows[0] ?? null
}

async function roomPlayers(client: PoolClient, roomId: string) {
  const found = await client.query<PlayerRow>(
    'SELECT * FROM lsf_players WHERE room_id = $1 ORDER BY joined_at ASC',
    [roomId],
  )
  return found.rows
}

async function saveRoom(
  client: PoolClient,
  room: RoomRow,
  patch: Partial<{
    stage: RoomRow['stage']
    round: number
    deadline: number | null
    host_player_id: string | null
    moves_json: Record<string, Move>
    winners_json: string[]
  }>,
) {
  const updated = await client.query<RoomRow>(
    `UPDATE lsf_rooms
     SET stage = $2, round = $3, deadline = $4, host_player_id = $5,
         moves_json = $6::jsonb, winners_json = $7::jsonb,
         version = version + 1, touched_at = $8
     WHERE id = $1
     RETURNING *`,
    [
      room.id,
      patch.stage ?? room.stage,
      patch.round ?? room.round,
      patch.deadline !== undefined ? patch.deadline : num(room.deadline),
      patch.host_player_id !== undefined ? patch.host_player_id : room.host_player_id,
      JSON.stringify(patch.moves_json ?? asMoves(room.moves_json)),
      JSON.stringify(patch.winners_json ?? asWinners(room.winners_json)),
      now(),
    ],
  )
  return updated.rows[0]
}

async function persistPlayers(client: PoolClient, players: PlayerRow[]) {
  for (const player of players) {
    await client.query('UPDATE lsf_players SET balance = $2, change = $3 WHERE id = $1', [
      player.id,
      player.balance,
      player.change,
    ])
  }
}

function resolveRoundInMemory(room: RoomRow, players: PlayerRow[]) {
  const moves = asMoves(room.moves_json)
  const opening = new Map(players.map((player) => [player.id, player.balance]))
  const remaining = new Map(opening)
  const changes = new Map(players.map((player) => [player.id, 0]))
  const fighters = Object.entries(moves).filter(([, move]) => move.action === 'attack')
  while (fighters.length) {
    const index = randomInt(fighters.length)
    const [[attacker, { target }]] = fighters.splice(index, 1)
    if (!target || !remaining.has(target) || moves[target]?.action === 'defend') continue
    const stolen = Math.min(remaining.get(target)!, randomInt(1, 4))
    remaining.set(target, remaining.get(target)! - stolen)
    changes.set(target, changes.get(target)! - stolen)
    changes.set(attacker, changes.get(attacker)! + stolen)
  }
  for (const player of players) {
    const openingBalance = opening.get(player.id)!
    const survived = remaining.get(player.id)! > 0
    player.balance = survived
      ? openingBalance + changes.get(player.id)! + Number(moves[player.id]?.action === 'save')
      : 0
    player.change = player.balance - openingBalance
  }
  const active = players.filter((player) => player.balance > 0)
  let stage: RoomRow['stage'] = 'results'
  let winners: string[] = []
  if (active.length <= 1 || room.round >= snowflakeRules.maxRounds) {
    const best = Math.max(0, ...active.map((player) => player.balance))
    winners = active.filter((player) => player.balance === best).map((player) => player.id)
    stage = 'finished'
  }
  return { players, stage, winners, deadline: null as number | null }
}

async function resolveRound(client: PoolClient, room: RoomRow, players: PlayerRow[]) {
  if (room.stage !== 'round') return { room, players }
  const resolved = resolveRoundInMemory(room, players)
  await persistPlayers(client, resolved.players)
  const nextRoom = await saveRoom(client, room, {
    stage: resolved.stage,
    deadline: resolved.deadline,
    winners_json: resolved.winners,
    moves_json: asMoves(room.moves_json),
  })
  return { room: nextRoom, players: resolved.players }
}

async function nextRound(client: PoolClient, room: RoomRow) {
  return saveRoom(client, room, {
    round: room.round + 1,
    moves_json: {},
    stage: 'round',
    deadline: now() + snowflakeRules.turnSeconds * 1000,
  })
}

async function tick(client: PoolClient, room: RoomRow, players: PlayerRow[]) {
  if (room.stage === 'round' && num(room.deadline) != null && now() >= num(room.deadline)!) {
    return resolveRound(client, room, players)
  }
  return { room, players }
}

async function leaveRoom(client: PoolClient, room: RoomRow, players: PlayerRow[], player: PlayerRow) {
  if (room.stage === 'finished') {
    await client.query('DELETE FROM lsf_players WHERE id = $1', [player.id])
    const left = await roomPlayers(client, room.id)
    if (!left.length) await client.query('DELETE FROM lsf_rooms WHERE id = $1', [room.id])
    return
  }
  await client.query('DELETE FROM lsf_players WHERE id = $1', [player.id])
  const remaining = await roomPlayers(client, room.id)
  if (!remaining.length) {
    await client.query('DELETE FROM lsf_rooms WHERE id = $1', [room.id])
    return
  }
  const moves = asMoves(room.moves_json)
  delete moves[player.id]
  let hostId = room.host_player_id
  if (hostId === player.id) hostId = remaining[0].id
  let nextRoom = await saveRoom(client, room, {
    host_player_id: hostId,
    moves_json: moves,
  })
  if (nextRoom.stage === 'lobby') return
  const active = remaining.filter((item) => item.balance > 0)
  if (active.length <= 1) {
    await saveRoom(client, nextRoom, {
      stage: 'finished',
      deadline: null,
      winners_json: active.map((item) => item.id),
    })
    return
  }
  if (nextRoom.stage === 'round' && Object.keys(asMoves(nextRoom.moves_json)).length === active.length) {
    await resolveRound(client, nextRoom, remaining)
  }
}

export async function handleSnowflake(
  client: PoolClient,
  op: string,
  data: SnowflakeBody,
  telegramId?: number | null,
) {
  if (op === 'create' || op === 'join') {
    const details = profile(data)
    if (op === 'create') {
      let code = ''
      for (let attempt = 0; attempt < 16; attempt += 1) {
        const candidate = hexCode()
        const exists = await client.query('SELECT 1 FROM lsf_rooms WHERE code = $1', [candidate])
        if (!exists.rowCount) {
          code = candidate
          break
        }
      }
      requireRule(code, 'Не удалось создать код комнаты.', 503)
      const roomId = crypto.randomUUID()
      const playerId = crypto.randomUUID()
      const token = tokenOf()
      const touched = now()
      await client.query(
        `INSERT INTO lsf_rooms (id, code, stage, round, deadline, host_player_id, moves_json, winners_json, touched_at, created_at)
         VALUES ($1, $2, 'lobby', 0, NULL, NULL, '{}'::jsonb, '[]'::jsonb, $3, $3)`,
        [roomId, code, touched],
      )
      await client.query(
        `INSERT INTO lsf_players (id, room_id, token, name, avatar, balance, change, telegram_id, joined_at)
         VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8)`,
        [
          playerId,
          roomId,
          token,
          details.name,
          details.avatar,
          snowflakeRules.startingBalance,
          telegramId ?? null,
          touched,
        ],
      )
      await client.query('UPDATE lsf_rooms SET host_player_id = $2 WHERE id = $1', [roomId, playerId])
      const room = (await lockRoom(client, code))!
      const players = await roomPlayers(client, roomId)
      return { token, view: view(room, players, players[0]) }
    }

    const code = String(data.code ?? '').toUpperCase()
    const room = await lockRoom(client, code)
    requireRule(room, 'Комната не найдена.', 404)
    requireRule(room.stage === 'lobby', 'Игра уже началась.', 409)
    const players = await roomPlayers(client, room.id)
    requireRule(players.length < snowflakeRules.maxPlayers, 'Комната заполнена.', 409)
    requireRule(
      !players.some((p) => p.name.toLowerCase() === details.name.toLowerCase()),
      'Это имя уже занято.',
      409,
    )
    const playerId = crypto.randomUUID()
    const token = tokenOf()
    const touched = now()
    await client.query(
      `INSERT INTO lsf_players (id, room_id, token, name, avatar, balance, change, telegram_id, joined_at)
       VALUES ($1, $2, $3, $4, $5, $6, 0, $7, $8)`,
      [
        playerId,
        room.id,
        token,
        details.name,
        details.avatar,
        snowflakeRules.startingBalance,
        telegramId ?? null,
        touched,
      ],
    )
    await client.query('UPDATE lsf_rooms SET touched_at = $2, version = version + 1 WHERE id = $1', [
      room.id,
      touched,
    ])
    const nextPlayers = await roomPlayers(client, room.id)
    const me = nextPlayers.find((p) => p.token === token)!
    const refreshed = (await lockRoom(client, code))!
    return { token, view: view(refreshed, nextPlayers, me) }
  }

  const code = String(data.code ?? '').toUpperCase()
  let room = await lockRoom(client, code)
  requireRule(typeof data.token === 'string' && room, 'Комната или игрок не найдены.', 404)
  let players = await roomPlayers(client, room!.id)
  const player = players.find((item) => item.token === data.token)
  requireRule(player, 'Комната или игрок не найдены.', 404)
  ;({ room, players } = await tick(client, room!, players))
  await client.query('UPDATE lsf_rooms SET touched_at = $2 WHERE id = $1', [room.id, now()])

  if (op === 'leave') {
    await leaveRoom(client, room, players, player!)
    return { left: true }
  }
  if (op === 'profile') {
    requireRule(room.stage === 'lobby', 'Аватар можно менять в лобби.', 409)
    const details = profile(data)
    await client.query('UPDATE lsf_players SET name = $2, avatar = $3 WHERE id = $1', [
      player!.id,
      details.name,
      details.avatar,
    ])
    players = await roomPlayers(client, room.id)
  } else if (op === 'start') {
    requireRule(player!.id === room.host_player_id && room.stage === 'lobby', 'Начать игру может ведущий.', 409)
    requireRule(
      players.length >= snowflakeRules.minPlayers,
      `Для старта нужно минимум ${snowflakeRules.minPlayers} игрока.`,
      409,
    )
    room = await nextRound(client, room)
  } else if (op === 'next') {
    requireRule(player!.id === room.host_player_id && room.stage === 'results', 'Следующий раунд запускает ведущий.', 409)
    room = await nextRound(client, room)
  } else if (op === 'move') {
    requireRule(
      room.stage === 'round' && player!.balance > 0 && !asMoves(room.moves_json)[player!.id],
      'Ход недоступен.',
      409,
    )
    if (data.round != null && data.round !== room.round) {
      fail('Раунд уже сменился.', 409)
    }
    requireRule(['attack', 'defend', 'save'].includes(String(data.action)), 'Неизвестный ход.')
    if (data.action === 'attack') {
      requireRule(
        players.some((item) => item.id === data.target && item.id !== player!.id && item.balance > 0),
        'Выбери соперника.',
      )
    }
    const moves = { ...asMoves(room.moves_json), [player!.id]: { action: data.action as Move['action'], target: data.target } }
    room = await saveRoom(client, room, { moves_json: moves })
    const active = players.filter((item) => item.balance > 0)
    if (Object.keys(moves).length === active.length) {
      ;({ room, players } = await resolveRound(client, room, players))
    }
  } else {
    requireRule(op === 'state', 'Неизвестное действие.', 404)
  }

  const me = players.find((item) => item.id === player!.id)!
  return view(room, players, me)
}

export async function cleanupSnowflakeRooms(client: PoolClient) {
  const cutoff = now() - 6 * 3600000
  await client.query('DELETE FROM lsf_rooms WHERE touched_at < $1', [cutoff])
}

export async function tickDueSnowflakeRounds(client: PoolClient) {
  const due = await client.query<RoomRow>(
    `SELECT * FROM lsf_rooms WHERE stage = 'round' AND deadline IS NOT NULL AND deadline <= $1 FOR UPDATE SKIP LOCKED`,
    [now()],
  )
  for (const room of due.rows) {
    const players = await roomPlayers(client, room.id)
    await resolveRound(client, room, players)
  }
}
