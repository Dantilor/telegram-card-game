'use strict'
const { createHash, randomUUID } = require('node:crypto')
const { using, cleanup } = require('./room-db.cjs')

const digest = value => createHash('sha256').update(value).digest('hex')
const validKey = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{10,90}$/.test(value)
const heartbeat = 20_000
// A sampled heartbeat can precede a disconnect by almost one interval.
const grace = 5 * 60_000 + heartbeat
const wallTime = () => Math.floor(performance.timeOrigin + performance.now())

function command(input, platform) {
  const { action, data = {}, profileKey, requestId } = input
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Проверь данные игрока.')
  const joining = action === 'create' || action === 'join'
  const client = validKey(profileKey) ? digest(profileKey) : null
  const key = client && 'demo-' + client
  if (requestId !== undefined && (typeof requestId !== 'string' || !/^[a-zA-Z0-9_-]{24,90}$/.test(requestId)))
    throw Error('Повторите действие.')
  // New clients send a fresh random nonce for each action. Only a retry reuses it.
  // Recovery always needs a private token, never just a room code or display name.
  const entry = joining && requestId && client && digest([platform,action,client,requestId].join('/'))
  const code = action === 'create' ? undefined : String(input.code || '')
  const token = joining ? (entry ? digest(entry + '/' + (code || 'host')) : randomUUID()) : input.token
  const session = typeof token === 'string' && token ? digest(token) : ''
  return { action, code, data:{...data}, client, key, joining, token, session,
    creation:action === 'create' && entry ? digest(entry) : null,
    nonce:requestId && digest(requestId) }
}

function createService({ platform, Lobby, showFlow, progress, folder }) {
  // Existing on-disk statistics, if configured, are a seed for first use only.
  const server = { platform, clock:wallTime, showFlow, drawStore:progress.open(folder), progress }
  function revoke(state,id) {
    for (const [hash,seat] of Object.entries(state.sessions)) {
      if (seat.id !== id) continue
      delete state.sessions[hash]
      // Do not admit a delayed retry of the original join after leave or kick.
      const retired = state.retired ??= []
      retired.push(hash)
      if (retired.length > 64) retired.shift()
    }
  }

  function remove(state, id, store, now) {
    const { room } = state
    Lobby.apply(room,id,'leave',{},now)
    showFlow.update(room,'leave',id,null,store,now)
    revoke(state,id)
  }

  function presence(state, current, store, now, time) {
    const others = Object.values(state.sessions).filter(p => p !== current)
    // An interruption affecting the entire table (including an API restart)
    // gives everyone a full reconnect window when the first player returns.
    if (time - current.seen >= 60000 && others.every(p => time - p.seen >= 60000)) {
      for (const p of others) p.seen = time
    }
    if (time - current.seen >= heartbeat) current.seen = time
    for (const p of others) if (time - p.seen > grace) remove(state,p.id,store,now)
  }

  function step(state, cmd, store, time = wallTime()) {
    const {action, token, session, nonce, client, key, data} = cmd
    const now = server.clock()
    if (action === 'progress') return { progress:store.profile(key) }
    const { sessions } = state
    let player = sessions[session]
    if (action === 'look') {
      if (state.room.startAt || state.room.settings.locked) throw Error('Вход в комнату закрыт.')
      if (state.room.players.length >= state.room.settings.limit) throw Error('Все места заняты.')
      return {taken:state.room.players.map(p => p.avatar)}
    }

    if (cmd.joining && !player) {
      if ((action === 'create' && state.room) || state.retired?.includes(session)) return {gone:true}
      if (key && Object.values(state.room?._seats || {}).includes(key)) throw Error('Этот профиль уже в комнате.')
      const stats = store.profile(key)?.stats || {}
      if (data.avatar === undefined) {
        const used = state.room?.players || []
        data.avatar = Array.from({length:8},(_,i)=>i).find(i=>!used.some(p=>p.avatar===i))
      }
      const id = randomUUID()
      if (action === 'create') state.room = Lobby.make(cmd.code,id,data,stats)
      else Lobby.apply(state.room,id,'join',data,now,stats)
      player = sessions[session] = {id,seen:time,recent:[]}
      showFlow.update(state.room,action,id,client,store,now)
      store.wear(key,data.title || '')
    } else {
      if (!player) return {gone:true}
      const {id} = player
      const room = state.room
      presence(state,player,store,now,time)
      if (action === 'leave') {
        remove(state,id,store,now)
        return {gone:true}
      }
      if (!cmd.joining && action !== 'poll' && !(nonce && player.recent.includes(nonce))) {
        const account = room._seats?.[id]
        if (['play','finishTrial','finishEvent'].includes(action)) {
          showFlow.act(room,id,action,data,store,now)
        } else {
          Lobby.apply(room,id,action,data,now,store.profile(account)?.stats || {})
        }
        if (action === 'kick') {
          showFlow.update(room,'leave',data.id,null,store,now)
          revoke(state,data.id)
        } else showFlow.update(room,action,id,client,store,now)
        if (action === 'profile') store.wear(account,data.title || '')
        if (nonce) {
          player.recent.push(nonce)
          if (player.recent.length > 128) player.recent.shift()
        }
      }
    }
    const { id } = player
    const room = showFlow.snapshot(state.room,now,id,store)
    const personal = store.profile(state.room._seats?.[id])
    return {room,progress:personal,id,token,now,url:'/ne-po-pravilam?room='+room.code}
  }

  server.poll = (state,player,cmd) => {
    const time = wallTime()
    if (time-player.seen >= heartbeat || Object.values(state.sessions).some(p => time-p.seen > grace)) return
    const now = server.clock()
    const before = JSON.stringify(state.room)
    const room = showFlow.snapshot(state.room,now,player.id)
    if (before !== JSON.stringify(state.room)) return
    if (room.finale?.step === 'crown' && !state.room._round.earned) return
    return {room,progress:player.progress,id:player.id,token:cmd.token,now,url:'/ne-po-pravilam?room='+room.code}
  }
  server.command = body => command(body,platform)
  server.step = step
  server.using = pool => using(server,pool)
  server.cleanup = pool => cleanup(pool,platform)
  return server
}
module.exports = { createService }
