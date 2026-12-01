export const SERVICIOS = [
  { id: 'corte', nombre: 'Corte', minutos: 30, precio: 9000 },
  { id: 'barba', nombre: 'Barba', minutos: 20, precio: 6000 },
  { id: 'completo', nombre: 'Corte y barba', minutos: 50, precio: 13500 },
]
// Minutos desde la medianoche. Domingo (0) cerrado; sábado sin turno de tarde.
export const HORARIOS = { 1: [[600, 780], [960, 1200]], 2: [[600, 780], [960, 1200]], 3: [[600, 780], [960, 1200]],
  4: [[600, 780], [960, 1200]], 5: [[600, 780], [960, 1200]], 6: [[600, 840]] }
const PASO = 10

export const hora = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
export const diaDeSemana = (fecha) => new Date(`${fecha}T12:00:00`).getDay()

// Dos intervalos se pisan si cada uno empieza antes de que termine el otro.
export const sePisan = (a, b) => a.inicio < b.inicio + b.minutos && b.inicio < a.inicio + a.minutos

export function horariosLibres(fecha, minutos, turnos, ahora) {
  if (!fecha || fecha < ahora.fecha) return []
  const ocupados = turnos.filter((t) => t.fecha === fecha)
  const libres = []
  for (const [abre, cierra] of HORARIOS[diaDeSemana(fecha)] ?? []) {
    for (let inicio = abre; inicio + minutos <= cierra; inicio += PASO) {
      if (fecha === ahora.fecha && inicio <= ahora.minutos) continue
      if (!ocupados.some((t) => sePisan({ inicio, minutos }, t))) libres.push(inicio)
    }
  }
  return libres
}

// Primer día, desde hoy, con al menos un horario libre: evita abrir la pantalla en un día sin turnos.
export function primerDiaLibre(minutos, turnos, ahora) {
  const d = new Date(`${ahora.fecha}T00:00:00Z`)
  for (let i = 0; i < 60; i++) {
    const fecha = d.toISOString().slice(0, 10)
    if (horariosLibres(fecha, minutos, turnos, ahora).length) return fecha
    d.setUTCDate(d.getUTCDate() + 1)
  }
  return ahora.fecha
}

// Vuelve a controlar la disponibilidad al confirmar: otra pestaña pudo tomar el horario.
export function reservar(turnos, { id, fecha, servicio, inicio, cliente }, ahora) {
  const s = SERVICIOS.find((x) => x.id === servicio)
  if (!s) throw new RangeError('Elegí un servicio.')
  if (cliente.trim().length < 2) throw new RangeError('Escribí el nombre de quien viene.')
  if (!horariosLibres(fecha, s.minutos, turnos, ahora).includes(inicio)) {
    throw new RangeError('Ese horario ya no está disponible. Elegí otro.')
  }
  return [...turnos, { id, fecha, servicio, inicio, minutos: s.minutos, cliente: cliente.trim() }]
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.inicio - b.inicio)
}
