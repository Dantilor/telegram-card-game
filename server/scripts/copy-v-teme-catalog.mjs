/**
 * tsc does not emit JSON. Keep the secret catalog beside dist/v-teme/engine.js.
 * The file is server-only and must not be copied into the web public folder.
 */
import { cpSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const from = path.join(serverRoot, 'src', 'v-teme', 'catalog.json')
const toDir = path.join(serverRoot, 'dist', 'v-teme')
mkdirSync(toDir, { recursive: true })
cpSync(from, path.join(toDir, 'catalog.json'))
