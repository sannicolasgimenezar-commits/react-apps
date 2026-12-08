import { useMemo, useState } from 'react'
import { useGuardado } from '../comun/montar'
import { LIMITES, PREDETERMINADOS, simular, validar } from './logica'

const usd = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const compacto = new Intl.NumberFormat('es-AR', { notation: 'compact', maximumFractionDigits: 1 })

// Rangos cómodos para los controles deslizantes; los límites de verdad están en LIMITES.
const DESLIZABLE = {
  edad: [18, 70, 1], edadRetiro: [30, 80, 1], edadFinal: [70, 105, 1],
  capital: [0, 500000, 1000], aporteMensual: [0, 10000, 50], gastoMensual: [100, 15000, 50],
  retorno: [-2, 15, 0.5], volatilidad: [0, 35, 1], inflacion: [0, 25, 0.5], tasaRetiro: [2, 6, 0.25],
}

const esValido = (v) => v && typeof v === 'object' && Object.keys(PREDETERMINADOS).every((k) => typeof v[k] === 'number')

function Campo({ campo, etiqueta, valor, cambiar, error, sufijo = '' }) {
  const [min, max] = LIMITES[campo]
  const [dMin, dMax, paso] = DESLIZABLE[campo]
  const enRango = Number.isFinite(valor) ? Math.min(Math.max(valor, dMin), dMax) : dMin
  return (
    <div className="campo">
      <label htmlFor={`c-${campo}`}>{etiqueta}</label>
      <div className="entrada">
        <input id={`c-${campo}`} type="number" inputMode="decimal" min={min} max={max} step={paso} value={Number.isNaN(valor) ? '' : valor}
          aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `e-${campo}` : undefined}
          onChange={(e) => cambiar(campo, e.target.value === '' ? NaN : Number(e.target.value))} />
        {sufijo && <span aria-hidden="true">{sufijo}</span>}
      </div>
      <input className="deslizador" type="range" min={dMin} max={dMax} step={paso} value={enRango} tabIndex={-1} aria-hidden="true"
        onChange={(e) => cambiar(campo, Number(e.target.value))} />
      {error && <p className="error" id={`e-${campo}`}>{error}</p>}
    </div>
  )
}

function Abanico({ r, edadRetiro }) {
  const W = 640, H = 300, izq = 56, der = 12, arriba = 14, abajo = 32
  const primera = r.bandas[0].edad, ultima = r.bandas.at(-1).edad
  const tope = Math.max(...r.bandas.map((b) => b.p90), 1)
  const x = (edad) => izq + ((edad - primera) / (ultima - primera)) * (W - izq - der)
  const y = (v) => H - abajo - (v / tope) * (H - abajo - arriba)
  const linea = (clave) => r.bandas.map((b, i) => `${i ? 'L' : 'M'}${x(b.edad).toFixed(1)} ${y(b[clave]).toFixed(1)}`).join('')
  const area = `${linea('p90')}${[...r.bandas].reverse().map((b) => `L${x(b.edad).toFixed(1)} ${y(b.p10).toFixed(1)}`).join('')}Z`
  const marcasY = [0, 0.25, 0.5, 0.75, 1].map((f) => f * tope)
  const marcasX = []
  for (let e = Math.ceil(primera / 10) * 10; e <= ultima; e += 10) marcasX.push(e)
  const resumen = `Capital entre los escenarios pesimista y optimista a lo largo de los años. Mediana al retiro: ${usd.format(r.medianaAlRetiro)}. Al final: ${usd.format(r.bandas.at(-1).p50)} en la mediana.`
  return (
    <svg className="abanico" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={resumen}>
      {marcasY.map((v) => (
        <g key={v}>
          <line className="guia" x1={izq} x2={W - der} y1={y(v)} y2={y(v)} />
          <text className="eje" x={izq - 6} y={y(v) + 4} textAnchor="end">{compacto.format(v)}</text>
        </g>
      ))}
      {marcasX.map((e) => <text key={e} className="eje" x={x(e)} y={H - 10} textAnchor="middle">{e}</text>)}
      <path className="banda" d={area} />
      {r.meta <= tope && (
        <g>
          <line className="meta" x1={izq} x2={W - der} y1={y(r.meta)} y2={y(r.meta)} />
          <text className="etiqueta-meta" x={W - der} y={y(r.meta) - 5} textAnchor="end">Número de independencia</text>
        </g>
      )}
      <line className="retiro" x1={x(edadRetiro)} x2={x(edadRetiro)} y1={arriba} y2={H - abajo} />
      <text className="etiqueta-retiro" x={x(edadRetiro) + 5} y={arriba + 10}>Retiro</text>
      <path className="mediana" d={linea('p50')} />
    </svg>
  )
}

function veredicto(tasa) {
  if (tasa >= 0.9) return ['alta', 'Probabilidad alta']
  if (tasa >= 0.75) return ['media', 'Probabilidad aceptable']
  return ['baja', 'Probabilidad baja']
}

export default function App() {
  const [p, setP] = useGuardado('independencia-v1', PREDETERMINADOS, esValido)
  const [semilla, setSemilla] = useState(1)
  const errores = validar(p)
  const valido = Object.keys(errores).length === 0
  const r = useMemo(() => (valido ? simular(p, { corridas: 1000, semilla }) : null), [p, semilla, valido])
  const cambiar = (campo, valor) => setP((anterior) => ({ ...anterior, [campo]: valor }))
  const campo = (c, etiqueta, sufijo) => <Campo campo={c} etiqueta={etiqueta} valor={p[c]} cambiar={cambiar} error={errores[c]} sufijo={sufijo} />
  const [nivel, texto] = r ? veredicto(r.tasaExito) : []

  return (
    <main>
      <header>
        <h1>¿Alcanza para dejar de trabajar?</h1>
        <p>Cargá tus números y mirá cuántos futuros posibles terminan bien. Los valores son en dólares de hoy, con la inflación ya descontada.</p>
      </header>
      <div className="cuerpo">
        <form onSubmit={(e) => e.preventDefault()} aria-label="Datos de la simulación">
          <fieldset>
            <legend>Tu situación</legend>
            {campo('edad', 'Edad actual', 'años')}
            {campo('edadRetiro', 'Edad a la que querés dejar de trabajar', 'años')}
            {campo('edadFinal', 'Edad hasta la que tiene que alcanzar', 'años')}
          </fieldset>
          <fieldset>
            <legend>Tus números</legend>
            {campo('capital', 'Ahorros e inversiones hoy', 'US$')}
            {campo('aporteMensual', 'Lo que ahorrás por mes', 'US$')}
            {campo('gastoMensual', 'Gasto mensual durante el retiro', 'US$')}
          </fieldset>
          <fieldset>
            <legend>Supuestos del mercado</legend>
            {campo('retorno', 'Rendimiento anual esperado', '%')}
            {campo('volatilidad', 'Variación típica de un año a otro', '%')}
            {campo('inflacion', 'Inflación anual en dólares', '%')}
            {campo('tasaRetiro', 'Porcentaje que retirás cada año', '%')}
          </fieldset>
          <button type="button" className="secundario" onClick={() => setP(PREDETERMINADOS)}>Volver a los valores de ejemplo</button>
        </form>

        <section aria-live="polite" aria-label="Resultados">
          {!r ? (
            <p className="aviso" role="alert">Corregí los datos marcados para ver el resultado.</p>
          ) : (
            <>
              <div className={`veredicto ${nivel}`}>
                <p className="cifra" data-prueba="exito">{Math.round(r.tasaExito * 100)}%</p>
                <p><strong>{texto}</strong>: en {Math.round(r.tasaExito * 1000)} de cada 1.000 futuros simulados el dinero dura hasta los {p.edadFinal} años.</p>
              </div>
              <dl className="datos">
                <div><dt>Número de independencia</dt><dd data-prueba="meta">{usd.format(r.meta)}</dd></div>
                <div><dt>Ahorro mediano a los {p.edadRetiro}</dt><dd data-prueba="mediana">{usd.format(r.medianaAlRetiro)}</dd></div>
                <div>
                  <dt>Edad en que llegarías al número, sin altibajos</dt>
                  <dd data-prueba="edad-meta">{r.añosHasta === null ? 'No se alcanza' : `${p.edad + r.añosHasta} años`}</dd>
                </div>
              </dl>
              <Abanico r={r} edadRetiro={p.edadRetiro} />
              <p className="leyenda"><span className="muestra mediana-m" /> Escenario del medio <span className="muestra banda-m" /> Del 10 % peor al 10 % mejor</p>
              {r.medianaAlRetiro < r.meta && <p className="aviso">Con estos datos el ahorro mediano llega al retiro por debajo del número de independencia. Probá ahorrar más, gastar menos o retirarte más tarde.</p>}
              <button type="button" className="secundario" onClick={() => setSemilla(semilla + 1)}>Sortear otros futuros (simulación n.º {semilla})</button>
              <details>
                <summary>Ver los datos en una tabla</summary>
                <table>
                  <thead><tr><th scope="col">Edad</th><th scope="col">Peor 10 %</th><th scope="col">Del medio</th><th scope="col">Mejor 10 %</th></tr></thead>
                  <tbody>
                    {r.bandas.filter((b, i) => i % 5 === 0 || i === r.bandas.length - 1).map((b) => (
                      <tr key={b.edad}><th scope="row">{b.edad}</th><td>{usd.format(b.p10)}</td><td>{usd.format(b.p50)}</td><td>{usd.format(b.p90)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          )}
          <p className="nota">Es un modelo simplificado para pensar escenarios, no una recomendación de inversión. Los rendimientos reales no siguen una campana perfecta y los impuestos y comisiones no están incluidos.</p>
        </section>
      </div>
    </main>
  )
}
