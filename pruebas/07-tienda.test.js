import { describe, expect, test } from 'vitest'
import { PRODUCTOS, carrito, carritoValido, filtrar, totales } from '../07-tienda-online/logica'

describe('tienda', () => {
  test('busca sin importar acentos y combina filtros', () => {
    expect(filtrar(PRODUCTOS, { q: 'ACÉITE' })).toHaveLength(1)
    const secos = filtrar(PRODUCTOS, { rubro: 'Frutos secos', orden: 'barato' })
    expect(secos.map((p) => p.precio)).toEqual([5100, 7600, 8900])
  })

  test('ordenar no altera el catálogo', () => {
    const antes = PRODUCTOS.map((p) => p.id)
    filtrar(PRODUCTOS, { orden: 'caro' })
    expect(PRODUCTOS.map((p) => p.id)).toEqual(antes)
  })

  test('el carrito respeta el stock y borra las líneas en cero', () => {
    expect(carrito({}, { tipo: 'sumar', id: 6, cantidad: 10 })).toEqual({ 6: 3 })
    expect(carrito({}, { tipo: 'sumar', id: 4, cantidad: 1 })).toEqual({})
    expect(carrito({ 6: 2 }, { tipo: 'fijar', id: 6, cantidad: NaN })).toEqual({})
    expect(carrito({ 6: 2 }, { tipo: 'fijar', id: 99, cantidad: 1 })).toEqual({ 6: 2 })
  })

  test('cobra el envío por debajo del mínimo', () => {
    expect(totales({ 2: 1 })).toMatchObject({ subtotal: 4200, envio: 4500, total: 8700 })
    expect(totales({ 1: 4 })).toMatchObject({ envio: 0, total: 39200, unidades: 4 })
    expect(totales({}).total).toBe(0)
  })

  test('descarta carritos guardados que no tengan sentido', () => {
    expect(carritoValido({ 1: 2 })).toBe(true)
    for (const mal of [[], { 1: 99 }, { 1: -1 }, { 50: 1 }, null]) expect(carritoValido(mal)).toBe(false)
  })
})
