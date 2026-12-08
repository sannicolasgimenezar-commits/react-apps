// Gestor de marcadores: normalización de enlaces, importación y exportación del formato de los navegadores y búsqueda.

const MAX_URL = 2000
const MAX_TITULO = 300
const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

export function decodificar(texto) {
  return texto.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entera, nombre) => {
    if (nombre[0] === '#') {
      const codigo = nombre[1].toLowerCase() === 'x' ? parseInt(nombre.slice(2), 16) : parseInt(nombre.slice(1), 10)
      return codigo > 0 && codigo <= 0x10ffff ? String.fromCodePoint(codigo) : entera
    }
    return ENTIDADES[nombre.toLowerCase()] ?? entera
  })
}

export const escapar = (texto) =>
  String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const PARAMETROS_DE_SEGUIMIENTO = /^(utm_|fbclid$|gclid$|mc_eid$|igshid$)/i

// Devuelve la dirección en forma canónica o null si no es un enlace web válido (solo http y https).
export function normalizarUrl(entrada) {
  if (typeof entrada !== 'string' || entrada.length > MAX_URL) return null
  let url
  try {
    url = new URL(entrada.trim())
  } catch {
    return null
  }
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) return null
  url.hash = ''
  url.username = ''
  url.password = ''
  for (const clave of [...url.searchParams.keys()]) {
    if (PARAMETROS_DE_SEGUIMIENTO.test(clave)) url.searchParams.delete(clave)
  }
  url.searchParams.sort()
  const texto = url.toString()
  return url.pathname === '/' && !url.search ? texto.replace(/\/$/, '') : texto
}

// Quita acentos y mayúsculas para comparar.
export const simplificar = (t) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function normalizarEtiquetas(entrada) {
  const lista = Array.isArray(entrada) ? entrada : String(entrada ?? '').split(',')
  return [...new Set(lista.map((e) => simplificar(String(e)).trim().replace(/\s+/g, ' ')).filter((e) => e && e.length <= 30))].sort()
}

const fechaDe = (segundos) => {
  const n = Number(segundos)
  const d = Number.isFinite(n) && n > 0 ? new Date(n * 1000) : null
  return d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : null
}

function atributos(texto) {
  const resultado = {}
  for (const [, nombre, a, b] of texto.matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    resultado[nombre.toLowerCase()] = decodificar(a ?? b)
  }
  return resultado
}

// Lee el HTML que exportan Chrome, Firefox y Edge ("Netscape bookmarks"). No usa innerHTML ni DOMParser:
// recorre las etiquetas, así que un archivo hostil solo puede producir texto, nunca código.
export function importar(html) {
  const marcadores = []
  let omitidos = 0
  const pila = []
  let carpetaPendiente = null
  let enteros = null // { que: 'h3' | 'a', atributos, texto }
  for (const [, cierra, etiqueta, resto, texto] of String(html).matchAll(/<(\/?)(a|h3|dl)\b([^>]*)>|<[^>]*>|([^<]+)/gi)) {
    if (texto !== undefined) {
      if (enteros) enteros.texto += texto
      continue
    }
    const que = etiqueta?.toLowerCase()
    if (!que) continue
    if (que === 'dl') {
      if (cierra) pila.pop()
      else { pila.push(carpetaPendiente); carpetaPendiente = null }
    } else if (!cierra) {
      enteros = { que, atributos: atributos(resto), texto: '' }
    } else if (enteros?.que === que) {
      const nombre = decodificar(enteros.texto).replace(/\s+/g, ' ').trim()
      if (que === 'h3') carpetaPendiente = nombre
      else {
        const url = normalizarUrl(enteros.atributos.href ?? '')
        if (!url) omitidos++
        else {
          marcadores.push({
            url,
            titulo: (nombre || new URL(url).hostname).slice(0, MAX_TITULO),
            carpeta: pila.filter(Boolean).join(' / '),
            etiquetas: normalizarEtiquetas(enteros.atributos.tags ?? ''),
            agregado: fechaDe(enteros.atributos.add_date),
          })
        }
      }
      enteros = null
    }
  }
  return { marcadores, omitidos }
}

export function exportar(lista) {
  const porCarpeta = Map.groupBy(lista, (m) => m.carpeta)
  const enlace = (m) => {
    const fecha = m.agregado ? ` ADD_DATE="${Math.floor(Date.parse(m.agregado) / 1000)}"` : ''
    const etiquetas = m.etiquetas.length ? ` TAGS="${escapar(m.etiquetas.join(','))}"` : ''
    return `        <DT><A HREF="${escapar(m.url)}"${fecha}${etiquetas}>${escapar(m.titulo)}</A>`
  }
  const bloques = [...porCarpeta].map(([carpeta, items]) => carpeta
    ? `    <DT><H3>${escapar(carpeta)}</H3>\n    <DL><p>\n${items.map(enlace).join('\n')}\n    </DL><p>`
    : items.map((m) => enlace(m).slice(4)).join('\n'))
  return `<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n<TITLE>Bookmarks</TITLE>\n<H1>Bookmarks</H1>\n<DL><p>\n${bloques.join('\n')}\n</DL><p>\n`
}

// Agrega sin repetir direcciones: si ya existe, se conserva el original.
export function agregar(lista, nuevos) {
  const vistas = new Set(lista.map((m) => m.url))
  const agregados = []
  for (const m of nuevos) {
    if (vistas.has(m.url)) continue
    vistas.add(m.url)
    agregados.push(m)
  }
  return { lista: [...lista, ...agregados], agregados: agregados.length, duplicados: nuevos.length - agregados.length }
}

export function filtrar(lista, { consulta = '', etiqueta = '', carpeta = null } = {}) {
  const palabras = simplificar(consulta).split(/\s+/).filter(Boolean)
  const puntaje = (m) => {
    const titulo = simplificar(m.titulo)
    const otros = simplificar(`${m.url} ${m.etiquetas.join(' ')} ${m.carpeta}`)
    let total = 0
    for (const p of palabras) {
      if (titulo.includes(p)) total += 2
      else if (otros.includes(p)) total += 1
      else return -1
    }
    return total
  }
  return lista
    .filter((m) => (!etiqueta || m.etiquetas.includes(etiqueta)) && (carpeta === null || m.carpeta === carpeta))
    .map((m, orden) => ({ m, orden, p: puntaje(m) }))
    .filter((x) => x.p >= 0)
    .sort((a, b) => b.p - a.p || a.orden - b.orden)
    .map((x) => x.m)
}

export function contar(lista, campo) {
  const cuenta = new Map()
  for (const m of lista) for (const clave of campo === 'etiquetas' ? m.etiquetas : [m.carpeta]) cuenta.set(clave, (cuenta.get(clave) ?? 0) + 1)
  return [...cuenta].filter(([clave]) => clave !== '').sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))
}

export function crear({ url, titulo = '', etiquetas = '', carpeta = '' }, hoy) {
  const normal = normalizarUrl(url)
  if (!normal) throw new RangeError('Escribí una dirección que empiece con http:// o https://.')
  const limpio = String(titulo).replace(/\s+/g, ' ').trim()
  if (limpio.length > MAX_TITULO) throw new RangeError(`El título admite hasta ${MAX_TITULO} caracteres.`)
  return { url: normal, titulo: limpio || new URL(normal).hostname, carpeta: String(carpeta).trim(), etiquetas: normalizarEtiquetas(etiquetas), agregado: hoy }
}
