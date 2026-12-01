import { useState } from 'react'
import { pesos } from '../comun/montar'
import { SUCURSALES, generarVentas } from './datos'
import { agrupar, indicadores, ordenar } from './logica'

const VENTAS = generarVentas()
const PRIMERA = VENTAS[0].fecha
const ULTIMA = VENTAS.at(-1).fecha
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const millones = (n) => `${(n / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 })} M`

function Barras({ datos }) {
  const maximo = Math.max(...datos.map((d) => d.importe), 1)
  const ancho = 600 / datos.length
  return (
    <svg viewBox="0 0 600 240" role="img" aria-label={`Ventas por mes: ${datos.map((d) => `${d.etiqueta} ${millones(d.importe)}`).join(', ')}`}>
      {datos.map((d, i) => {
        const alto = (d.importe / maximo) * 180
        const x = i * ancho + ancho * 0.15
        return (
          <g key={d.nombre}>
            <rect x={x} y={210 - alto} width={ancho * 0.7} height={alto} rx="3"><title>{`${d.etiqueta}: ${pesos.format(d.importe)}`}</title></rect>
            <text x={x + ancho * 0.35} y={202 - alto}>{millones(d.importe)}</text>
            <text x={x + ancho * 0.35} y="232">{d.etiqueta}</text>
          </g>
        )
      })}
    </svg>
  )
}

export default function App() {
  const [filtro, setFiltro] = useState({ desde: `${ULTIMA.slice(0, 7)}-01`, hasta: ULTIMA, sucursal: '' })
  const [orden, setOrden] = useState({ campo: 'importe', ascendente: false })
  const valido = filtro.desde && filtro.hasta && filtro.desde <= filtro.hasta
  const r = valido ? indicadores(VENTAS, filtro, PRIMERA) : null
  const poner = (campo) => (e) => setFiltro({ ...filtro, [campo]: e.target.value })
  const columnas = [['nombre', 'Producto'], ['unidades', 'Unidades'], ['importe', 'Importe']]

  return (
    <main>
      <h1>Panel de ventas</h1>
      <p>Cadena de cafeterías ficticia, datos de ejemplo de enero a junio de 2026.</p>
      <div className="filtros">
        <label>Desde <input type="date" min={PRIMERA} max={ULTIMA} value={filtro.desde} onChange={poner('desde')} /></label>
        <label>Hasta <input type="date" min={PRIMERA} max={ULTIMA} value={filtro.hasta} onChange={poner('hasta')} /></label>
        <label>Sucursal <select value={filtro.sucursal} onChange={poner('sucursal')}><option value="">Todas</option>{SUCURSALES.map((s) => <option key={s}>{s}</option>)}</select></label>
      </div>
      {!r && <p role="alert">La fecha inicial tiene que ser anterior o igual a la final.</p>}
      {r && (
        <>
          <dl className="indicadores">
            <div><dt>Facturación</dt><dd data-prueba="total">{pesos.format(r.total)}</dd></div>
            <div><dt>Unidades</dt><dd>{r.unidades.toLocaleString('es-AR')}</dd></div>
            <div><dt>Promedio por día</dt><dd>{pesos.format(r.promedioDiario)}</dd></div>
            <div><dt>Contra el período anterior</dt><dd>{r.variacion === null ? 'Sin datos' : `${r.variacion >= 0 ? '+' : ''}${(r.variacion * 100).toFixed(1)}%`}</dd></div>
          </dl>
          <section><h2>Ventas por mes</h2>
            <Barras datos={agrupar(r.actuales, (v) => v.fecha.slice(0, 7)).map((g) => ({ ...g, etiqueta: MESES[Number(g.nombre.slice(5)) - 1] }))} />
          </section>
          <section><h2>Por producto</h2>
            <table>
              <thead><tr>{columnas.map(([campo, titulo]) => (
                <th key={campo} aria-sort={orden.campo === campo ? (orden.ascendente ? 'ascending' : 'descending') : 'none'}>
                  <button type="button" onClick={() => setOrden({ campo, ascendente: orden.campo === campo ? !orden.ascendente : campo === 'nombre' })}>
                    {titulo}{orden.campo === campo ? (orden.ascendente ? ' ▲' : ' ▼') : ''}
                  </button>
                </th>
              ))}</tr></thead>
              <tbody>{ordenar(agrupar(r.actuales, (v) => v.producto), orden.campo, orden.ascendente).map((f) => (
                <tr key={f.nombre}><th scope="row">{f.nombre}</th><td>{f.unidades.toLocaleString('es-AR')}</td><td>{pesos.format(f.importe)}</td></tr>
              ))}</tbody>
            </table>
          </section>
        </>
      )}
    </main>
  )
}
