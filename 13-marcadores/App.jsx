import { useState } from 'react'
import { fechaLocal, useGuardado } from '../comun/montar'
import { agregar, contar, crear, exportar, filtrar, importar, normalizarEtiquetas } from './logica'

const EJEMPLOS = [
  ['https://developer.mozilla.org/es/', 'MDN Web Docs', 'html,css,js', 'Referencias'],
  ['https://react.dev/', 'Documentación de React', 'react,js', 'Referencias'],
  ['https://www.postgresql.org/docs/', 'Manual de PostgreSQL', 'sql', 'Referencias'],
  ['https://docs.djangoproject.com/es/', 'Documentación de Django', 'python,django', 'Referencias'],
  ['https://vite.dev/', 'Vite', 'js,herramientas', 'Herramientas'],
  ['https://www.python.org/', 'Python', 'python', ''],
]
const ejemplos = () => EJEMPLOS.map(([url, titulo, etiquetas, carpeta]) => crear({ url, titulo, etiquetas, carpeta }, fechaLocal()))
const esValido = (v) => Array.isArray(v) && v.every((m) => m && typeof m.url === 'string' && typeof m.titulo === 'string' && Array.isArray(m.etiquetas) && typeof m.carpeta === 'string')
const MAX_ARCHIVO = 5 * 1024 * 1024
const MOSTRAR = 200

function Fila({ m, alBorrar, alEditar }) {
  const [modo, setModo] = useState('ver')
  const [borrador, setBorrador] = useState({ titulo: m.titulo, etiquetas: m.etiquetas.join(', ') })
  const guardar = (e) => {
    e.preventDefault()
    if (!borrador.titulo.trim()) return
    alEditar(m.url, { titulo: borrador.titulo.trim().slice(0, 300), etiquetas: normalizarEtiquetas(borrador.etiquetas) })
    setModo('ver')
  }
  return (
    <li>
      {modo === 'editar' ? (
        <form onSubmit={guardar} className="edicion">
          <label>Título<input value={borrador.titulo} maxLength={300} onChange={(e) => setBorrador({ ...borrador, titulo: e.target.value })} /></label>
          <label>Etiquetas<input value={borrador.etiquetas} onChange={(e) => setBorrador({ ...borrador, etiquetas: e.target.value })} /></label>
          <div className="acciones"><button type="submit">Guardar cambios</button><button type="button" className="plano" onClick={() => setModo('ver')}>Cancelar</button></div>
        </form>
      ) : (
        <>
          <div>
            <a href={m.url} target="_blank" rel="noopener noreferrer">{m.titulo}</a>
            <p className="origen">{new URL(m.url).hostname}{m.carpeta && ` · ${m.carpeta}`}{m.agregado && ` · ${m.agregado}`}</p>
            {m.etiquetas.length > 0 && <p className="etiquetas">{m.etiquetas.map((e) => <span key={e}>{e}</span>)}</p>}
          </div>
          <div className="acciones">
            {modo === 'borrar' ? (
              <>
                <button type="button" className="peligro" onClick={() => alBorrar(m.url)}>Borrar marcador</button>
                <button type="button" className="plano" onClick={() => setModo('ver')}>Conservar</button>
              </>
            ) : (
              <>
                <button type="button" className="plano" aria-label={`Editar ${m.titulo}`} onClick={() => setModo('editar')}>Editar</button>
                <button type="button" className="plano" aria-label={`Borrar ${m.titulo}`} onClick={() => setModo('borrar')}>Borrar</button>
              </>
            )}
          </div>
        </>
      )}
    </li>
  )
}

export default function App() {
  const [lista, setLista, falloGuardado] = useGuardado('marcadores-v1', ejemplos, esValido)
  const [nuevo, setNuevo] = useState({ url: '', titulo: '', etiquetas: '', carpeta: '' })
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [filtro, setFiltro] = useState({ consulta: '', etiqueta: '', carpeta: null })
  const [vaciando, setVaciando] = useState(false)

  const visibles = filtrar(lista, filtro)
  const etiquetas = contar(lista, 'etiquetas')
  const carpetas = contar(lista, 'carpeta')

  const guardar = (e) => {
    e.preventDefault()
    try {
      const { lista: nueva, duplicados } = agregar(lista, [crear(nuevo, fechaLocal())])
      if (duplicados) return setError('Ese enlace ya está guardado.')
      setLista(nueva)
      setNuevo({ url: '', titulo: '', etiquetas: '', carpeta: '' })
      setError('')
      setAviso('Marcador guardado.')
    } catch (err) {
      setError(err.message)
    }
  }

  const leerArchivo = async (e) => {
    const archivo = e.target.files[0]
    e.target.value = ''
    if (!archivo) return
    if (archivo.size > MAX_ARCHIVO) return setAviso('El archivo pesa más de 5 MB: probá con una exportación más chica.')
    const { marcadores, omitidos } = importar(await archivo.text())
    if (!marcadores.length) return setAviso('No encontré marcadores en ese archivo. Tiene que ser el HTML que exporta el navegador.')
    const r = agregar(lista, marcadores)
    setLista(r.lista)
    setAviso(`Importados ${r.agregados}. Repetidos: ${r.duplicados}. Omitidos por no ser enlaces web: ${omitidos}.`)
  }

  const descargar = () => {
    const url = URL.createObjectURL(new Blob([exportar(lista)], { type: 'text/html' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: `marcadores-${fechaLocal()}.html` })
    a.click()
    URL.revokeObjectURL(url)
  }

  const poner = (campo) => (e) => setNuevo({ ...nuevo, [campo]: e.target.value })

  return (
    <main>
      <h1>Marcadores</h1>
      <p className="intro">Guardá enlaces, ordenalos con etiquetas y traé los que ya tenés en el navegador. Todo queda en este dispositivo.</p>

      <section aria-labelledby="t-nuevo">
        <h2 id="t-nuevo">Guardar un enlace</h2>
        <form onSubmit={guardar} className="nuevo">
          <label>Dirección<input type="text" inputMode="url" value={nuevo.url} onChange={poner('url')} placeholder="https://" aria-describedby={error ? 'error-nuevo' : undefined} aria-invalid={error ? 'true' : undefined} /></label>
          <label>Título (opcional)<input value={nuevo.titulo} maxLength={300} onChange={poner('titulo')} /></label>
          <label>Etiquetas, separadas por coma<input value={nuevo.etiquetas} onChange={poner('etiquetas')} /></label>
          <label>Carpeta (opcional)<input value={nuevo.carpeta} onChange={poner('carpeta')} /></label>
          <button type="submit">Guardar marcador</button>
        </form>
        {error && <p className="error" id="error-nuevo" role="alert">{error}</p>}
      </section>

      <section aria-labelledby="t-traer">
        <h2 id="t-traer">Importar y exportar</h2>
        <div className="barra">
          <label className="archivo">Importar el archivo HTML del navegador<input type="file" accept=".html,.htm,text/html" onChange={leerArchivo} /></label>
          <button type="button" className="plano" onClick={descargar} disabled={!lista.length}>Exportar mis marcadores</button>
        </div>
        <p className="ayuda">En Chrome: Marcadores, Administrador de marcadores, menú, Exportar. En Firefox: Marcadores, Administrar, Importar y respaldo, Exportar a HTML.</p>
        <p role="status" className="aviso" hidden={!aviso}>{aviso}</p>
        {falloGuardado && <p className="error" role="alert">No hay espacio para guardar en este navegador: exportá tus marcadores para no perderlos.</p>}
      </section>

      <section aria-labelledby="t-lista">
        <h2 id="t-lista">Tus marcadores ({lista.length})</h2>
        <div className="filtros">
          <label>Buscar<input type="search" value={filtro.consulta} onChange={(e) => setFiltro({ ...filtro, consulta: e.target.value })} /></label>
          {carpetas.length > 0 && (
            <div>
              <label htmlFor="f-carpeta">Carpeta</label>
              <select id="f-carpeta" value={filtro.carpeta ?? '*'} onChange={(e) => setFiltro({ ...filtro, carpeta: e.target.value === '*' ? null : e.target.value })}>
                <option value="*">Todas</option>
                <option value="">Sin carpeta</option>
                {carpetas.map(([c, n]) => <option key={c} value={c}>{c} ({n})</option>)}
              </select>
            </div>
          )}
        </div>
        {etiquetas.length > 0 && (
          <div className="chips" role="group" aria-label="Filtrar por etiqueta">
            {etiquetas.slice(0, 30).map(([e, n]) => (
              <button key={e} type="button" aria-pressed={filtro.etiqueta === e} onClick={() => setFiltro({ ...filtro, etiqueta: filtro.etiqueta === e ? '' : e })}>{e} <span>{n}</span></button>
            ))}
          </div>
        )}
        <p className="cuenta" role="status" data-prueba="cuenta">{visibles.length === lista.length ? `${lista.length} marcadores` : `${visibles.length} de ${lista.length} marcadores`}</p>
        {visibles.length === 0 ? (
          <p className="vacio">{lista.length ? 'Nada coincide con esa búsqueda.' : 'Todavía no guardaste nada. Agregá un enlace o importá el archivo de tu navegador.'}</p>
        ) : (
          <ul className="lista">{visibles.slice(0, MOSTRAR).map((m) => (
            <Fila key={m.url} m={m} alBorrar={(url) => setLista(lista.filter((x) => x.url !== url))}
              alEditar={(url, cambios) => setLista(lista.map((x) => (x.url === url ? { ...x, ...cambios } : x)))} />
          ))}</ul>
        )}
        {visibles.length > MOSTRAR && <p className="ayuda">Se muestran los primeros {MOSTRAR}. Afiná la búsqueda para ver el resto.</p>}
        {lista.length > 0 && (vaciando ? (
          <p className="acciones"><button type="button" className="peligro" onClick={() => { setLista([]); setVaciando(false); setAviso('') }}>Sí, borrar todos</button><button type="button" className="plano" onClick={() => setVaciando(false)}>Conservar</button></p>
        ) : <button type="button" className="plano" onClick={() => setVaciando(true)}>Borrar todos los marcadores</button>)}
      </section>
    </main>
  )
}
