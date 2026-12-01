// Abre cada proyecto en un navegador real, recorre su flujo principal y falla si la consola muestra errores.
import { readdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from "vite"

const PUERTO = 8199
const servidor = await preview({ preview: { port: PUERTO, strictPort: true, host: "127.0.0.1" } })
const navegador = await chromium.launch()
const carpeta = new URL('.', import.meta.url)
const filtro = process.argv[2] ?? ''
let fallas = 0

for (const archivo of (await readdir(carpeta)).filter((a) => a.endsWith('.e2e.js') && a.includes(filtro)).sort()) {
  const { ruta, recorrido } = await import(new URL(archivo, carpeta))
  const pagina = await navegador.newPage({ viewport: { width: 1280, height: 800 } })
  const errores = []
  pagina.on('pageerror', (e) => errores.push(e.message))
  pagina.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  pagina.setDefaultTimeout(5000)
  try {
    await pagina.goto(`http://127.0.0.1:${PUERTO}/${ruta}`)
    await recorrido(pagina, assert)
    // En pantallas de teléfono la página no debe desbordar hacia los costados.
    await pagina.setViewportSize({ width: 360, height: 740 })
    const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    assert.ok(sobra <= 0, `desborda ${sobra}px en 360px de ancho`)
    if (process.env.CAPTURAS) {
      await pagina.screenshot({ path: `${process.env.CAPTURAS}/${archivo}-movil.png`, fullPage: true })
      await pagina.setViewportSize({ width: 1280, height: 800 })
      await pagina.screenshot({ path: `${process.env.CAPTURAS}/${archivo}.png`, fullPage: true })
    }
    assert.deepEqual(errores, [])
    console.log(`ok  ${archivo}`)
  } catch (error) {
    fallas++
    console.error(`FALLA  ${archivo}\n${error.message}`, errores)
  }
  await pagina.close()
}

await navegador.close()
await servidor.close()
process.exit(fallas ? 1 : 0)
