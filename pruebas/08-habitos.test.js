import { describe, expect, test } from 'vitest'
import { alternar, cumplimiento, mejorRacha, rachaActual, sumarDias, ultimosDias } from '../08-habitos/logica'

describe('hábitos', () => {
  test('suma días entre meses, años y bisiestos', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01')
    expect(sumarDias('2028-02-28', 1)).toBe('2028-02-29')
    expect(ultimosDias('2026-03-02', 3)).toEqual(['2026-02-28', '2026-03-01', '2026-03-02'])
  })

  test('la racha actual tolera que hoy esté pendiente', () => {
    const dias = ['2026-03-01', '2026-03-02', '2026-03-03']
    expect(rachaActual(dias, '2026-03-03')).toBe(3)
    expect(rachaActual(dias, '2026-03-04')).toBe(3)
    expect(rachaActual(dias, '2026-03-05')).toBe(0)
  })

  test('encuentra la mejor racha aunque los días vengan desordenados', () => {
    expect(mejorRacha(['2026-01-05', '2026-01-02', '2026-01-01', '2026-01-03', '2026-01-03'])).toBe(3)
    expect(mejorRacha([])).toBe(0)
  })

  test('marcar dos veces vuelve al estado anterior', () => {
    const h = { nombre: 'x', dias: ['2026-01-01'] }
    expect(alternar(alternar(h, '2026-01-02'), '2026-01-02')).toEqual(h)
  })

  test('calcula el cumplimiento sobre la ventana pedida', () => {
    expect(cumplimiento(['2026-01-10', '2026-01-09', '2025-01-01'], '2026-01-10', 4)).toBe(50)
  })
})
