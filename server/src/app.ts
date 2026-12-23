import { Hono, type Context } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { cors } from 'hono/cors'
import { csrf } from 'hono/csrf'
import { HTTPException } from 'hono/http-exception'
import { secureHeaders } from 'hono/secure-headers'
import type { z } from 'zod'
import { forgeRequestSchema } from '../../src/schemas/forge.schema'
import { inventorySchema } from '../../src/schemas/nailsmith.schema'
import type { Db } from './db/db'
import { readSlyOpportunities } from './db/sly'
import { forge, forgeResultSchema } from './forge/forge'
import type { Provider } from './forge/providers'
import { rateLimit } from './security/rate-limit'

const WEB_ORIGIN = 'http://localhost:5173'
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

async function readBody<T>(c: Context, schema: z.ZodType<T>): Promise<T> {
  const text = await c.req.text()
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    throw new HTTPException(400, { message: 'JSON invalide.' })
  }
  const result = schema.safeParse(body)
  if (result.success) return result.data
  const issue = result.error.issues[0]
  throw new HTTPException(400, { message: `${issue?.path.join('.') || 'corps'} : ${issue?.message}` })
}

type Deps = { db: Db; slyPath: string; providers: Provider[] }

export function createApp({ db, slyPath, providers }: Deps) {
  const app = new Hono()

  // The API is read from another origin (the frontend): CORS decides who may, not this header.
  app.use(secureHeaders({ crossOriginResourcePolicy: 'cross-origin' }))
  // DNS rebinding: a hostile domain pointing at 127.0.0.1 would otherwise count as same-origin and read the inventory.
  app.use(async (c, next) => {
    if (!LOCAL_HOSTS.has(new URL(c.req.url).hostname)) throw new HTTPException(403, { message: 'Hôte refusé.' })
    await next()
  })
  app.use(cors({ origin: WEB_ORIGIN, allowMethods: ['GET', 'PUT', 'POST'], allowHeaders: ['Content-Type'] }))
  // CORS alone lets any website send a text/plain POST, which would spend the AI quota.
  app.use(csrf({ origin: WEB_ORIGIN }))
  app.use(bodyLimit({ maxSize: 256 * 1024 }))

  app.onError((error, c) => {
    if (error instanceof HTTPException) return c.json({ error: error.message || 'Requête refusée.' }, error.status)
    console.error(error)
    return c.json({ error: 'Erreur interne.' }, 500)
  })
  app.notFound((c) => c.json({ error: 'Ressource introuvable.' }, 404))

  // 404 until the first save: the frontend then keeps the inventory stored in the browser instead of replacing it.
  app.get('/api/inventory', (c) => {
    const inventory = db.getInventory()
    if (!inventory) throw new HTTPException(404, { message: 'Aucun inventaire enregistré.' })
    return c.json(inventory)
  })

  app.put('/api/inventory', async (c) => {
    const inventory = await readBody(c, inventorySchema)
    db.saveInventory(inventory)
    return c.json(inventory)
  })

  app.post('/api/forge', rateLimit(30, 5 * 60_000), async (c) => {
    const request = await readBody(c, forgeRequestSchema)
    return c.json(forgeResultSchema.parse(await forge(request, providers, c.req.raw.signal)))
  })

  app.get('/api/sly-opportunities', (c) => c.json(readSlyOpportunities(slyPath)))

  return app
}
