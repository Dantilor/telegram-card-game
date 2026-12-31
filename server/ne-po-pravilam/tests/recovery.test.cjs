'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { worker } = require('./worker.cjs')
const { randomUUID } = require('node:crypto')
const { Pool } = require('pg')
if (!process.env.LOCAL_DATABASE_URL || process.env.GNH_LOCAL_DATABASE !== '1') {
  test.skip('Для теста с остановкой процесса нужен отдельный gnh_web_local', () => {})
  return
}
const url = new URL(process.env.LOCAL_DATABASE_URL)
assert.equal(url.hostname, '127.0.0.1')
assert.equal(url.pathname, '/gnh_web_local')
const pg = new Pool({ connectionString: url.href })
require('node:test').after(() => pg.end())

function entry(i, code) {
  return { action:code ? 'join' : 'create', code, requestId:randomUUID(),
    profileKey:randomUUID(), data:{name:'Игрок '+i} }
}
function move(player, action = 'poll', data = {}, requestId = randomUUID()) {
  return {action, code:player.room.code, token:player.token, data, requestId}
}
for(const [directory,platform] of [['ne-po-pravilam','mini'], ['web-party','web']]){
  test(platform+' · восстановление после остановки процесса, таймер, секреты и выход', async t=>{
    const a=worker(t,directory)
    const host=await a.send(entry(0))
    const code=host.room.code
    const players=[host,await a.send(entry(1,code)),await a.send(entry(2,code))]
    for(const p of players.slice(1)) await a.send(move(p,'ready'))
    const {startAt}= (await a.send(move(host,'start'))).room
    const now=startAt+40000
    for(const p of players)await a.send(move(p,'rulesReady',{startAt}),now)
    const before=await Promise.all(players.map(p=>a.send(move(p),now+14500)))
    assert.ok(before[0].room.trial)
    a.kill()
    const b=worker(t,directory)
    for(const [i,p] of players.entries()){
      const after=await b.send(move(p),now+14500)
      assert.equal(after.id,p.id)
      assert.deepEqual(after.room,before[i].room)
      assert.doesNotMatch(JSON.stringify(after.room), /"(_round|_seats|sessions|plan|db)"/)
    }
    const other=worker(t,platform==='web'?'ne-po-pravilam':'web-party')
    await assert.rejects(other.send(move(host)), /Комната не найдена/)
    assert.equal((await b.send({...move(host),token:randomUUID()})).gone,true)
    await b.send(move(host,'leave'),now+14900)
    assert.equal((await b.send(move(host))).gone,true)
    assert.equal((await b.send(move(players[1]),now+14900)).room.players[0].id,players[1].id)
  })
  test(platform+' · потерянный ответ, параллельный вход и повтор хода', async t=>{
    const a=worker(t,directory),b=worker(t,directory)
    const create=entry(0),host=await a.send(create)
    const same=await b.send(create)
    assert.equal(same.token,host.token)
    assert.equal(same.room.code,host.room.code)
    const code=host.room.code, login=entry(1,code)
    const [guest,again]=await Promise.all([a.send(login),b.send(login)])
    assert.equal(guest.token,again.token)
    const ready=move(guest,'ready')
    await Promise.all([a.send(ready),b.send(ready)])
    const poll=await a.send(move(host))
    assert.equal(poll.room.players.length,2)
    assert.equal(poll.room.players[1].ready,true)
    await b.send(move(host,'kick',{id:guest.id}))
    assert.equal((await a.send(move(guest))).gone,true)
    assert.equal((await a.send(login)).gone,true, 'late retry must not undo a kick')
    await a.send(move(host,'leave'))
    await assert.rejects(b.send(move(host)),/Комната не найдена/)
  })
  test(platform+' · сворачивание, таймаут одного игрока и обрыв у всех', async t=>{
    const a=worker(t,directory), host=await a.send(entry(0))
    const code=host.room.code
    const guest=await a.send(entry(1,code))
    async function offline(seconds,all=false){
      const params=[platform,code]
      const {rows:[{state}]}=await pg.query('SELECT state FROM public.npp_rooms WHERE platform=$1 AND code=$2',params)
      for (const seat of Object.values(state.sessions)) if(all || seat.id===guest.id) seat.seen=Date.now()-seconds*1000
      await pg.query('UPDATE public.npp_rooms SET state=$3 WHERE platform=$1 AND code=$2',[...params,state])
    }
    await offline(130)
    assert.equal((await a.send(move(host))).room.players.length,2)
    assert.equal((await a.send(move(guest))).id,guest.id)
    await offline(900,true)
    assert.equal((await a.send(move(guest))).room.players.length,2)
    assert.equal((await a.send(move(host))).id,host.id)
    // The last heartbeat can predate disconnection by up to 20 seconds.
    await offline(310)
    assert.equal((await a.send(move(host))).room.players.length,2)
    await offline(330)
    assert.equal((await a.send(move(host))).room.players.length,1)
    assert.equal((await a.send(move(guest))).gone,true)
  })
  test(platform+' · сбой записи не подтверждает ход и не портит комнату',async t=>{
    const a=worker(t,directory), host=await a.send(entry(0))
    const code=host.room.code, guest=await a.send(entry(1,code))
    const ready=move(guest,'ready')
    const name='reject_'+platform+'_'+code
    await pg.query('ALTER TABLE public.npp_rooms ADD CONSTRAINT '+name+" CHECK (platform <> '"+platform+"' OR code <> '"+code+"') NOT VALID")
    try { await assert.rejects(a.send(ready), /check constraint/) }
    finally { await pg.query('ALTER TABLE public.npp_rooms DROP CONSTRAINT '+name) }
    assert.equal((await a.send(move(host))).room.players[1].ready,false)
    assert.equal((await a.send(ready)).room.players[1].ready,true)
  })
  test(platform+' · удаление только просроченных комнат', async t=>{
    const a=worker(t,directory)
    const host=await a.send(entry(0))
    const code=host.room.code
    await pg.query("UPDATE public.npp_rooms SET expires_at=now()-interval '1 second' WHERE platform=$1 AND code=$2",[platform,code])
    await assert.rejects(a.send(move(host)),/Комната не найдена/)
    const fresh=await a.send(entry(1))
    const service=require('../../'+directory+'/show/rooms.cjs')
    await service.cleanup(pg)
    const old=await pg.query('SELECT code FROM public.npp_rooms WHERE platform=$1 AND code=$2',[platform,code])
    assert.equal(old.rowCount,0)
    assert.equal((await a.send(move(fresh))).id,fresh.id)
  })
}

test('Слоты и приватные данные недоступны публичным ролям, опрос не переписывает неизменную комнату',async t=>{
  const a=worker(t,'ne-po-pravilam')
  const create=entry(0),host=await a.send(create)
  const {code}=host.room
  const get=async()=> (await pg.query("SELECT revision,state FROM public.npp_rooms WHERE platform='mini' AND code=$1",[code])).rows[0]
  const before=await get()
  const data=JSON.stringify(before.state)
  for(const secret of [host.token,create.profileKey,create.requestId]) assert(!data.includes(secret))
  for(let i=0;i<5;i++)assert.equal((await a.send(move(host))).id,host.id)
  assert.equal((await get()).revision,before.revision)
  for(const role of ['anon','authenticated']){
    const client=await pg.connect()
    try {
      await client.query('SET ROLE '+role)
      for(const table of ['npp_rooms','npp_profiles']) {
        await assert.rejects(client.query('SELECT * FROM public.'+table),e=>e.code==='42501')
      }
    } finally {client.release(true)}
  }
})
