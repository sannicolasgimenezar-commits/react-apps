export const ruta = '13-marcadores/'

const EXPORTACION = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<DL><p>
  <DT><H3>Cocina</H3>
  <DL><p>
    <DT><A HREF="https://recetas.example/pan" TAGS="pan,masa madre">Pan de masa madre</A>
    <DT><A HREF="https://recetas.example/tarta?utm_source=news" TAGS="dulce">Tarta de manzana</A>
  </DL><p>
  <DT><A HREF="javascript:alert(1)">No debe entrar</A>
  <DT><A HREF="https://react.dev/#inicio">Repetido de React</A>
</DL><p>`

export async function recorrido(p, assert) {
  const cuenta = async () => (await p.locator('[data-prueba=cuenta]').textContent()).trim()
  assert.equal(await cuenta(), '6 marcadores')

  // Guardar con validación y sin duplicados.
  await p.getByLabel('Dirección').fill('javascript:alert(1)')
  await p.getByRole('button', { name: 'Guardar marcador' }).click()
  assert.match(await p.getByRole('alert').textContent(), /http/)
  await p.getByLabel('Dirección').fill('https://REACT.dev/?utm_source=x')
  await p.getByRole('button', { name: 'Guardar marcador' }).click()
  assert.match(await p.getByRole('alert').textContent(), /ya está guardado/)
  await p.getByLabel('Dirección').fill('https://www.w3.org/TR/WCAG22/')
  await p.getByLabel('Título (opcional)').fill('Pautas de accesibilidad')
  await p.getByLabel('Etiquetas, separadas por coma').fill('Accesibilidad, a11y')
  await p.getByRole('button', { name: 'Guardar marcador' }).click()
  assert.equal(await cuenta(), '7 marcadores')

  // Importar un archivo: repetidos y enlaces peligrosos se cuentan aparte.
  await p.getByLabel('Importar el archivo HTML del navegador').setInputFiles({ name: 'marcadores.html', mimeType: 'text/html', buffer: Buffer.from(EXPORTACION) })
  await p.getByText(/Importados 2/).waitFor()
  assert.match(await p.getByRole('status').filter({ hasText: 'Importados' }).textContent(), /Repetidos: 1\. Omitidos por no ser enlaces web: 1/)
  assert.equal(await cuenta(), '9 marcadores')
  assert.equal(await p.getByText('No debe entrar').count(), 0)

  // Búsqueda sin acentos y filtros.
  await p.getByLabel('Buscar').fill('ACCESIBILIDAD')
  assert.equal(await cuenta(), '1 de 9 marcadores')
  await p.getByLabel('Buscar').fill('')
  await p.getByRole('button', { name: /^masa madre/ }).click()
  assert.equal(await cuenta(), '1 de 9 marcadores')
  await p.getByRole('button', { name: /^masa madre/ }).click()
  await p.getByLabel('Carpeta', { exact: true }).selectOption('Cocina')
  assert.equal(await cuenta(), '2 de 9 marcadores')
  await p.getByLabel('Carpeta', { exact: true }).selectOption('*')

  // Editar y borrar con confirmación.
  await p.getByRole('button', { name: 'Editar Pautas de accesibilidad' }).click()
  await p.getByLabel('Título', { exact: true }).fill('WCAG 2.2')
  await p.getByRole('button', { name: 'Guardar cambios' }).click()
  assert.equal(await p.getByRole('link', { name: 'WCAG 2.2' }).count(), 1)
  await p.getByRole('button', { name: 'Borrar WCAG 2.2' }).click()
  await p.getByRole('button', { name: 'Conservar' }).click()
  assert.equal(await cuenta(), '9 marcadores')
  await p.getByRole('button', { name: 'Borrar WCAG 2.2' }).click()
  await p.getByRole('button', { name: 'Borrar marcador' }).click()
  assert.equal(await cuenta(), '8 marcadores')

  // Persistencia y exportación: lo exportado vuelve a importarse igual.
  await p.reload()
  assert.equal(await cuenta(), '8 marcadores')
  const [descarga] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Exportar mis marcadores' }).click()])
  assert.match(descarga.suggestedFilename(), /^marcadores-\d{4}-\d\d-\d\d\.html$/)
  const { readFile } = await import('node:fs/promises')
  const contenido = await readFile(await descarga.path(), 'utf8')
  assert.match(contenido, /NETSCAPE-Bookmark-file-1/)
  assert.match(contenido, /https:\/\/recetas\.example\/tarta"/)
  assert.ok(!contenido.includes('utm_source'))
}
