import { useEffect, useState } from 'react'
import { pesos, useGuardado } from '../comun/montar'
import { ENVIO_GRATIS_DESDE, PRODUCTOS, RUBROS, carrito, carritoValido, filtrar, totales } from './logica'

const leerFiltros = () => {
  const p = new URLSearchParams(location.search)
  return { q: p.get('q') ?? '', rubro: p.get('rubro') ?? '', orden: p.get('orden') ?? '' }
}

export default function App() {
  const [filtros, setFiltros] = useState(leerFiltros)
  const [items, setItems] = useGuardado('tienda-v1', {}, carritoValido)
  const despachar = (accion) => setItems((c) => carrito(c, accion))
  const resumen = totales(items)
  const visibles = filtrar(PRODUCTOS, filtros)

  // Los filtros viajan en la dirección: se puede compartir un enlace a una búsqueda.
  useEffect(() => {
    const p = new URLSearchParams(Object.entries(filtros).filter(([, v]) => v))
    history.replaceState(null, '', p.size ? `?${p}` : location.pathname)
  }, [filtros])
  const cambiar = (campo) => (e) => setFiltros({ ...filtros, [campo]: e.target.value })

  return (
    <main>
      <header>
        <h1>Del Valle, productos regionales</h1>
        <a href="#carrito">Carrito: {resumen.unidades}</a>
      </header>
      <div className="filtros">
        <label>Buscar <input type="search" value={filtros.q} onChange={cambiar('q')} /></label>
        <label>Rubro <select value={filtros.rubro} onChange={cambiar('rubro')}><option value="">Todos</option>{RUBROS.map((r) => <option key={r}>{r}</option>)}</select></label>
        <label>Orden <select value={filtros.orden} onChange={cambiar('orden')}><option value="">Nombre</option><option value="barato">Menor precio</option><option value="caro">Mayor precio</option></select></label>
      </div>
      <div className="cuerpo">
        <ul className="productos">
          {visibles.map((p) => {
            const quedan = p.stock - (items[p.id] ?? 0)
            return (
              <li key={p.id}>
                <span className="dibujo" aria-hidden="true">{p.emoji}</span>
                <h2>{p.nombre}</h2>
                <p><b>{pesos.format(p.precio)}</b> <small>{p.stock === 0 ? 'Sin stock' : `Quedan ${quedan}`}</small></p>
                <button type="button" disabled={quedan === 0} onClick={() => despachar({ tipo: 'sumar', id: p.id, cantidad: 1 })} aria-label={`Agregar ${p.nombre}`}>Agregar</button>
              </li>
            )
          })}
          {visibles.length === 0 && <li className="vacio">Nada coincide. <button type="button" onClick={() => setFiltros({ q: '', rubro: '', orden: '' })}>Quitar filtros</button></li>}
        </ul>
        <aside id="carrito" aria-label="Carrito">
          <h2>Tu carrito</h2>
          {resumen.lineas.length === 0 ? <p>Está vacío. Agregá un producto.</p> : (
            <>
              {resumen.lineas.map((l) => (
                <div className="linea" key={l.id}>
                  <span>{l.nombre}</span>
                  <input type="number" min="0" max={l.stock} value={l.cantidad} aria-label={`Cantidad de ${l.nombre}`}
                    onChange={(e) => despachar({ tipo: 'fijar', id: l.id, cantidad: e.target.valueAsNumber })} />
                  <b>{pesos.format(l.importe)}</b>
                </div>
              ))}
              <dl>
                <dt>Envío</dt><dd>{resumen.envio ? pesos.format(resumen.envio) : 'Gratis'}</dd>
                <dt>Total</dt><dd data-prueba="total">{pesos.format(resumen.total)}</dd>
              </dl>
              {resumen.envio > 0 && <p>Te faltan {pesos.format(ENVIO_GRATIS_DESDE - resumen.subtotal)} para el envío gratis.</p>}
              <button type="button" onClick={() => despachar({ tipo: 'vaciar' })}>Vaciar carrito</button>
            </>
          )}
          <p><small>Tienda ficticia de demostración: no se cobra ni se envía nada.</small></p>
        </aside>
      </div>
    </main>
  )
}
