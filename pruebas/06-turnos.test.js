import { describe, expect, test } from 'vitest'
import { hora, horariosLibres, primerDiaLibre, reservar } from '../06-reserva-de-turnos/logica'

const ahora = { fecha: '2026-03-02', minutos: 0 } // lunes
const turno = { id: 'a', fecha: '2026-03-02', servicio: 'corte', inicio: 630, cliente: 'Ana' }

describe('turnos', () => {
  test('ningún horario se pasa del cierre', () => {
    const libres = horariosLibres('2026-03-02', 50, [], ahora)
    expect(hora(libres[0])).toBe('10:00')
    expect(libres).toContain(730)
    expect(libres).not.toContain(740)
    expect(hora(libres.at(-1))).toBe('19:10')
  })

  test('domingo, fechas pasadas y horas que ya pasaron no se ofrecen', () => {
    expect(horariosLibres('2026-03-08', 30, [], ahora)).toEqual([])
    expect(horariosLibres('2026-03-01', 30, [], ahora)).toEqual([])
    expect(horariosLibres('2026-03-02', 30, [], { ...ahora, minutos: 1100 })[0]).toBe(1110)
  })

  test('un turno bloquea solo lo que se superpone', () => {
    const turnos = reservar([], turno, ahora)
    const libres = horariosLibres(turno.fecha, 30, turnos, ahora)
    expect(libres).toContain(600) // termina justo cuando empieza el otro
    expect(libres).toContain(660) // empieza justo cuando termina
    expect(libres.some((m) => m > 600 && m < 660)).toBe(false)
  })

  test('propone el primer día con lugar', () => {
    expect(primerDiaLibre(30, [], { fecha: '2026-03-07', minutos: 1400 })).toBe('2026-03-09') // sábado a la noche
    expect(primerDiaLibre(30, [], ahora)).toBe('2026-03-02')
  })

  test('no permite reservar dos veces ni sin nombre', () => {
    const turnos = reservar([], turno, ahora)
    expect(() => reservar(turnos, { ...turno, id: 'b' }, ahora)).toThrow('disponible')
    expect(() => reservar([], { ...turno, cliente: ' ' }, ahora)).toThrow('nombre')
    expect(() => reservar([], { ...turno, servicio: 'x' }, ahora)).toThrow('servicio')
  })
})
