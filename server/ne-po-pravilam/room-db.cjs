'use strict'
const { randomInt } = require('node:crypto')
const { isDeepStrictEqual } = require('node:util')

const missing = () => Error('Комната не найдена. Проверь код.')
const lifetime = "interval '24 hours'"
const expiryJobs = new WeakMap()

async function cleanup(pool, platform) {
  // Bound maintenance work, skipping rooms currently being played.
  await pool.query(`DELETE FROM public.npp_rooms WHERE platform=$1 AND code IN (
    SELECT code FROM public.npp_rooms WHERE platform=$1 AND expires_at <= now()
    ORDER BY expires_at LIMIT 250 FOR UPDATE SKIP LOCKED)`, [platform])
}

function schedule(pool, platform) {
  let jobs = expiryJobs.get(pool)
  if (!jobs) expiryJobs.set(pool, jobs = new Set())
  if (jobs.has(platform)) return
  jobs.add(platform)
  const timer = setInterval(() => {
    if (pool.ended) { clearInterval(timer); return }
    cleanup(pool, platform).catch(e => console.error('[show:cleanup]',platform,e.code || e.name))
  }, 10 * 60_000)
  timer.unref()
}

async function transaction(pool, fn) {
  const client = await pool.connect()
  let discard = false
  try {
    await client.query('BEGIN')
    const result = await fn(client)
    await client.query('COMMIT')
    return result
  } catch (e) {
    try { await client.query('ROLLBACK') }
    catch { discard = true }
    throw e
  } finally {
    client.release(discard)
  }
}

// Load only this game's players. Always lock profiles in the same order if a
// device participates in two rooms. History and awards commit with the move.
async function profiles(client, service, state, cmd) {
  const { platform, progress, drawStore } = service
  const keys = new Set(Object.values(state.room?._seats || {}))
  if (cmd.joining || cmd.action === 'progress') keys.add(cmd.key)
  for (const key of keys) if (!key?.startsWith('demo-')) keys.delete(key)
  const seed = {version:1, history:{}, accounts:{}}
  const before = new Map()
  if (keys.size) {
    const { rows } = await client.query(`SELECT player_key, data FROM public.npp_profiles
      WHERE platform=$1 AND player_key=ANY($2::text[]) ORDER BY player_key` +
      (cmd.action === 'progress' ? '' : ' FOR UPDATE'), [platform,[...keys]])
    for (const row of rows) before.set(row.player_key,row.data)
    for (const key of keys) {
      const row = before.get(key) || drawStore.entry(key)
      if (row.history) seed.history[key] = row.history
      if (row.account) seed.accounts[key] = row.account
    }
  }
  const store = progress.open(null,seed)
  return {
    store,
    async save() {
      for (const key of [...keys].sort()) {
        const row = store.entry(key)
        const old = before.get(key)
        if (old && isDeepStrictEqual(old.account,row.account) && isDeepStrictEqual(old.history,row.history)) continue
        if (!old && !row.account && !row.history) continue
        await client.query(`INSERT INTO public.npp_profiles (platform,player_key,data) VALUES ($1,$2,$3)
          ON CONFLICT (platform,player_key) DO UPDATE SET data=EXCLUDED.data`,[platform,key,row])
      }
    },
  }
}

async function read(db, platform, code, lock) {
  const { rows } = await db.query(`SELECT state, revision FROM public.npp_rooms
    WHERE platform=$1 AND code=$2 AND expires_at > clock_timestamp()` + (lock?' FOR UPDATE':''), [platform,code])
  if (!rows.length) throw missing()
  return rows[0]
}

async function create(client, service, cmd) {
  const { platform } = service
  for (let attempt=0;attempt<12;attempt++) {
    cmd.code = String(randomInt(100000,1000000))
    const { rowCount } = await client.query(`INSERT INTO public.npp_rooms
      (platform,code,creation_key,state,revision,expires_at) VALUES ($1,$2,$3,'{}',0,now()+${lifetime})
      ON CONFLICT DO NOTHING`, [platform,cmd.code,cmd.creation])
    if (rowCount) return {sessions:{}}
    if (cmd.creation) {
      const {rows} = await client.query(`SELECT code,state,expires_at>now() AS valid FROM public.npp_rooms
        WHERE platform=$1 AND creation_key=$2 FOR UPDATE`,[platform,cmd.creation])
      if (rows.length) {
        if (!rows[0].valid) throw missing()
        cmd.code=rows[0].code
        return rows[0].state
      }
    }
  }
  throw Error('Попробуй создать комнату ещё раз.')
}

function using(service, pool) {
  const {platform} = service
  schedule(pool,platform)
  return async body => {
    const cmd = service.command(body)
    if (cmd.action === 'progress') {
      const {store} = await profiles(pool,service,{},cmd)
      return service.step({},cmd,store)
    }
    if (cmd.action === 'look' || cmd.action === 'poll') {
      const {state,revision} = await read(pool,platform,cmd.code,false)
      if (cmd.action === 'look') return service.step(state,cmd)
      const player = state.sessions[cmd.session]
      if (!player) return {gone:true}
      // Most polls require just one SELECT. A snapshot can also trigger a timed
      // transition, random draw or score change. Recompute those under the lock.
      const fast = service.poll(state,player,cmd)
      if (fast) return {...fast,revision:Number(revision)}
    }
    return transaction(pool,async client => {
      const state = cmd.action === 'create' ? await create(client,service,cmd)
        : (await read(client,platform,cmd.code,true)).state
      if (!cmd.joining && !state.sessions[cmd.session]) return {gone:true}
      const {store,save} = await profiles(client,service,state,cmd)
      const reply = service.step(state,cmd,store)
      await save()
      if (!Object.keys(state.sessions).length) {
        await client.query('DELETE FROM public.npp_rooms WHERE platform=$1 AND code=$2',[platform,cmd.code])
        return reply
      }
      for (const seat of Object.values(state.sessions)) seat.progress=store.profile(state.room._seats[seat.id])
      const {rows} = await client.query(`UPDATE public.npp_rooms SET state=$3, revision=revision+1,
        expires_at=clock_timestamp()+${lifetime} WHERE platform=$1 AND code=$2 RETURNING revision`,
        [platform,cmd.code,JSON.stringify(state)])
      return {...reply,revision:Number(rows[0].revision)}
    })
  }
}
module.exports = {using, cleanup}
