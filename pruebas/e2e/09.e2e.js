export const ruta = '09-editor-markdown/'

export async function recorrido(p, assert) {
  const vista = p.getByRole('article', { name: 'Vista previa' })
  await p.getByLabel('Texto en Markdown').fill('# Título\n\n<img src=x onerror="window.roto=1"> [mal](javascript:alert(1))')
  await vista.getByRole('heading', { name: 'Título' }).waitFor()
  assert.equal(await vista.locator('img, a').count(), 0)
  assert.equal(await p.evaluate(() => window.roto), undefined)
  const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Descargar HTML' }).click()])
  assert.equal(d.suggestedFilename(), 'documento.html')
  await p.reload()
  await vista.getByRole('heading', { name: 'Título' }).waitFor()
}
