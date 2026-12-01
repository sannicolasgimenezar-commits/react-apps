// Las fechas son texto AAAA-MM-DD. Se opera en UTC para que el cambio de hora no saltee días.
export function sumarDias(fecha, n) {
  const d = new Date(`${fecha}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export const ultimosDias = (hoy, n) => Array.from({ length: n }, (_, i) => sumarDias(hoy, i - n + 1))

export function alternar(habito, fecha) {
  const dias = habito.dias.includes(fecha) ? habito.dias.filter((d) => d !== fecha) : [...habito.dias, fecha].sort()
  return { ...habito, dias }
}

// La racha sigue viva si hoy todavía no se marcó pero ayer sí.
export function rachaActual(dias, hoy) {
  const hechos = new Set(dias)
  let dia = hechos.has(hoy) ? hoy : sumarDias(hoy, -1)
  let n = 0
  while (hechos.has(dia)) { n++; dia = sumarDias(dia, -1) }
  return n
}

export function mejorRacha(dias) {
  const orden = [...new Set(dias)].sort()
  let mejor = 0
  let racha = 0
  orden.forEach((d, i) => {
    racha = i && sumarDias(orden[i - 1], 1) === d ? racha + 1 : 1
    mejor = Math.max(mejor, racha)
  })
  return mejor
}

export function cumplimiento(dias, hoy, n = 30) {
  const hechos = new Set(dias)
  return Math.round((ultimosDias(hoy, n).filter((d) => hechos.has(d)).length / n) * 100)
}

export const habitosValidos = (lista) => Array.isArray(lista)
  && lista.every((h) => typeof h?.nombre === 'string' && Array.isArray(h.dias))
