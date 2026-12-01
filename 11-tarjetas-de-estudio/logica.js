export const sumarDias = (f, n) => new Date(Date.parse(`${f}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10)

export const nuevaTarjeta = (frente, dorso, id, hoy) => ({
  id, frente: frente.trim(), dorso: dorso.trim(), intervalo: 0, facilidad: 2.5, aciertos: 0, proxima: hoy,
})

// Repetición espaciada, versión simplificada del algoritmo SM-2.
// calidad: 'otra' (no la sabía), 'dificil', 'bien' o 'facil'.
export function repasar(t, calidad, hoy) {
  if (calidad === 'otra') {
    return { ...t, aciertos: 0, intervalo: 0, facilidad: Math.max(1.3, t.facilidad - 0.2), proxima: hoy }
  }
  const ajuste = { dificil: -0.15, bien: 0, facil: 0.15 }[calidad]
  if (ajuste === undefined) throw new RangeError('Calidad desconocida')
  const facilidad = Math.max(1.3, t.facilidad + ajuste)
  const aciertos = t.aciertos + 1
  let intervalo = aciertos === 1 ? 1 : aciertos === 2 ? 6 : Math.round(t.intervalo * facilidad)
  if (calidad === 'dificil' && aciertos > 2) intervalo = Math.max(t.intervalo + 1, Math.round(t.intervalo * 1.2))
  if (calidad === 'facil' && aciertos === 1) intervalo = 4
  intervalo = Math.min(intervalo, 365)
  return { ...t, aciertos, intervalo, facilidad: Math.round(facilidad * 100) / 100, proxima: sumarDias(hoy, intervalo) }
}

export const pendientes = (tarjetas, hoy) => tarjetas.filter((t) => t.proxima <= hoy)
  .sort((a, b) => a.proxima.localeCompare(b.proxima))

// Una tarjeta por línea: "pregunta ; respuesta".
export function importarLineas(texto, hoy, nuevoId) {
  return texto.split('\n').map((l) => l.trim()).filter(Boolean).map((linea, i) => {
    const corte = linea.indexOf(';')
    const frente = linea.slice(0, corte).trim()
    const dorso = linea.slice(corte + 1).trim()
    if (corte < 0 || !frente || !dorso) throw new SyntaxError(`Línea ${i + 1}: usá el formato "pregunta ; respuesta".`)
    return nuevaTarjeta(frente, dorso, nuevoId(), hoy)
  })
}

export const tarjetasValidas = (l) => Array.isArray(l) && l.every((t) => typeof t?.frente === 'string' && typeof t.proxima === 'string')
