export const ruta = '07-tienda-online/'

export async function recorrido(p, assert) {
  await p.getByLabel('Buscar').fill('miel')
  await p.waitForURL(/q=miel/)
  const agregar = p.getByRole('button', { name: 'Agregar Miel de jarilla' })
  for (let i = 0; i < 3; i++) await agregar.click()
  assert.equal(await agregar.isDisabled(), true)
  assert.match(await p.locator('[data-prueba=total]').textContent(), /23\.700/)
  await p.reload()
  assert.equal(await p.getByLabel('Buscar').inputValue(), 'miel')
  await p.getByLabel('Cantidad de Miel de jarilla').fill('1')
  assert.match(await p.locator('[data-prueba=total]').textContent(), /10\.900/)
}
