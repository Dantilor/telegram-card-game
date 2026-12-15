import type { PoolClient } from 'pg'
import { play, Fault } from './engine.js'

export { Fault }

type BunkerAction = Record<string, unknown> & {
  type: string
  code?: string
  secret?: string
  name?: string
  scenario?: number
  step?: number
}

type RoomRow = {
  code: string
  state: unknown
  version: number
  expires_at: string | number
}

function asBody(state: unknown): string {
  return typeof state === 'string' ? state : JSON.stringify(state)
}

function makeDb(client: PoolClient) {
  return {
    async load(code: string) {
      const res = await client.query<RoomRow>(
        `SELECT code, state, version, expires_at
           FROM bunker_rooms
          WHERE code = $1
          FOR UPDATE`,
        [code],
      )
      const row = res.rows[0]
      if (!row) return undefined
      return {
        code: row.code,
        body: asBody(row.state),
        version: row.version,
        expires: Number(row.expires_at),
      }
    },
    async write(code: string, body: string, expires: number, version?: number) {
      const parsed = JSON.parse(body) as {
        host?: number
        players?: Array<{ id: number; name: string; secret: string; seen: number }>
      }
      if (version === undefined) {
        const inserted = await client.query(
          `INSERT INTO bunker_rooms (code, state, host, version, touched_at, created_at, expires_at)
           VALUES ($1, $2::jsonb, $3, 1, $4, $4, $5)
           ON CONFLICT (code) DO NOTHING
           RETURNING id`,
          [code, body, parsed.host ?? null, Date.now(), expires],
        )
        if (!inserted.rows[0]) return false
        const roomId = inserted.rows[0].id as string
        for (const p of parsed.players ?? []) {
          await client.query(
            `INSERT INTO bunker_players (room_id, player_key, token, name, avatar, seen, joined_at)
             VALUES ($1, $2, $3, $4, 0, $5, $5)
             ON CONFLICT (room_id, player_key) DO UPDATE
               SET token = EXCLUDED.token, name = EXCLUDED.name, seen = EXCLUDED.seen`,
            [roomId, p.id, p.secret, p.name, p.seen],
          )
        }
        return true
      }
      const updated = await client.query(
        `UPDATE bunker_rooms
            SET state = $2::jsonb,
                host = $3,
                version = version + 1,
                touched_at = $4,
                expires_at = $5
          WHERE code = $1 AND version = $6
          RETURNING id`,
        [code, body, parsed.host ?? null, Date.now(), expires, version],
      )
      if (!updated.rows[0]) return false
      const roomId = updated.rows[0].id as string
      const keys = (parsed.players ?? []).map((p) => p.id)
      await client.query(
        `DELETE FROM bunker_players
          WHERE room_id = $1 AND NOT (player_key = ANY($2::int[]))`,
        [roomId, keys],
      )
      for (const p of parsed.players ?? []) {
        await client.query(
          `INSERT INTO bunker_players (room_id, player_key, token, name, avatar, seen, joined_at)
           VALUES ($1, $2, $3, $4, 0, $5, $5)
           ON CONFLICT (room_id, player_key) DO UPDATE
             SET token = EXCLUDED.token, name = EXCLUDED.name, seen = EXCLUDED.seen`,
          [roomId, p.id, p.secret, p.name, p.seen],
        )
      }
      return true
    },
  }
}

export async function handleBunker(client: PoolClient, action: BunkerAction) {
  return play(makeDb(client), action)
}

export async function cleanupExpiredBunkerRooms(client: PoolClient, now = Date.now()) {
  await client.query(`DELETE FROM bunker_rooms WHERE expires_at <= $1`, [now])
}
