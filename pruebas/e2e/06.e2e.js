export const ruta = '06-reserva-de-turnos/'

export async function recorrido(p, assert) {
  await p.getByLabel('Día').fill('2099-03-02')
  await p.getByRole('button', { name: '10:00', exact: true }).click()
  await p.getByLabel('Tu nombre').fill('Lucía')
  await p.getByRole('button', { name: 'Confirmar turno' }).click()
  assert.match(await p.getByRole('status').textContent(), /confirmado.*10:00/)
  assert.equal(await p.getByRole('button', { name: '10:00', exact: true }).count(), 0)
  await p.reload()
  await p.getByRole('button', { name: 'Cancelar turno de Lucía' }).click()
  await p.getByText('Todavía no hay turnos.').waitFor()
}
