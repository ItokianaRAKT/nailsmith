import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
}

// React Fast Refresh injects an inline script: relax the CSP in dev only, never in the build.
const devCsp: Plugin = {
  name: 'dev-csp',
  apply: 'serve',
  transformIndexHtml: (html, { server }) =>
    server ? html.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'") : html,
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devCsp],
  server: { headers: securityHeaders },
  preview: { headers: securityHeaders },
  // The CSP has no data: source for fonts, so never inline assets.
  build: { assetsInlineLimit: 0 },
})
