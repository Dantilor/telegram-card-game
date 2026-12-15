/**
 * Apply only 027_v_teme.sql to local gnh_web_local.
 * Does not touch production. Forces client_encoding UTF8.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const url =
  process.env.LOCAL_DATABASE_URL ||
  'postgresql://gnh_local:gnh_local_dev@127.0.0.1:55432/gnh_web_local'
if (!/gnh_web_local/.test(url) || /timeweb|supabase|staging/i.test(url)) {
  console.error('Refusing: not a local gnh_web_local URL')
  process.exit(1)
}

const sql = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../db/migrations/027_v_teme.sql'),
  'utf8',
)
const client = new pg.Client({ connectionString: url })
await client.connect()
await client.query("SET client_encoding TO 'UTF8'")
await client.query(sql)
const tables = await client.query(
  "select tablename from pg_tables where schemaname='public' and tablename like 'vteme%' order by 1",
)
console.log('OK 027', tables.rows)
await client.end()
