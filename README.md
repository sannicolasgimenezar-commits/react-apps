# Aplicaciones en React

Ocho aplicaciones independientes con React y Vite, en un mismo repositorio.

**[Ver las demos](https://sannicolasgimenezar-commits.github.io/react-apps/)**

| Aplicación | Qué resuelve | Puntos técnicos |
| --- | --- | --- |
| [Turnos de barbería](06-reserva-de-turnos) | Reservar sin superposiciones | Cálculo de intervalos, horarios por día, validación al confirmar |
| [Tienda regional](07-tienda-online) | Catálogo y carrito | Filtros en la dirección, búsqueda sin acentos, reducer con control de stock |
| [Un día más](08-habitos) | Seguimiento de hábitos | Rachas, fechas en UTC, confirmación antes de borrar |
| [Editor Markdown](09-editor-markdown) | Escribir con vista previa | Analizador propio que genera un árbol, sin `innerHTML`; filtro de enlaces |
| [Panel de ventas](10-panel-de-ventas) | Leer ventas de un vistazo | Gráficos SVG, comparación con el período anterior, tabla ordenable |
| [Repaso](11-tarjetas-de-estudio) | Estudiar y recordar | Repetición espaciada basada en SM-2 |
| [Independencia financiera](12-independencia-financiera) | Probar si el ahorro alcanza para retirarse | Monte Carlo con semilla reproducible, bandas por percentiles, gráfico SVG con alternativa en tabla |
| [Marcadores](13-marcadores) | Ordenar enlaces e importar los del navegador | Analizador propio del HTML de Chrome y Firefox (sin `innerHTML`), enlaces solo http(s), sin duplicados por URL canónica, exportación que vuelve a importarse igual |

## Cómo se organiza cada una

`logica.js` contiene las reglas en funciones puras, que es lo que prueban los tests. `App.jsx` se ocupa de la pantalla.

## Correrlo

Requiere Node 22 o superior.

```bash
npm ci
npm run dev                     # servidor de desarrollo
npm test                        # pruebas unitarias (Vitest)
npm run build
npx playwright install chromium # solo la primera vez
npm run e2e                     # recorre cada app compilada en un navegador real
```

GitHub Actions ejecuta todo en cada cambio y publica solo si pasa.

## Límites

No hay servidor: los datos quedan en el navegador. Negocios y datos de ejemplo son ficticios.

© 2026 Santiago Giménez.
