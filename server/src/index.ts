import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { serve } from '@hono/node-server'
import { seedInventory } from '../../src/store/seed'
import { createApp } from './app'
import { openDb } from './db/db'
import { providersFromEnv } from './forge/providers'

// Runs from src/ or dist/: both sit right under server/.
const serverDir = join(import.meta.dirname, '..')
const dataDir = join(serverDir, 'data')
mkdirSync(dataDir, { recursive: true })

const db = openDb(join(dataDir, 'nailsmith.db'))
// Opt-in: the frontend adopts whatever the server holds, so an automatic seed would erase a resume kept in the browser.
if (process.argv.includes('--seed') && !db.getInventory()) db.saveInventory(seedInventory)

const providers = providersFromEnv(process.env)
console.log(`Forge engine: ${[...providers.map((p) => p.name), 'keywords'].join(', then ')}`)

const app = createApp({ db, slyPath: join(serverDir, '../../sly/server/data/sly.db'), providers })

// Local interface only: the API has no authentication.
serve({ fetch: app.fetch, hostname: '127.0.0.1', port: Number(process.env.PORT || 3002) }, ({ port }) =>
  console.log(`Nailsmith API: http://localhost:${port}`),
)
