// Convierte un subconjunto de Markdown en un árbol de datos. Nunca produce HTML como texto,
// así que no hay forma de inyectar etiquetas ni scripts.

// Solo se aceptan enlaces web, de correo o relativos: "javascript:" y similares se descartan.
export function enlaceSeguro(url) {
  const limpio = url.replace(/[\u0000- ]/g, '')
  if (/^(https?:|mailto:)/i.test(limpio)) return limpio
  return /^[a-z][a-z0-9+.-]*:/i.test(limpio) || limpio.startsWith('//') ? null : limpio
}

const EN_LINEA = /(`[^`\n]+`)|(\*\*(?=\S)[\s\S]+?\*\*(?!\*))|(\*(?=\S)[^*\n]+?\*)|(\[[^\]\n]*\]\([^()\s]*(?:\([^()\s]*\))?[^()\s]*\))/

export function enLinea(texto) {
  const nodos = []
  let resto = texto
  while (resto) {
    const m = EN_LINEA.exec(resto)
    if (!m) { nodos.push(resto); break }
    if (m.index) nodos.push(resto.slice(0, m.index))
    const [todo, codigo, negrita, cursiva] = m
    if (codigo) nodos.push({ t: 'code', hijos: [todo.slice(1, -1)] })
    else if (negrita) nodos.push({ t: 'strong', hijos: enLinea(todo.slice(2, -2)) })
    else if (cursiva) nodos.push({ t: 'em', hijos: enLinea(todo.slice(1, -1)) })
    else {
      const corte = todo.indexOf('](')
      const etiqueta = enLinea(todo.slice(1, corte))
      const href = enlaceSeguro(todo.slice(corte + 2, -1))
      if (href) nodos.push({ t: 'a', href, hijos: etiqueta })
      else nodos.push(...etiqueta)
    }
    resto = resto.slice(m.index + todo.length)
  }
  return nodos
}

const ESPECIAL = /^(#{1,6}\s|```|>\s?|[-*]\s|\d+\.\s|---\s*$)/

export function analizar(fuente) {
  const lineas = fuente.replace(/\r\n?/g, '\n').split('\n')
  const bloques = []
  let i = 0
  const tomar = (patron) => {
    const juntas = []
    while (i < lineas.length && patron.test(lineas[i])) juntas.push(lineas[i++].replace(patron, ''))
    return juntas
  }
  while (i < lineas.length) {
    const linea = lineas[i]
    const titulo = /^(#{1,6})\s+(.*)$/.exec(linea)
    if (!linea.trim()) i++
    else if (linea.startsWith('```')) {
      const codigo = []
      for (i++; i < lineas.length && !lineas[i].startsWith('```'); i++) codigo.push(lineas[i])
      i++
      bloques.push({ t: 'pre', hijos: [{ t: 'code', hijos: [codigo.join('\n')] }] })
    } else if (titulo) { bloques.push({ t: `h${titulo[1].length}`, hijos: enLinea(titulo[2]) }); i++ }
    else if (/^---\s*$/.test(linea)) { bloques.push({ t: 'hr', hijos: [] }); i++ }
    else if (/^>\s?/.test(linea)) bloques.push({ t: 'blockquote', hijos: analizar(tomar(/^>\s?/).join('\n')) })
    else if (/^[-*]\s+/.test(linea)) bloques.push({ t: 'ul', hijos: tomar(/^[-*]\s+/).map((x) => ({ t: 'li', hijos: enLinea(x) })) })
    else if (/^\d+\.\s+/.test(linea)) bloques.push({ t: 'ol', hijos: tomar(/^\d+\.\s+/).map((x) => ({ t: 'li', hijos: enLinea(x) })) })
    else {
      const parrafo = [lineas[i++]]
      while (i < lineas.length && lineas[i].trim() && !ESPECIAL.test(lineas[i])) parrafo.push(lineas[i++])
      bloques.push({ t: 'p', hijos: enLinea(parrafo.join(' ')) })
    }
  }
  return bloques
}

const escapar = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// Para exportar: acá sí se genera HTML, escapando todo el texto.
export function aHtml(nodos) {
  return nodos.map((n) => {
    if (typeof n === 'string') return escapar(n)
    const atributo = n.href ? ` href="${escapar(n.href)}"` : ''
    return n.t === 'hr' ? '<hr>' : `<${n.t}${atributo}>${aHtml(n.hijos)}</${n.t}>`
  }).join('')
}

export const contarPalabras = (texto) => (texto.match(/[\p{L}\p{N}]+/gu) ?? []).length
