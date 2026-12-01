import { describe, expect, test } from 'vitest'
import { importarLineas, nuevaTarjeta, pendientes, repasar } from '../11-tarjetas-de-estudio/logica'

const hoy = '2026-01-01'
const t = nuevaTarjeta('p', 'r', 1, hoy)

describe('repetición espaciada', () => {
  test('los intervalos crecen: 1, 6 y después según la facilidad', () => {
    const a = repasar(t, 'bien', hoy)
    const b = repasar(a, 'bien', a.proxima)
    const c = repasar(b, 'bien', b.proxima)
    expect([a.intervalo, b.intervalo, c.intervalo]).toEqual([1, 6, 15])
    expect(c.proxima).toBe('2026-01-23')
  })

  test('fallar reinicia el intervalo y la deja para hoy', () => {
    const r = repasar({ ...t, aciertos: 5, intervalo: 60 }, 'otra', hoy)
    expect(r).toMatchObject({ aciertos: 0, intervalo: 0, proxima: hoy, facilidad: 2.3 })
  })

  test('la facilidad nunca baja de 1,3 y el intervalo tiene tope', () => {
    let x = t
    for (let i = 0; i < 20; i++) x = repasar(x, 'otra', hoy)
    expect(x.facilidad).toBe(1.3)
    expect(repasar({ ...t, aciertos: 9, intervalo: 300 }, 'facil', hoy).intervalo).toBe(365)
    expect(() => repasar(t, 'x', hoy)).toThrow(RangeError)
  })

  test('difícil siempre avanza, aunque poco', () => {
    expect(repasar({ ...t, aciertos: 3, intervalo: 2 }, 'dificil', hoy).intervalo).toBe(3)
  })

  test('muestra solo las que tocan, la más atrasada primero', () => {
    const l = [{ ...t, proxima: '2026-01-02' }, { ...t, id: 2 }, { ...t, id: 3, proxima: '2025-12-01' }]
    expect(pendientes(l, hoy).map((x) => x.id)).toEqual([3, 2])
  })

  test('importa líneas y señala la que está mal', () => {
    let n = 0
    expect(importarLineas('a ; b; c\n\n d;e ', hoy, () => n++).map((x) => [x.frente, x.dorso])).toEqual([['a', 'b; c'], ['d', 'e']])
    expect(() => importarLineas('a;b\nsin', hoy, () => 0)).toThrow('Línea 2')
  })
})
