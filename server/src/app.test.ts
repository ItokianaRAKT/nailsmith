import { expect, it } from 'vitest'
import { seedInventory } from '../../src/store/seed'
import { createApp } from './app'
import { openDb } from './db/db'

const origin = 'http://localhost:5173'
function setup() {
  const app = createApp({ db: openDb(':memory:') })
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
