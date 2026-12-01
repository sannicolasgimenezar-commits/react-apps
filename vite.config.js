import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const ruta = (r) => fileURLToPath(new URL(r, import.meta.url))
// Cada carpeta numerada con un index.html es una aplicación independiente.
const apps = readdirSync(ruta('.')).filter((d) => /^\d\d-/.test(d) && existsSync(ruta(`./${d}/index.html`)))

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: { input: { inicio: ruta('./index.html'), ...Object.fromEntries(apps.map((a) => [a, ruta(`./${a}/index.html`)])) } },
  },
})
