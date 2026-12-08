// Simulador de independencia financiera. Todo en valores reales (ya descontada la inflación).

// Generador pseudoaleatorio con semilla: la misma semilla da siempre los mismos resultados.
export function mulberry32(semilla) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Distribución normal estándar (Box-Muller). 1 - azar evita log(0).
export function normal(azar) {
  return Math.sqrt(-2 * Math.log(1 - azar())) * Math.cos(2 * Math.PI * azar())
}

export const PREDETERMINADOS = {
  edad: 30, edadRetiro: 55, edadFinal: 90,
  capital: 10000, aporteMensual: 800, gastoMensual: 1200,
  retorno: 7, volatilidad: 15, inflacion: 3, tasaRetiro: 4,
}

// Límites razonables de cada dato; los usa la validación y los controles de la pantalla.
export const LIMITES = {
  edad: [18, 80], edadRetiro: [19, 90], edadFinal: [60, 110],
  capital: [0, 1e9], aporteMensual: [0, 1e7], gastoMensual: [1, 1e7],
  retorno: [-5, 20], volatilidad: [0, 50], inflacion: [0, 50], tasaRetiro: [1, 10],
}

export function validar(p) {
  const errores = {}
  for (const [campo, [min, max]] of Object.entries(LIMITES)) {
    if (typeof p[campo] !== 'number' || !Number.isFinite(p[campo]) || p[campo] < min || p[campo] > max) {
      errores[campo] = `Tiene que estar entre ${min.toLocaleString('es-AR')} y ${max.toLocaleString('es-AR')}.`
    }
  }
  if (!errores.edadRetiro && !errores.edad && p.edadRetiro <= p.edad) errores.edadRetiro = 'Tiene que ser mayor que tu edad.'
  if (!errores.edadFinal && !errores.edadRetiro && p.edadFinal <= p.edadRetiro) errores.edadFinal = 'Tiene que ser mayor que la edad de retiro.'
  return errores
}

// Retorno real anual: (1 + nominal) / (1 + inflación) - 1.
export const retornoReal = (retorno, inflacion) => (1 + retorno / 100) / (1 + inflacion / 100) - 1

// Capital necesario para vivir de las rentas con la regla de la tasa de retiro (4 % → 25 veces el gasto anual).
export const numeroIndependencia = (gastoMensual, tasaRetiro) => (gastoMensual * 12) / (tasaRetiro / 100)

// Años hasta juntar el número con un retorno constante, o null si no se llega en 100 años.
export function añosHastaIndependencia(p) {
  const meta = numeroIndependencia(p.gastoMensual, p.tasaRetiro)
  const r = retornoReal(p.retorno, p.inflacion)
  let capital = p.capital
  for (let años = 0; años <= 100; años++) {
    if (capital >= meta) return años
    capital = capital * (1 + r) + p.aporteMensual * 12
  }
  return null
}

export function percentil(ordenados, q) {
  if (!ordenados.length) return NaN
  const pos = (ordenados.length - 1) * q
  const bajo = Math.floor(pos)
  return ordenados[bajo] + (ordenados[Math.ceil(pos)] - ordenados[bajo]) * (pos - bajo)
}

// Monte Carlo: cada corrida sortea un retorno por año. Si el capital se agota en el retiro, la corrida fracasa.
export function simular(p, { corridas = 1000, semilla = 1 } = {}) {
  const errores = validar(p)
  if (Object.keys(errores).length) throw new RangeError(`Datos inválidos: ${Object.keys(errores).join(', ')}`)
  const azar = mulberry32(semilla)
  const media = retornoReal(p.retorno, p.inflacion)
  const sigma = p.volatilidad / 100
  const añosAcumulando = p.edadRetiro - p.edad
  const añosTotales = p.edadFinal - p.edad
  const porAño = Array.from({ length: añosTotales + 1 }, () => new Array(corridas))
  let exitos = 0

  for (let c = 0; c < corridas; c++) {
    let capital = p.capital
    let agotado = false
    porAño[0][c] = capital
    for (let año = 1; año <= añosTotales; año++) {
      if (!agotado) {
        // Un año no puede perder más del 100 %: se acota el retorno en -99 %.
        const r = Math.max(-0.99, media + sigma * normal(azar))
        capital *= 1 + r
        capital += año <= añosAcumulando ? p.aporteMensual * 12 : -p.gastoMensual * 12
        if (capital <= 0) { capital = 0; agotado = true }
      } else {
        azar(); azar() // consume lo mismo que un año vivo: así la corrida no depende de cuándo se agotó otra
      }
      porAño[año][c] = capital
    }
    if (!agotado) exitos++
  }

  const bandas = porAño.map((valores, i) => {
    const o = Float64Array.from(valores).sort()
    return { edad: p.edad + i, p10: percentil(o, 0.1), p50: percentil(o, 0.5), p90: percentil(o, 0.9) }
  })
  return {
    tasaExito: exitos / corridas,
    bandas,
    medianaAlRetiro: bandas[añosAcumulando].p50,
    meta: numeroIndependencia(p.gastoMensual, p.tasaRetiro),
    añosHasta: añosHastaIndependencia(p),
  }
}
