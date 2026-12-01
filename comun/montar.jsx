import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './base.css'

export function montar(App) {
  createRoot(document.getElementById('raiz')).render(
    <StrictMode>
      <a className="volver" href="../">Volver a los proyectos</a>
      <App />
    </StrictMode>,
  )
}

// Estado que sobrevive a recargar la página. "esValido" evita que datos dañados rompan la pantalla.
export function useGuardado(clave, inicial, esValido = () => true) {
  const [valor, setValor] = useState(() => {
    try {
      const leido = JSON.parse(localStorage.getItem(clave))
      if (leido !== null && esValido(leido)) return leido
    } catch { /* sin acceso o texto inválido: se usa el valor inicial */ }
    return typeof inicial === 'function' ? inicial() : inicial
  })
  const [fallo, setFallo] = useState(false)
  useEffect(() => {
    try {
      localStorage.setItem(clave, JSON.stringify(valor))
      setFallo(false)
    } catch {
      setFallo(true)
    }
  }, [clave, valor])
  return [valor, setValor, fallo]
}

export const pesos = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 })

// Fecha local en formato AAAA-MM-DD (toISOString usaría la fecha de Londres).
export const fechaLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
