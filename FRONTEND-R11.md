# FRONTEND-R11 · Corrección del tooltip del Atlas

## Causa

En `AtlasMap`, el estado de hover se activaba al entrar a una provincia o central, pero no se limpiaba al salir. El tooltip tenía una posición fija `top/left: 16px`, por lo que cubría siempre el mismo punto del mapa. La portada usa mapas independientes con selección deliberada y no reutiliza `AtlasMap`; no requería cambios.

## Archivos de R11

- `src/components/AtlasMap.tsx`: hover temporal, cierre al salir/Escape, posición contextual y límites del mapa/viewport.
- `src/styles.css`: evita que el estilo móvil vuelva estático el tooltip; limita tamaño y evita que intercepte el puntero.
- `e2e/map-tooltip-r11.spec.ts`: regresiones de escritorio, táctil y build de producción local.
- `FRONTEND-R11.md`: este informe.

No se modificaron cifras, unidades, geometrías, datos, fuentes, colores ni estados de aprobación.

## Comportamiento corregido

Al entrar con mouse o lápiz sobre una provincia o central, el tooltip muestra su información y sigue el cursor con separación. Cambiar de elemento actualiza su contenido; salir del elemento o del mapa lo cierra. Su posición se calcula con los límites reales del mapa y del viewport; se invierte al acercarse a un borde y se limita al área visible. El tooltip no recibe eventos del puntero.

En táctil no aparece un cuadro transitorio: el toque conserva la selección deliberada. Escape cierra un tooltip activo. El SVG sigue fuera del árbol de accesibilidad; los checkboxes de provincias conservan la lectura y selección por teclado, y la tabla accesible contiene las centrales.

## Verificación

- Node 24.9.0 del paquete local del proyecto.
- `npm run check`: aprobado.
- `npm test -- --run tests/atlas-open.test.tsx`: 37 pruebas aprobadas.
- `npm run build`: aprobado; se generó `dist/`. Vite emitió dos avisos existentes sobre directivas `use client` en React Router; el build terminó correctamente.
- E2E de mapas Atlas y R11: 8 aprobadas, incluyendo hover de San Luis, cambio a otra provincia, salida a área vacía, cierre al salir del mapa, contención en bordes, Escape, foco/selección por teclado, selección táctil y preview de producción.
- El E2E comprobó ausencia de desbordamiento horizontal en 320, 390 y 1440 px.
- Inspeccioné el Atlas público actual para contrastar la interfaz. El sitio público no se actualizó desde esta tarea; el tooltip corregido se verificó en la build local servida por Playwright.

## Publicación posterior

`frontend/dist/` está actualizado y listo. Para reemplazar el despliegue manual existente, iniciar sesión en el proyecto correspondiente de Netlify, abrir **Deploys** y arrastrar la carpeta `frontend/dist/` a la zona de despliegue manual de esa página. Netlify documenta ese flujo para actualizar sitios existentes no conectados a Git en [Create deploys · Drag and drop](https://docs.netlify.com/deploy/create-deploys/).

No se conectó GitHub a Netlify ni se realizó ningún despliegue. El SHA final del commit R11 se comunica en la entrega.
