import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const from = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  root: from('./app'),
  // Test what gets published, not the source.
  resolve: {
    alias: {
      '@present-day/scroll-area/base-ui': from('../dist/base-ui.mjs'),
      '@present-day/scroll-area': from('../dist/index.mjs'),
    },
  },
  build: {
    outDir: from('../node_modules/.e2e'),
    emptyOutDir: true,
    target: 'esnext',
  },
})
