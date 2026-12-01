import { describe, expect, test } from 'vitest'
import { aHtml, analizar, contarPalabras, enlaceSeguro } from '../09-editor-markdown/markdown'

const html = (s) => aHtml(analizar(s))

describe('markdown', () => {
  test('títulos, párrafos y listas', () => {
    expect(html('## Hola\n\nuna\ndos\n- a\n- b\n\n1. c')).toBe('<h2>Hola</h2><p>una dos</p><ul><li>a</li><li>b</li></ul><ol><li>c</li></ol>')
  })

  test('estilos en línea, anidados', () => {
    expect(html('**fuerte y *suave*** o `**literal**`'))
      .toBe('<p><strong>fuerte y <em>suave</em></strong> o <code>**literal**</code></p>')
  })

  test('bloques de código y citas', () => {
    expect(html('```\n# no es título\n<b>\n```')).toBe('<pre><code># no es título\n&lt;b&gt;</code></pre>')
    expect(html('> - uno\n> - dos')).toBe('<blockquote><ul><li>uno</li><li>dos</li></ul></blockquote>')
    expect(html('```\nsin cierre')).toBe('<pre><code>sin cierre</code></pre>')
  })

  test('no deja pasar HTML ni enlaces peligrosos', () => {
    expect(html('<img src=x onerror=alert(1)>')).toBe('<p>&lt;img src=x onerror=alert(1)&gt;</p>')
    expect(html('[clic](javascript:alert(1))')).toBe('<p>clic</p>')
    for (const url of ['JavaScript:x', 'java\tscript:x', 'data:text/html,x', 'vbscript:x', '//sitio.com']) {
      expect(enlaceSeguro(url), url).toBeNull()
    }
    expect(html('[a](https://x.com/?q="1")')).toBe('<p><a href="https://x.com/?q=&quot;1&quot;">a</a></p>')
    expect(enlaceSeguro('otra.html')).toBe('otra.html')
  })

  test('no se cuelga con marcas sueltas', () => {
    expect(html('2 * 3 = 6 y ** nada')).toBe('<p>2 * 3 = 6 y ** nada</p>')
    expect(html('#sin espacio')).toBe('<p>#sin espacio</p>')
    expect(contarPalabras('¡Hola, mundo! 2026')).toBe(3)
  })
})
