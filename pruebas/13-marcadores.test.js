import { describe, expect, test } from 'vitest'
import { agregar, contar, crear, decodificar, exportar, filtrar, importar, normalizarEtiquetas, normalizarUrl } from '../13-marcadores/logica'

const CHROME = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
    <DT><H3 ADD_DATE="1700000000" PERSONAL_TOOLBAR_FOLDER="true">Barra</H3>
    <DL><p>
        <DT><A HREF="https://developer.mozilla.org/es/docs/Web?utm_source=x#tope" ADD_DATE="1700000000">MDN &amp; Docs</A>
        <DT><H3>Trabajo</H3>
        <DL><p>
            <DT><A HREF="https://example.com/" TAGS="Rápido, trabajo">Ejemplo</A>
        </DL><p>
    </DL><p>
    <DT><A HREF="javascript:alert(1)">Peligroso</A>
    <DT><A HREF="data:text/html,<script>x</script>">Datos</A>
    <DT><A HREF="https://suelto.dev/a">Suelto</A>
</DL><p>`

describe('direcciones', () => {
  test.each([
    ['https://Example.COM/', 'https://example.com'],
    ['https://example.com/a?b=2&a=1#frag', 'https://example.com/a?a=1&b=2'],
    ['https://example.com/a?utm_source=x&fbclid=y&q=1', 'https://example.com/a?q=1'],
    ['  http://usuario:clave@example.com/p  ', 'http://example.com/p'],
  ])('normaliza %s', (entrada, esperado) => expect(normalizarUrl(entrada)).toBe(esperado))

  test.each(['javascript:alert(1)', 'data:text/html,x', 'ftp://example.com', 'file:///etc/passwd', 'no es url', '', null, 7, `https://a.com/${'x'.repeat(2000)}`])(
    'rechaza %s', (entrada) => expect(normalizarUrl(entrada)).toBeNull())

  test('dos escrituras de la misma página dan la misma clave', () => {
    expect(normalizarUrl('https://a.com/x?b=1&a=2#uno')).toBe(normalizarUrl('https://A.com/x?a=2&b=1&utm_campaign=z'))
  })
})

describe('etiquetas y texto', () => {
  test('quita acentos, repetidos y vacíos', () => {
    expect(normalizarEtiquetas('Rápido, rapido ,  , Trabajo  Remoto')).toEqual(['rapido', 'trabajo remoto'])
    expect(normalizarEtiquetas(['B', 'a'])).toEqual(['a', 'b'])
    expect(normalizarEtiquetas('x'.repeat(31))).toEqual([])
  })

  test('decodifica entidades sin ejecutar nada', () => {
    expect(decodificar('A &amp; B &lt;b&gt; &#65; &#x42; &desconocida;')).toBe('A & B <b> A B &desconocida;')
    expect(decodificar('&#0; &#9999999;')).toBe('&#0; &#9999999;')
  })
})

describe('importar', () => {
  const { marcadores, omitidos } = importar(CHROME)

  test('lee carpetas anidadas, títulos con entidades, etiquetas y fechas', () => {
    expect(marcadores).toEqual([
      { url: 'https://developer.mozilla.org/es/docs/Web', titulo: 'MDN & Docs', carpeta: 'Barra', etiquetas: [], agregado: '2023-11-14' },
      { url: 'https://example.com', titulo: 'Ejemplo', carpeta: 'Barra / Trabajo', etiquetas: ['rapido', 'trabajo'], agregado: null },
      { url: 'https://suelto.dev/a', titulo: 'Suelto', carpeta: '', etiquetas: [], agregado: null },
    ])
  })

  test('descarta enlaces que no son web y los cuenta', () => {
    expect(omitidos).toBe(2)
    expect(marcadores.some((m) => /javascript|data:/.test(m.url))).toBe(false)
  })

  test('un archivo hostil solo produce texto', () => {
    const r = importar('<DL><DT><A HREF="https://a.com/" onclick="x()"><img src=x onerror=alert(1)>Hola <b>mundo</A></DL>')
    expect(r.marcadores).toHaveLength(1)
    expect(r.marcadores[0].titulo).toBe('Hola mundo')
  })

  test.each(['', 'texto suelto', '<DL></DL></DL></DL>', '<A HREF="https://a.com/">sin cierre', '<H3>sin cierre'])('tolera entradas rotas: %j', (html) => {
    expect(() => importar(html)).not.toThrow()
  })

  test('sin título usa el dominio', () => {
    expect(importar('<DL><DT><A HREF="https://sin.titulo/x"></A></DL>').marcadores[0].titulo).toBe('sin.titulo')
  })

  test('maneja miles de enlaces sin lentitud', () => {
    const grande = `<DL>${Array.from({ length: 20000 }, (_, i) => `<DT><A HREF="https://a.com/${i}">n${i}</A>`).join('')}</DL>`
    const t = Date.now()
    expect(importar(grande).marcadores).toHaveLength(20000)
    expect(Date.now() - t).toBeLessThan(2000)
  })
})

describe('exportar', () => {
  test('exportar e importar devuelve lo mismo, incluso con caracteres especiales', () => {
    const original = [
      ...importar(CHROME).marcadores,
      crear({ url: 'https://a.com/?q="x"&r=<y>', titulo: 'Comillas "dobles" & <etiquetas>', etiquetas: 'a,b', carpeta: 'Mi "carpeta"' }, '2026-01-02'),
    ]
    const html = exportar(original)
    expect(html).not.toMatch(/<y>|<etiquetas>/)
    expect(importar(html).marcadores).toEqual(original)
  })
})

describe('agregar y buscar', () => {
  const lista = [
    crear({ url: 'https://react.dev', titulo: 'Documentación de React', etiquetas: 'js,frontend', carpeta: 'Estudio' }, '2026-01-01'),
    crear({ url: 'https://postgresql.org/docs', titulo: 'Manual', etiquetas: 'sql', carpeta: 'Estudio' }, '2026-01-02'),
    crear({ url: 'https://news.example/react-noticias', titulo: 'Noticias', etiquetas: 'js' }, '2026-01-03'),
  ]

  test('no repite direcciones aunque se escriban distinto', () => {
    const r = agregar(lista, [crear({ url: 'https://REACT.dev/#x?utm_source=a' }, '2026-02-01'), crear({ url: 'https://nueva.dev' }, '2026-02-01')])
    expect(r).toMatchObject({ agregados: 1, duplicados: 1 })
    expect(r.lista).toHaveLength(4)
    expect(r.lista[0].titulo).toBe('Documentación de React')
  })

  test('busca sin importar acentos ni mayúsculas y pide todas las palabras', () => {
    expect(filtrar(lista, { consulta: 'DOCUMENTACION' }).map((m) => m.titulo)).toEqual(['Documentación de React'])
    expect(filtrar(lista, { consulta: 'react noticias' }).map((m) => m.titulo)).toEqual(['Noticias'])
    expect(filtrar(lista, { consulta: 'react zzz' })).toEqual([])
  })

  test('el título pesa más que la dirección', () => {
    expect(filtrar(lista, { consulta: 'react' }).map((m) => m.titulo)).toEqual(['Documentación de React', 'Noticias'])
    expect(filtrar([lista[2], lista[0]], { consulta: 'react' }).map((m) => m.titulo)).toEqual(['Documentación de React', 'Noticias'])
  })

  test('filtra por etiqueta y carpeta, y cuenta', () => {
    expect(filtrar(lista, { etiqueta: 'js' })).toHaveLength(2)
    expect(filtrar(lista, { carpeta: 'Estudio' })).toHaveLength(2)
    expect(filtrar(lista, { carpeta: '' }).map((m) => m.titulo)).toEqual(['Noticias'])
    expect(contar(lista, 'etiquetas')).toEqual([['js', 2], ['frontend', 1], ['sql', 1]])
    expect(contar(lista, 'carpeta')).toEqual([['Estudio', 2]])
  })

  test('crear valida', () => {
    expect(() => crear({ url: 'javascript:alert(1)' }, 'x')).toThrow(RangeError)
    expect(() => crear({ url: 'https://a.com', titulo: 'x'.repeat(301) }, 'x')).toThrow(RangeError)
  })
})
