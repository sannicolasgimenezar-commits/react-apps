import { useState } from 'react'
import { fechaLocal, useGuardado } from '../comun/montar'
import { alternar, cumplimiento, habitosValidos, mejorRacha, rachaActual, ultimosDias } from './logica'

const DIAS = 35
const leible = (f) => f.split('-').reverse().join('/')

export default function App() {
  const [habitos, setHabitos, fallo] = useGuardado('habitos-v1', [], habitosValidos)
  const [nombre, setNombre] = useState('')
  const [aBorrar, setABorrar] = useState(null)
  const hoy = fechaLocal()

  function agregar(e) {
    e.preventDefault()
    if (!nombre.trim()) return
    setHabitos([...habitos, { id: crypto.randomUUID(), nombre: nombre.trim(), dias: [] }])
    setNombre('')
  }
  const marcar = (id, dia) => setHabitos(habitos.map((h) => (h.id === id ? alternar(h, dia) : h)))

  return (
    <main>
      <h1>Un día más</h1>
      <form onSubmit={agregar}>
        <label className="oculto-visual" htmlFor="nombre">Nuevo hábito</label>
        <input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Leer 20 minutos" maxLength={50} />
        <button>Agregar hábito</button>
      </form>
      {fallo && <p role="alert">El navegador no permite guardar los cambios.</p>}
      {habitos.length === 0 && <p>Sumá un hábito y marcá cada día que lo cumplas. Podés completar días anteriores.</p>}
      {habitos.map((h) => (
        <article key={h.id} aria-label={h.nombre}>
          <header>
            <h2>{h.nombre}</h2>
            <button type="button" className="hoy" aria-pressed={h.dias.includes(hoy)} onClick={() => marcar(h.id, hoy)}>
              {h.dias.includes(hoy) ? 'Hecho hoy' : 'Marcar hoy'}
            </button>
          </header>
          <dl>
            <div><dt>Racha actual</dt><dd data-prueba="racha">{rachaActual(h.dias, hoy)}</dd></div>
            <div><dt>Mejor racha</dt><dd>{mejorRacha(h.dias)}</dd></div>
            <div><dt>Últimos 30 días</dt><dd>{cumplimiento(h.dias, hoy)}%</dd></div>
          </dl>
          <div className="calendario" role="group" aria-label={`Últimos ${DIAS} días`}>
            {ultimosDias(hoy, DIAS).map((d) => (
              <button key={d} type="button" aria-pressed={h.dias.includes(d)} aria-label={leible(d)} title={leible(d)} onClick={() => marcar(h.id, d)}>
                {Number(d.slice(8))}
              </button>
            ))}
          </div>
          {aBorrar === h.id ? (
            <p>Se borra todo su historial.{' '}
              <button type="button" className="borrar" onClick={() => setHabitos(habitos.filter((x) => x.id !== h.id))}>Sí, borrar</button>{' '}
              <button type="button" className="borrar" onClick={() => setABorrar(null)}>Conservar</button></p>
          ) : <button type="button" className="borrar" onClick={() => setABorrar(h.id)}>Borrar hábito</button>}
        </article>
      ))}
    </main>
  )
}
