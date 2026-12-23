import { serve } from '@hono/node-server'
import { createApp } from './app'

// Local interface only: the API has no authentication.
serve({ fetch: createApp().fetch, hostname: '127.0.0.1', port: Number(process.env.PORT || 3002) }, ({ port }) =>
  console.log(`Nailsmith API: http://localhost:${port}`),
)
