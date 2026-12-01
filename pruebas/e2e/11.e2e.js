export const ruta = '11-tarjetas-de-estudio/'

export async function recorrido(p, assert) {
  const cuenta = p.locator('[data-prueba=pendientes]')
  const frente = p.locator('.frente')
  const primera = await frente.textContent()
  await p.getByRole('button', { name: 'Ver respuesta' }).click()
  await p.getByRole('button', { name: 'No la sabía' }).click()
  assert.notEqual(await frente.textContent(), primera)
  for (let i = 0; i < 3; i++) {
    await p.getByRole('button', { name: 'Ver respuesta' }).click()
    await p.getByRole('button', { name: 'Bien' }).click()
  }
  await p.getByText('Terminaste el repaso de hoy.').waitFor()
  await p.getByLabel(/Agregar tarjetas/).fill('SQL ; lenguaje de consultas')
  await p.getByRole('button', { name: 'Agregar' }).click()
  assert.match(await cuenta.textContent(), /^1 para hoy, 4/)
  await p.reload()
  assert.match(await cuenta.textContent(), /^1 para hoy, 4/)
}
