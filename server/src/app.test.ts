import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { forgeContent } from '../../src/schemas/forge.schema'
import { seedInventory } from '../../src/store/seed'
import { createApp } from './app'
import { openDb } from './db/db'

const origin = 'http://localhost:5173'
let dir: string
let slyPath: string

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'nailsmith-'))
  slyPath = join(dir, 'sly.db')
})
afterEach(() => {
  rmSync(dir, { recursive: true })
  vi.restoreAllMocks()
})

function setup() {
  const app = createApp({ db: openDb(':memory:'), slyPath, providers: [] })
  return (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
    app.request(path, {
      method,
      headers: { origin, 'content-type': 'application/json', ...headers },
      body: body === undefined ? null : JSON.stringify(body),
    })
}

it('answers 404 before the first save, then returns what was saved', async () => {
  const call = setup()
  expect((await call('GET', '/api/inventory')).status).toBe(404)
  const saved = await call('PUT', '/api/inventory', seedInventory)
  expect(saved.status).toBe(200)
  expect(await saved.json()).toEqual(seedInventory)

  const edited = structuredClone(seedInventory)
  edited.personal.fullName = "Robert'); DROP TABLE inventory;--"
  await call('PUT', '/api/inventory', edited)
  expect(await (await call('GET', '/api/inventory')).json()).toEqual(edited)
})

it('refuses invalid inventories and keeps the saved one', async () => {
  const call = setup()
  await call('PUT', '/api/inventory', seedInventory)
  const bad = structuredClone(seedInventory)
  bad.personal.portfolio = 'javascript:alert(1)'
  expect((await call('PUT', '/api/inventory', bad)).status).toBe(400)
  expect((await call('PUT', '/api/inventory', { ...seedInventory, admin: true })).status).toBe(400)
  expect((await call('PUT', '/api/inventory')).status).toBe(400)
  expect((await call('PUT', '/api/inventory', 'x'.repeat(256 * 1024))).status).toBe(413)
  expect(await (await call('GET', '/api/inventory')).json()).toEqual(seedInventory)
})

it('only opens up to the local frontend', async () => {
  const call = setup()
  const allowed = await call('GET', '/api/inventory')
  expect(allowed.headers.get('access-control-allow-origin')).toBe(origin)
  expect(allowed.headers.get('x-content-type-options')).toBe('nosniff')
  const other = await call('GET', '/api/inventory', undefined, { origin: 'https://evil.example' })
  expect(other.headers.get('access-control-allow-origin')).not.toBe('https://evil.example')
  expect((await call('GET', 'http://evil.example/api/inventory')).status).toBe(403)
})

it('reads Sly offers without touching its database', async () => {
  const call = setup()
  const read = async () => (await call('GET', '/api/sly-opportunities')).json()
  expect(await read()).toEqual({ available: false, items: [] })

  const sly = new DatabaseSync(slyPath)
  sly.exec(`CREATE TABLE opportunities (id TEXT, title TEXT, organization TEXT, location TEXT, published_at TEXT,
    details TEXT, score INTEGER, reasons TEXT, url TEXT, ignored INTEGER)`)
  const insert = sly.prepare(`INSERT INTO opportunities VALUES (?, ?, 'Zephyr', 'Lyon', '2026-12-01', '["CDI"]', ?, '[]', ?, ?)`)
  insert.run('low', 'Dev Go', 40, 'javascript:alert(1)', 0)
  insert.run('high', 'Dev TypeScript', 90, 'https://jobs.example/1', 0)
  insert.run('hidden', 'Dev PHP', 99, 'https://jobs.example/2', 1)
  sly.close()
  const before = readFileSync(slyPath)

  expect(await read()).toMatchObject({
    available: true,
    items: [
      { id: 'high', url: 'https://jobs.example/1', description: 'Zephyr\nLyon\nCDI' },
      { id: 'low', url: '' },
    ],
  })
  expect(readFileSync(slyPath).equals(before)).toBe(true)
})

it('treats an unexpected Sly database as unavailable', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  new DatabaseSync(slyPath).close()
  expect(await (await setup()('GET', '/api/sly-opportunities')).json()).toEqual({ available: false, items: [] })
})

it('validates and rate-limits forge requests', async () => {
  const call = setup()
  const request = { ...forgeContent(seedInventory), language: 'fr', offer: null, selectedIds: [] }
  expect((await call('POST', '/api/forge', request)).status).toBe(200)
  expect((await call('POST', '/api/forge', { ...request, language: 'de' })).status).toBe(400)
  expect((await call('POST', '/api/forge', { ...request, email: 'a@b.fr' })).status).toBe(400)
  // What another website can send without a CORS preflight.
  const foreign = { origin: 'https://evil.example', 'content-type': 'text/plain' }
  expect((await call('POST', '/api/forge', request, foreign)).status).toBe(403)

  const statuses = await Promise.all(Array.from({ length: 30 }, async () => (await call('POST', '/api/forge', request)).status))
  expect(statuses.filter((status) => status === 429)).toHaveLength(3)
})
