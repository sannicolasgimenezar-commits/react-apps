import { describe, expect, test } from 'vitest'
import {
  PREDETERMINADOS, añosHastaIndependencia, mulberry32, normal, numeroIndependencia, percentil, retornoReal, simular, validar,
} from '../12-independencia-financiera/logica'

const base = { ...PREDETERMINADOS, volatilidad: 0 }

describe('azar con semilla', () => {
  test('la misma semilla repite la secuencia y otra la cambia', () => {
    const a = mulberry32(7), b = mulberry32(7), c = mulberry32(8)
    const x = [a(), a(), a()]
    expect(x).toEqual([b(), b(), b()])
    expect(x).not.toEqual([c(), c(), c()])
    expect(x.every((n) => n >= 0 && n < 1)).toBe(true)
  })

  test('la normal estándar tiene media ~0 y desvío ~1', () => {
    const azar = mulberry32(3)
    const muestra = Array.from({ length: 20000 }, () => normal(azar))
    const media = muestra.reduce((s, n) => s + n, 0) / muestra.length
    const desvio = Math.sqrt(muestra.reduce((s, n) => s + (n - media) ** 2, 0) / muestra.length)
    expect(Math.abs(media)).toBeLessThan(0.03)
    expect(Math.abs(desvio - 1)).toBeLessThan(0.03)
  })
})

describe('cuentas básicas', () => {
  test('retorno real descuenta la inflación sin restar a ojo', () => {
    expect(retornoReal(10, 0)).toBeCloseTo(0.1)
    expect(retornoReal(3, 3)).toBeCloseTo(0)
    expect(retornoReal(7, 3)).toBeCloseTo(1.07 / 1.03 - 1)
  })

  test('el número de independencia es 25 veces el gasto anual con 4 %', () => {
    expect(numeroIndependencia(1000, 4)).toBe(300000)
    expect(numeroIndependencia(1000, 5)).toBe(240000)
  })

  test('percentiles con interpolación', () => {
    expect(percentil([1, 2, 3, 4, 5], 0.5)).toBe(3)
    expect(percentil([10, 20], 0.5)).toBe(15)
    expect(percentil([5], 0.9)).toBe(5)
    expect(percentil([], 0.5)).toBeNaN()
  })

  test('años hasta la independencia sin rendimiento: meta dividida por el aporte anual', () => {
    const p = { ...base, retorno: 3, inflacion: 3, capital: 0, aporteMensual: 100, gastoMensual: 100 }
    expect(añosHastaIndependencia(p)).toBe(25) // 30.000 / 1.200 por año
    expect(añosHastaIndependencia({ ...p, capital: 30000 })).toBe(0)
    expect(añosHastaIndependencia({ ...p, aporteMensual: 0 })).toBeNull()
  })

  test('con rendimiento positivo se llega antes', () => {
    const sin = añosHastaIndependencia({ ...base, retorno: 3, inflacion: 3 })
    const con = añosHastaIndependencia({ ...base, retorno: 8, inflacion: 3 })
    expect(con).toBeLessThan(sin)
  })
})

describe('validación', () => {
  test('acepta los valores por defecto', () => {
    expect(validar(PREDETERMINADOS)).toEqual({})
  })

  test.each([
    [{ edad: 17 }, 'edad'], [{ capital: -1 }, 'capital'], [{ gastoMensual: 0 }, 'gastoMensual'],
    [{ retorno: NaN }, 'retorno'], [{ volatilidad: '15' }, 'volatilidad'], [{ tasaRetiro: 0 }, 'tasaRetiro'],
    [{ edadRetiro: 30 }, 'edadRetiro'], [{ edadFinal: 55 }, 'edadFinal'], [{ inflacion: Infinity }, 'inflacion'],
  ])('rechaza %j', (cambio, campo) => {
    expect(Object.keys(validar({ ...PREDETERMINADOS, ...cambio }))).toContain(campo)
  })

  test('simular se niega a correr con datos inválidos', () => {
    expect(() => simular({ ...PREDETERMINADOS, capital: -5 })).toThrow(RangeError)
  })
})

describe('simulación', () => {
  test('es reproducible con la misma semilla', () => {
    const a = simular(PREDETERMINADOS, { corridas: 200, semilla: 5 })
    const b = simular(PREDETERMINADOS, { corridas: 200, semilla: 5 })
    expect(a).toEqual(b)
    expect(simular(PREDETERMINADOS, { corridas: 200, semilla: 6 }).bandas[20]).not.toEqual(a.bandas[20])
  })

  test('sin volatilidad todas las corridas coinciden con la cuenta exacta', () => {
    const p = { ...base, edad: 56, edadRetiro: 58, edadFinal: 60, capital: 1000, aporteMensual: 100, gastoMensual: 50, retorno: 3, inflacion: 3 }
    const r = simular(p, { corridas: 50 })
    // retorno real 0: 1000 → 2200 → 3400 al retiro → 2800 → 2200
    expect(r.bandas.map((b) => b.p50)).toEqual([1000, 2200, 3400, 2800, 2200])
    expect(r.bandas.every((b) => b.p10 === b.p50 && b.p50 === b.p90)).toBe(true)
    expect(r.medianaAlRetiro).toBe(3400)
    expect(r.tasaExito).toBe(1)
  })

  test('un gasto imposible agota el capital en todas las corridas y se queda en cero', () => {
    const r = simular({ ...base, capital: 0, aporteMensual: 0, gastoMensual: 1000 }, { corridas: 100 })
    expect(r.tasaExito).toBe(0)
    expect(r.bandas.at(-1)).toMatchObject({ p10: 0, p50: 0, p90: 0 })
    expect(r.bandas.every((b) => b.p50 >= 0)).toBe(true)
  })

  test('las bandas están ordenadas y más volatilidad las ensancha', () => {
    const baja = simular({ ...PREDETERMINADOS, volatilidad: 5 }, { corridas: 500, semilla: 2 })
    const alta = simular({ ...PREDETERMINADOS, volatilidad: 25 }, { corridas: 500, semilla: 2 })
    for (const b of alta.bandas) expect(b.p10 <= b.p50 && b.p50 <= b.p90).toBe(true)
    const abre = (r) => r.bandas[25].p90 - r.bandas[25].p10
    expect(abre(alta)).toBeGreaterThan(abre(baja))
  })

  test('gastar menos mejora la probabilidad de éxito', () => {
    const exito = (gastoMensual) => simular({ ...PREDETERMINADOS, gastoMensual }, { corridas: 500, semilla: 4 }).tasaExito
    expect(exito(800)).toBeGreaterThanOrEqual(exito(1500))
    expect(exito(1500)).toBeGreaterThanOrEqual(exito(3000))
    expect(exito(800)).toBeGreaterThan(exito(3000))
  })

  test('devuelve una banda por cada año hasta la edad final', () => {
    const r = simular(PREDETERMINADOS, { corridas: 10 })
    expect(r.bandas).toHaveLength(PREDETERMINADOS.edadFinal - PREDETERMINADOS.edad + 1)
    expect(r.bandas[0].edad).toBe(30)
    expect(r.bandas.at(-1).edad).toBe(90)
  })
})
