export const ruta = '10-panel-de-ventas/'

export async function recorrido(p, assert) {
  const total = p.locator('[data-prueba=total]')
  const todo = await total.textContent()
  await p.getByLabel('Sucursal').selectOption('Maipú')
  assert.notEqual(await total.textContent(), todo)
  await p.getByRole('button', { name: 'Producto' }).click()
  assert.equal(await p.locator('tbody tr th').first().textContent(), 'Café')
  await p.getByLabel('Desde').fill('2026-06-30')
  await p.getByLabel('Hasta').fill('2026-06-01')
  await p.getByRole('alert').waitFor()
}
