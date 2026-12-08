export const ruta = '12-independencia-financiera/'

const numero = async (p, etiqueta) => Number(await p.getByLabel(etiqueta, { exact: true }).inputValue())

export async function recorrido(p, assert) {
  // Con los valores de ejemplo hay resultados y un gráfico accesible.
  const exito = async () => Number((await p.locator('[data-prueba=exito]').textContent()).replace('%', ''))
  const inicial = await exito()
  assert.ok(inicial > 0 && inicial <= 100, `éxito inicial ${inicial}`)
  // Intl separa la moneda con un espacio no separable.
  assert.equal((await p.locator('[data-prueba=meta]').textContent()).replace(/\s/g, ' '), 'US$ 360.000')
  assert.match(await p.getByRole('img').getAttribute('aria-label'), /Mediana al retiro/)

  // Gastar más empeora la probabilidad y gastar menos la mejora (misma semilla).
  await p.getByLabel('Gasto mensual durante el retiro', { exact: true }).fill('4000')
  const caro = await exito()
  assert.ok(caro < inicial, `${caro} < ${inicial}`)
  await p.getByLabel('Gasto mensual durante el retiro', { exact: true }).fill('600')
  assert.ok((await exito()) > inicial)

  // Datos inválidos ocultan el resultado y marcan el campo; al corregir vuelve.
  await p.getByLabel('Edad a la que querés dejar de trabajar', { exact: true }).fill('20')
  await p.getByLabel('Edad actual', { exact: true }).fill('30')
  assert.equal(await p.getByRole('alert').count(), 1)
  assert.equal(await p.locator('[data-prueba=exito]').count(), 0)
  assert.equal(await p.getByLabel('Edad a la que querés dejar de trabajar', { exact: true }).getAttribute('aria-invalid'), 'true')
  await p.getByLabel('Edad a la que querés dejar de trabajar', { exact: true }).fill('55')
  assert.equal(await p.getByRole('alert').count(), 0)

  // Sortear otros futuros cambia el resultado pero no los datos; la tabla muestra la edad final.
  await p.getByRole('button', { name: /Sortear otros futuros/ }).click()
  await p.getByText('Ver los datos en una tabla').click()
  assert.equal(await p.getByRole('row', { name: /^90 / }).count(), 1)

  // Los datos sobreviven a recargar y se pueden restablecer.
  await p.getByLabel('Ahorros e inversiones hoy', { exact: true }).fill('123456')
  await p.reload()
  assert.equal(await numero(p, 'Ahorros e inversiones hoy'), 123456)
  await p.getByRole('button', { name: 'Volver a los valores de ejemplo' }).click()
  assert.equal(await numero(p, 'Ahorros e inversiones hoy'), 10000)
}
