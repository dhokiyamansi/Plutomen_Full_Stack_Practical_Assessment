import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
    // The shared folder uses this app's copy, rather than bundling a second one.
    dedupe: ['zod'],
  },
  server: {
    // The shared folder is outside this one, and Vite only serves what is listed.
    fs: { allow: ['.', '../shared'] },
    // The browser only ever talks to one origin, so the API needs no CORS setup.
    proxy: { '/api': 'http://localhost:4000' },
  },
})
