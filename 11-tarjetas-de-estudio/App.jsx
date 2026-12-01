import { useState } from 'react'
import { fechaLocal, useGuardado } from '../comun/montar'
import { importarLineas, nuevaTarjeta, pendientes, repasar, tarjetasValidas } from './logica'

const EJEMPLO = [
  ['¿Qué devuelve typeof null?', '"object": es un error histórico de JavaScript.'],
  ['¿Para qué sirve la prop key en React?', 'Para identificar cada elemento de una lista entre renderizados.'],
  ['¿Qué hace un índice en SQL?', 'Acelera las búsquedas a cambio de espacio y escrituras más lentas.'],
]
const BOTONES = [['otra', 'No la sabía'], ['dificil', 'Difícil'], ['bien', 'Bien'], ['facil', 'Fácil']]

export default function App() {
  const hoy = fechaLocal()
  const [tarjetas, setTarjetas, fallo] = useGuardado('tarjetas-v1',
    () => EJEMPLO.map(([f, d], i) => nuevaTarjeta(f, d, `ejemplo-${i}`, hoy)), tarjetasValidas)
  const [visible, setVisible] = useState(false)
  const [texto, setTexto] = useState('')
  const [mensaje, setMensaje] = useState('')
  const cola = pendientes(tarjetas, hoy)
  const actual = cola[0]

  function responder(calidad) {
    const nueva = repasar(actual, calidad, hoy)
    // Las que fallaron van al final de la cola para volver a verlas hoy.
    const resto = tarjetas.filter((t) => t.id !== actual.id)
    setTarjetas(calidad === 'otra' ? [...resto, nueva] : tarjetas.map((t) => (t.id === actual.id ? nueva : t)))
    setVisible(false)
  }

  function importar(e) {
    e.preventDefault()
    try {
      const nuevas = importarLineas(texto, hoy, () => crypto.randomUUID())
      if (!nuevas.length) throw new SyntaxError('Escribí al menos una línea.')
      setTarjetas([...tarjetas, ...nuevas])
      setTexto('')
      setMensaje(`${nuevas.length} ${nuevas.length === 1 ? 'tarjeta agregada' : 'tarjetas agregadas'}.`)
    } catch (error) {
      setMensaje(error.message)
    }
  }

  return (
    <main>
      <h1>Repaso</h1>
      <p data-prueba="pendientes">{cola.length} para hoy, {tarjetas.length} en total.</p>
      {fallo && <p role="alert">No se puede guardar el progreso en este navegador.</p>}
      {actual ? (
        <section className="ficha" aria-live="polite">
          <p className="frente">{actual.frente}</p>
          {visible ? (
            <>
              <p className="dorso">{actual.dorso}</p>
              <div className="botones">{BOTONES.map(([c, t]) => <button key={c} type="button" onClick={() => responder(c)}>{t}</button>)}</div>
            </>
          ) : <button type="button" className="ver" onClick={() => setVisible(true)}>Ver respuesta</button>}
        </section>
      ) : <section className="ficha"><p className="frente">Terminaste el repaso de hoy.</p></section>}
      <form onSubmit={importar}>
        <label htmlFor="nuevas">Agregar tarjetas, una por línea: pregunta ; respuesta</label>
        <textarea id="nuevas" rows="4" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <button>Agregar</button>
        <p role="status">{mensaje}</p>
      </form>
      <details>
        <summary>Todas las tarjetas</summary>
        <ul>{tarjetas.map((t) => (
          <li key={t.id}><span>{t.frente}<small>Próximo repaso: {t.proxima.split('-').reverse().join('/')}</small></span>
            <button type="button" aria-label={`Borrar ${t.frente}`} onClick={() => setTarjetas(tarjetas.filter((x) => x.id !== t.id))}>Borrar</button></li>
        ))}</ul>
      </details>
    </main>
  )
}
