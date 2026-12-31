'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const express = require('express')

test('Лобби шоу — Premium, закрытая комната, восемь живых игроков и возврат после обрыва', async t => {
  const { showRouter } = await import('../../dist/routes/show.js')
  const database = await require('./database.cjs').testDatabase(t)
  const app = express()
  app.use(express.json())
  app.use('/unsigned', showRouter())
  app.use('/local', showRouter(async req => req.get('x-test') === 'host', database))
  const http = await new Promise(resolve => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server))
  })
  t.after(() => http.close())
  const url = 'http://127.0.0.1:' + http.address().port
  const tokens = []
  let code
  async function send(i, action, data = {}, status = 200, path = '/local') {
    const res = await fetch(url + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-test': i === 0 ? 'host' : 'guest' },
      body: JSON.stringify({ action, code, token: tokens[i], profileKey: 'lobby-test-' + i, data })
    })
    const reply = await res.json()
    assert.equal(res.status, status, action + ' ' + (reply.error || res.status))
    if (reply.token) tokens[i] = reply.token
    return reply
  }
  const player = i => ({ name: 'Участник ' + i })
  assert.equal((await send(0, 'create', player(0), 403, '/unsigned')).code, 'PREMIUM_REQUIRED')
  assert.equal((await send(1, 'create', player(1), 403)).code, 'PREMIUM_REQUIRED')
  await send(0, 'create', { ...player(0), bots: 2 }, 400)
  await send(1, 'join', player(1), 400)
  const host = await send(0, 'create', player(0))
  code = host.room.code
  assert.match(code, /^\d{6}$/)
  const settings = { limit: 8, seconds: 10, locked: true }
  await send(0, 'settings', settings)
  await send(1, 'look', {}, 400)
  await send(1, 'join', player(1), 400)
  await send(0, 'settings', { ...settings, locked: false })
  await send(1, 'join', { ...player(1), bot: true }, 400)
  await send(1, 'join', player(0), 400)
  const second = await send(1, 'join', player(1))
  await send(1, 'join', player(2), 400)
  await send(1, 'settings', settings, 400)
  await send(1, 'start', {}, 400)
  await send(0, 'start', {}, 400)
  await Promise.all([2, 3, 4, 5, 6, 7].map(i => send(i, 'join', player(i))))
  const { room } = await send(0, 'poll')
  assert.equal(room.players.length, 8)
  assert.equal(new Set(room.players.map(p => p.avatar)).size, 8)
  assert(room.players.every(p => !p.bot))
  await send(8, 'join', player(8), 400)
  await send(0, 'start', {}, 400)
  for (let i = 1; i < 8; i++) await send(i, 'ready')
  assert((await send(0, 'start')).room.startAt > 0)
  assert.equal((await send(0, 'cancel')).room.startAt, 0)
  await send(0, 'transfer', { id: second.id })
  assert.equal((await send(1, 'poll')).room.players[0].id, second.id)
  await send(0, 'kick', { id: second.id }, 400)
  await send(1, 'kick', { id: host.id })
  assert.equal((await send(0, 'poll')).gone, true)
  const back = await send(0, 'join', player(0))
  assert.notEqual(back.id, host.id)
  assert.equal(back.room.players.length, 8)
  await send(1, 'leave')
  assert.equal((await send(2, 'poll')).room.players.length, 7)
  for (const i of [0, 2, 3, 4, 5, 6, 7]) await send(i, 'leave')
  await send(8, 'look', {}, 400)
})
