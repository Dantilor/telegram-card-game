import dns from 'node:dns'
import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

dns.setDefaultResultOrder('ipv4first')

const root = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(root, '../.env.local') })
dotenv.config({ path: path.join(root, '../.env') })

// IMPORTANT: dynamic import so ipv4first / env are set before any other module loads
await import('./main.js')