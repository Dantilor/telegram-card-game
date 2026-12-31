'use strict'
const {readFileSync} = require('node:fs')
const {join} = require('node:path')
const assert = require('node:assert/strict')

// Only use an explicitly isolated localhost DB. Without the fixture, run SQL
// against the project's in-process PostgreSQL dev dependency.
async function testDatabase(t) {
  if (process.env.GNH_LOCAL_DATABASE === '1' && process.env.LOCAL_DATABASE_URL) {
    const url = new URL(process.env.LOCAL_DATABASE_URL)
    assert.equal(url.hostname, '127.0.0.1')
    assert.equal(url.pathname, '/gnh_web_local')
    const {Pool} = require('pg')
    const db = new Pool({connectionString:url.href})
    t.after(() => db.end())
    return db
  }
  const {PGlite} = await import('@electric-sql/pglite')
  const db = new PGlite()
  t.after(() => db.close())
  await db.exec(readFileSync(join(__dirname,'../../db/migrations/031_ne_po_pravilam.sql'),'utf8'))
  // PGlite provides one physical session. Lease it exclusively until COMMIT.
  let tail = Promise.resolve()
  const connect = async () => {
    const prev = tail
    let release
    tail = new Promise(done => {release=done})
    await prev
    return {
      async query(sql,args) {
        const res = await db.query(sql,args)
        return {...res,rowCount:res.affectedRows}
      },
      release,
    }
  }
  return {
    connect,
    async query(sql,args) {
      const conn=await connect()
      try{return await conn.query(sql,args)}finally{conn.release()}
    },
  }
}
module.exports={testDatabase}
