import { createElement, useDeferredValue, useMemo } from 'react'
import { useGuardado } from '../comun/montar'
import { aHtml, analizar, contarPalabras } from './markdown'

const EJEMPLO = `# Notas de estudio

Escribí a la izquierda y mirá el resultado a la derecha.

## Lo que entiende
- **negrita**, *cursiva* y \`código\`
- [enlaces](https://developer.mozilla.org/es/)

> Las citas también funcionan.

\`\`\`
const saludo = 'hola'
\`\`\`
`

const dibujar = (nodos) => nodos.map((n, i) => (typeof n === 'string' ? n : createElement(
  n.t, { key: i, href: n.href, rel: n.href && 'noreferrer' }, ...(n.t === 'hr' ? [] : [dibujar(n.hijos)]),
)))

export default function App() {
  const [texto, setTexto, fallo] = useGuardado('markdown-v1', EJEMPLO, (v) => typeof v === 'string')
  const diferido = useDeferredValue(texto)
  const arbol = useMemo(() => analizar(diferido), [diferido])

  function descargar() {
    const html = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Documento</title><body>${aHtml(arbol)}</body></html>`
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
    Object.assign(document.createElement('a'), { href: url, download: 'documento.html' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <main>
      <header>
        <h1>Editor Markdown</h1>
        <span>{contarPalabras(texto)} palabras. {fallo ? 'No se pudo guardar.' : 'Se guarda solo.'}</span>
        <button type="button" onClick={descargar}>Descargar HTML</button>
      </header>
      <div className="paneles">
        <textarea aria-label="Texto en Markdown" value={texto} onChange={(e) => setTexto(e.target.value)} spellCheck="false" />
        <article aria-label="Vista previa">{dibujar(arbol)}</article>
      </div>
    </main>
  )
}
