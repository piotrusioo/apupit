import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
export default defineConfig({ define: { __VERSION__: JSON.stringify(JSON.parse(readFileSync('package.json')).version) }, base: './', plugins: [react()], build: { chunkSizeWarningLimit: 4000, assetsInlineLimit: 0 } })
