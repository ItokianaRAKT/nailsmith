// Runs the real frontend client against the API over HTTP, so any drift between both sides fails here.
import type { AddressInfo } from 'node:net'
import { serve } from '@hono/node-server'
import { expect, it } from 'vitest'
import { createApi } from '../../src/api/client'
import { forgeContent } from '../../src/schemas/forge.schema'
import { seedInventory } from '../../src/store/seed'
import { createApp } from './app'
import { openDb } from './db/db'

it('the frontend client accepts every response', async () => {
  const app = createApp({ db: openDb(':memory:'), slyPath: '/nonexistent', providers: [] })
  const server = serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 0 })
  await new Promise((resolve) => server.once('listening', resolve))
  const api = createApi(`http://127.0.0.1:${(server.address() as AddressInfo).port}`)
  try {
    expect(await api.getInventory()).toBeNull()
    expect(await api.putInventory(seedInventory)).toEqual(seedInventory)
    expect(await api.getInventory()).toEqual(seedInventory)

    const request = { ...forgeContent(seedInventory), language: 'en' as const, selectedIds: [] }
    const { selectedIds } = await api.forge({ ...request, offer: { title: 'Backend', description: 'Hono, SQLite' } })
    expect(selectedIds).toContain('sly')
    expect((await api.forge({ ...request, offer: null })).translations).toMatchObject({ Compétences: 'Skills' })
  } finally {
    server.close()
  }
})
