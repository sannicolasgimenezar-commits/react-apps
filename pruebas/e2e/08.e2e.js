export const ruta = '08-habitos/'

export async function recorrido(p, assert) {
  await p.getByLabel('Nuevo hábito').fill('Practicar inglés')
  await p.getByRole('button', { name: 'Agregar hábito' }).click()
  await p.getByRole('button', { name: 'Marcar hoy' }).click()
  const dias = p.locator('.calendario button')
  await dias.nth(33).click()
  await dias.nth(32).click()
  assert.equal(await p.locator('[data-prueba=racha]').textContent(), '3')
  await p.reload()
  assert.equal(await p.locator('[data-prueba=racha]').textContent(), '3')
  await p.getByRole('button', { name: 'Borrar hábito' }).click()
  await p.getByRole('button', { name: 'Conservar' }).click()
  assert.equal(await p.getByRole('article').count(), 1)
}
