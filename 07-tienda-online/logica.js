export const PRODUCTOS = [
  { id: 1, nombre: 'Aceite de oliva virgen extra', rubro: 'Almacén', precio: 9800, stock: 8, emoji: '🫒' },
  { id: 2, nombre: 'Dulce de membrillo', rubro: 'Dulces', precio: 4200, stock: 15, emoji: '🍯' },
  { id: 3, nombre: 'Nueces peladas 500 g', rubro: 'Frutos secos', precio: 7600, stock: 6, emoji: '🌰' },
  { id: 4, nombre: 'Orejones de durazno', rubro: 'Frutos secos', precio: 5100, stock: 0, emoji: '🍑' },
  { id: 5, nombre: 'Aceitunas en salmuera', rubro: 'Almacén', precio: 3900, stock: 20, emoji: '🫙' },
  { id: 6, nombre: 'Miel de jarilla', rubro: 'Dulces', precio: 6400, stock: 3, emoji: '🐝' },
  { id: 7, nombre: 'Ajo negro', rubro: 'Almacén', precio: 4800, stock: 5, emoji: '🧄' },
  { id: 8, nombre: 'Almendras tostadas', rubro: 'Frutos secos', precio: 8900, stock: 9, emoji: '🥜' },
]
export const RUBROS = [...new Set(PRODUCTOS.map((p) => p.rubro))]
export const ENVIO_GRATIS_DESDE = 30000
export const COSTO_ENVIO = 4500

// Buscar "citrico" tiene que encontrar "Cítrico".
export const sinAcentos = (t) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function filtrar(productos, { q = '', rubro = '', orden = '' }) {
  const buscado = sinAcentos(q.trim())
  const salida = productos.filter((p) => (!rubro || p.rubro === rubro) && sinAcentos(p.nombre).includes(buscado))
  const criterios = { barato: (a, b) => a.precio - b.precio, caro: (a, b) => b.precio - a.precio }
  return salida.sort(criterios[orden] ?? ((a, b) => a.nombre.localeCompare(b.nombre, 'es')))
}

// El carrito es { idDeProducto: cantidad }; nunca supera el stock.
export function carrito(estado, accion) {
  if (accion.tipo === 'vaciar') return {}
  const producto = PRODUCTOS.find((p) => p.id === accion.id)
  if (!producto) return estado
  const pedida = accion.tipo === 'sumar' ? (estado[accion.id] ?? 0) + accion.cantidad : accion.cantidad
  const cantidad = Math.min(Math.max(0, Math.trunc(pedida) || 0), producto.stock)
  const nuevo = { ...estado, [accion.id]: cantidad }
  if (!cantidad) delete nuevo[accion.id]
  return nuevo
}

export function totales(estado) {
  const lineas = Object.entries(estado).flatMap(([id, cantidad]) => {
    const p = PRODUCTOS.find((x) => x.id === Number(id))
    return p ? [{ ...p, cantidad, importe: p.precio * cantidad }] : []
  })
  const subtotal = lineas.reduce((s, l) => s + l.importe, 0)
  const envio = !subtotal || subtotal >= ENVIO_GRATIS_DESDE ? 0 : COSTO_ENVIO
  return { lineas, unidades: lineas.reduce((s, l) => s + l.cantidad, 0), subtotal, envio, total: subtotal + envio }
}

export const carritoValido = (c) => Boolean(c) && typeof c === 'object' && !Array.isArray(c)
  && Object.entries(c).every(([id, n]) => PRODUCTOS.some((p) => p.id === Number(id) && Number.isInteger(n) && n > 0 && n <= p.stock))
