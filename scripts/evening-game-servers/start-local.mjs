#!/usr/bin/env node
/**
 * Local-only in-memory room servers for «Вечер под ёлкой».
 * Does not touch production API / Timeweb / ENV.
 *
 * Mystery:   http://127.0.0.1:45171  (POST /api)
 * Snowflake: http://127.0.0.1:45172  (POST /api/*)
 */
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const mystery = spawn(process.execPath, ['server.js'], {
  cwd: path.join(root, 'mystery'),
  env: { ...process.env, PORT: process.env.MYSTERY_PORT || '45171' },
  stdio: 'inherit',
})
const snowflake = spawn(process.execPath, ['server.js'], {
  cwd: path.join(root, 'snowflake'),
  env: { ...process.env, PORT: process.env.SNOWFLAKE_PORT || '45172' },
  stdio: 'inherit',
})

function shutdown() {
  mystery.kill('SIGTERM')
  snowflake.kill('SIGTERM')
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
