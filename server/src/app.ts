import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { cors } from 'hono/cors'
import { csrf } from 'hono/csrf'
import { HTTPException } from 'hono/http-exception'
import { secureHeaders } from 'hono/secure-headers'

const WEB_ORIGIN = 'http://localhost:5173'
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

export function createApp() {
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

  return app
}
