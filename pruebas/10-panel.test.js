import { describe, expect, test } from 'vitest'
import { generarVentas } from '../10-panel-de-ventas/datos'
import { agrupar, indicadores, ordenar, periodoAnterior } from '../10-panel-de-ventas/logica'

const v = (fecha, importe, sucursal = 'A', producto = 'x') => ({ fecha, importe, unidades: 1, sucursal, producto })
const datos = [v('2026-01-01', 100), v('2026-01-02', 100), v('2026-01-03', 150), v('2026-01-04', 150, 'B', 'y')]

describe('panel de ventas', () => {
  test('los datos de ejemplo son reproducibles', () => {
    expect(generarVentas()).toEqual(generarVentas())
    expect(generarVentas()).toHaveLength(181 * 15)
  })

  test('el período anterior tiene la misma duración', () => {
    expect(periodoAnterior({ desde: '2026-03-01', hasta: '2026-03-10', sucursal: '' }))
      .toEqual({ desde: '2026-02-19', hasta: '2026-02-28', sucursal: '' })
  })

  test('calcula total, promedio y variación', () => {
    const r = indicadores(datos, { desde: '2026-01-03', hasta: '2026-01-04', sucursal: '' }, '2026-01-01')
    expect([r.total, r.promedioDiario, r.variacion]).toEqual([300, 150, 0.5])
  })

  test('sin período anterior completo no informa variación', () => {
    expect(indicadores(datos, { desde: '2026-01-02', hasta: '2026-01-04', sucursal: '' }, '2026-01-01').variacion).toBeNull()
  })

  test('agrupa y ordena por texto o número', () => {
    const g = agrupar(datos, (x) => x.producto)
    expect(ordenar(g, 'importe', true).map((x) => x.nombre)).toEqual(['y', 'x'])
    expect(ordenar(g, 'nombre', false).map((x) => x.nombre)).toEqual(['y', 'x'])
    expect(g[0]).toMatchObject({ importe: 350, unidades: 3 })
  })
})
