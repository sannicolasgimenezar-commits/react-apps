export const SUCURSALES = ['Centro', 'Godoy Cruz', 'Maipú']
export const PRODUCTOS = [['Café', 2800], ['Medialuna', 900], ['Tostado', 6500], ['Jugo', 3500], ['Torta', 5200]]

// Datos ficticios generados siempre igual (generador congruencial con semilla fija).
export function generarVentas(semilla = 2026) {
  let estado = semilla
  const azar = () => (estado = (estado * 48271) % 2147483647) / 2147483647
  const ventas = []
  for (let d = 0; d < 181; d++) {
    const fecha = new Date(Date.UTC(2026, 0, 1 + d))
    const finde = [0, 6].includes(fecha.getUTCDay())
    for (const sucursal of SUCURSALES) {
      for (const [producto, precio] of PRODUCTOS) {
        const unidades = Math.round((6 + azar() * 20) * (finde ? 1.4 : 1) * (1 + d / 600))
        ventas.push({ fecha: fecha.toISOString().slice(0, 10), sucursal, producto, unidades, importe: unidades * precio })
      }
    }
  }
  return ventas
}
