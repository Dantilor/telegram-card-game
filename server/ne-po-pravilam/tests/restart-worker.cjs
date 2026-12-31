'use strict'
const { Pool } = require('pg')
const db = new URL(process.env.LOCAL_DATABASE_URL)
if (db.hostname !== '127.0.0.1' || db.pathname !== '/gnh_web_local') throw Error('Local test database required')
const pool = new Pool({ connectionString: db.href, options: '-c role=gnh_app' })
const server = require('../../' + process.argv[2] + '/show/rooms.cjs')
const dispatch = server.using(pool)
process.on('message', async ({ n, action, time }) => {
  if (time) server.clock = () => time
  try { process.send({ n, reply: await dispatch(action) }) }
  catch (e) { process.send({ n, error: e.message }) }
})
