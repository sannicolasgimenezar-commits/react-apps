import { useState } from 'react'
import { fechaLocal, pesos, useGuardado } from '../comun/montar'
import { SERVICIOS, hora, horariosLibres, primerDiaLibre, reservar } from './logica'

const momento = () => {
  const d = new Date()
  return { fecha: fechaLocal(d), minutos: d.getHours() * 60 + d.getMinutes() }
}
const corta = (f) => f.split('-').reverse().join('/')

export default function App() {
  const [turnos, setTurnos, fallo] = useGuardado('turnos-v1', [], Array.isArray)
  const [servicio, setServicio] = useState('corte')
  const [fecha, setFecha] = useState(() => primerDiaLibre(SERVICIOS[0].minutos, turnos, momento()))
  const [inicio, setInicio] = useState(null)
  const [cliente, setCliente] = useState('')
  const [mensaje, setMensaje] = useState('')
  const s = SERVICIOS.find((x) => x.id === servicio)
  const libres = horariosLibres(fecha, s.minutos, turnos, momento())
  const elegido = libres.includes(inicio) ? inicio : null
  const proximos = turnos.filter((t) => t.fecha >= momento().fecha)

  function confirmar(e) {
    e.preventDefault()
    try {
      setTurnos(reservar(turnos, { id: crypto.randomUUID(), fecha, servicio, inicio: elegido, cliente }, momento()))
      setMensaje(`Turno confirmado el ${corta(fecha)} a las ${hora(elegido)}.`)
      setInicio(null)
      setCliente('')
    } catch (error) {
      setMensaje(error.message)
    }
  }

  return (
    <main>
      <h1>Barbería La Tijera</h1>
      <form onSubmit={confirmar}>
        <fieldset>
          <legend>Servicio</legend>
          {SERVICIOS.map((x) => (
            <label key={x.id} className="opcion">
              <input type="radio" name="servicio" checked={servicio === x.id} onChange={() => setServicio(x.id)} />
              <span><b>{x.nombre}</b><small>{x.minutos} minutos, {pesos.format(x.precio)}</small></span>
            </label>
          ))}
        </fieldset>
        <label className="campo">Día <input type="date" min={momento().fecha} value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
        <fieldset>
          <legend>Horario</legend>
          {libres.length === 0 && <p>No quedan horarios ese día. Probá con otra fecha; los domingos está cerrado.</p>}
          <div className="horarios">
            {libres.map((m) => (
              <button key={m} type="button" aria-pressed={elegido === m} onClick={() => setInicio(m)}>{hora(m)}</button>
            ))}
          </div>
        </fieldset>
        <label className="campo">Tu nombre <input value={cliente} onChange={(e) => setCliente(e.target.value)} maxLength={60} /></label>
        <button className="confirmar" disabled={elegido === null}>Confirmar turno</button>
      </form>
      <p role="status">{fallo ? 'El navegador no permite guardar: los turnos se perderán al cerrar.' : mensaje}</p>
      <section>
        <h2>Próximos turnos</h2>
        {proximos.length === 0 ? <p>Todavía no hay turnos.</p> : (
          <ul>{proximos.map((t) => (
            <li key={t.id}>
              <span><b>{corta(t.fecha)} {hora(t.inicio)}</b> {t.cliente}, {SERVICIOS.find((x) => x.id === t.servicio)?.nombre}</span>
              <button type="button" onClick={() => setTurnos(turnos.filter((x) => x.id !== t.id))} aria-label={`Cancelar turno de ${t.cliente}`}>Cancelar</button>
            </li>
          ))}</ul>
        )}
      </section>
      <footer>Negocio ficticio. Los turnos quedan solo en este navegador.</footer>
    </main>
  )
}
