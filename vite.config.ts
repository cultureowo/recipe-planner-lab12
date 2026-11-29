import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [
    react(),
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
