import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import session from './api/session.ts'

function serveSession(req: IncomingMessage, res: ServerResponse, next: (error?: unknown) => void) {
  if (req.url?.split('?')[0] !== '/api/session') return next()
  void session(req, res).catch(next)
}

export default defineConfig({
  base: './',
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/api/**', '**/*.local.md'] },
  },
  plugins: [
    react(),
    {
      name: 'session-api',
      configureServer(server) { server.middlewares.use(serveSession) },
      configurePreviewServer(server) { server.middlewares.use(serveSession) },
    },
    {
      name: 'offline-shell',
      apply: 'build',
      generateBundle(_options, bundle) {
        const files = Object.keys(bundle).filter((file) => file.startsWith('assets/'))
        const version = createHash('sha256')
          .update(files.join(','))
          .update(readFileSync('index.html'))
          .update(readFileSync('public/sw.js'))
          .digest('hex').slice(0, 12)
        this.emitFile({
          type: 'asset',
          fileName: 'offline-assets.js',
          source: 'self.OFFLINE_BUILD = ' + JSON.stringify({ files, version }),
        })
      },
    },
  ],
})
