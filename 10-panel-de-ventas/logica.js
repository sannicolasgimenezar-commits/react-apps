export const filtrar = (ventas, { desde, hasta, sucursal }) => ventas.filter((v) =>
  v.fecha >= desde && v.fecha <= hasta && (!sucursal || v.sucursal === sucursal))

export function agrupar(ventas, clave) {
  const grupos = new Map()
  for (const v of ventas) {
    const k = clave(v)
    const g = grupos.get(k) ?? { nombre: k, importe: 0, unidades: 0 }
    g.importe += v.importe
    g.unidades += v.unidades
    grupos.set(k, g)
  }
  return [...grupos.values()]
}

const sumarDias = (f, n) => new Date(Date.parse(`${f}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)
export const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1

// El período anterior tiene la misma cantidad de días y termina justo antes.
export function periodoAnterior({ desde, hasta, sucursal }) {
  const n = diasEntre(desde, hasta)
  return { desde: sumarDias(desde, -n), hasta: sumarDias(desde, -1), sucursal }
}

export function indicadores(ventas, filtro, primeraFecha) {
  const sumar = (l) => l.reduce((s, v) => s + v.importe, 0)
  const actuales = filtrar(ventas, filtro)
  const total = sumar(actuales)
  const previo = periodoAnterior(filtro)
  // Sin datos completos del período anterior no se inventa una variación.
  const base = previo.desde >= primeraFecha ? sumar(filtrar(ventas, previo)) : 0
  return {
    actuales, total,
    unidades: actuales.reduce((s, v) => s + v.unidades, 0),
    promedioDiario: total / Math.max(1, diasEntre(filtro.desde, filtro.hasta)),
    variacion: base ? (total - base) / base : null,
  }
}

export const ordenar = (filas, campo, ascendente) => [...filas].sort((a, b) =>
  (typeof a[campo] === 'string' ? a[campo].localeCompare(b[campo], 'es') : a[campo] - b[campo]) * (ascendente ? 1 : -1))
