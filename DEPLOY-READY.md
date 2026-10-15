# Preparación de despliegue — El pulso de la transición

Estado al 14 de octubre de 2026. Esta guía prepara una publicación manual, sin conectar GitHub ni cambiar su visibilidad. **No se creó un sitio ni se publicó ningún archivo.**

## Proveedor y formato

Recomendado: **Netlify, deploy manual de archivos estáticos**, desde `frontend/dist/`. La aplicación usa Vite con `base: './'` y `HashRouter` (`#/`, `#/atlas`, `#/matriz`, `#/potencia`, `#/clima`), por lo que las rutas viven en el fragmento de URL y no requieren rewrite o fallback de SPA. Los JSON, GeoJSON, atribuciones y licencias de `public/` se copian a `dist/`.

No hay referencias a `import.meta.env` distintas de `DEV`, `MODE` y `BASE_URL`, que Vite resuelve al compilar; no se requieren variables de entorno de producción. El puente `__local-review` solo se registra en modo local `review` y no forma parte del build de producción.

## Compilar y publicar cuando exista autorización

Requiere Node 24 y npm. Ejecutar desde `frontend/`:

```sh
npm ci
npm run build
```

Vite genera `frontend/dist/`. Para publicar, iniciar sesión con una cuenta autorizada de Netlify y ejecutar desde `frontend/`:

```sh
npx netlify-cli deploy --prod --dir=dist
```

En la primera ejecución, elegir crear un sitio manual cuando la CLI lo solicite y usar como nombre público propuesto **`pulso-transicion-ar`** (Netlify puede requerir otro si ya está ocupado). No seleccionar conexión con Git ni importar el repositorio. La CLI necesita una cuenta autenticada. Este comando va directo a producción; ejecutarlo solo después de levantar el bloqueo editorial indicado abajo.

Como alternativa de interfaz, iniciar sesión en Netlify, elegir **Add new project → Deploy manually** y arrastrar el contenido de `frontend/dist/` al área de deploy. Para actualizarlo, compilar de nuevo y cargar la nueva carpeta `dist/` desde el panel Deploys del mismo sitio. No subir la carpeta `frontend/` completa.

## Estado editorial y permiso de publicación

`public/data/manifest.json` separa integración y permiso editorial por módulo:

| Módulo | Estado de integración | Aprobación de publicación |
|---|---|---|
| Atlas | `atlas-open-r1` | Aprobado (`true`) |
| Matriz | `ember-r1` | Aprobado (`true`) |
| Potencia | `ember-r1` | Aprobado (`true`) |
| Clima | `ember-r1` | Aprobado (`true`) |

El participante confirmó el 14/10/2026 su aprobación de la portada, los cuatro módulos y la declaración de IA. La revisión R10.1 comprobó las licencias CC BY 4.0 en los registros CKAN exactos de A3/A4 y D1, y que los snapshots locales coinciden con las descargas actuales. No hay una restricción específica ni una infracción acreditada. Se mantiene el riesgo residual ordinario de que el catálogo no prueba derechos ajenos que el publicador eventualmente no posea; no hay evidencia concreta de que eso ocurra y no se exigió una garantía de toda la cadena histórica para esta aprobación. La regla del concurso sobre visualizaciones con asistencia de IA sigue separada y pendiente de aclaración para la admisibilidad de una presentación.

## Comprobación de exposición y límites

El `dist/` existente contiene 21 archivos (HTML, JS/CSS, fuentes, licencias y recursos de datos declarados). Un escaneo local de solo lectura no encontró rutas `/home/` o `/Users/`, URLs `file://`, loopback, el puente de revisión ni correos; el único match de GitHub en el bundle es una referencia de dependencia a `ungap/url-search-params`, no una URL personal. Esto no garantiza que futuras versiones estén libres de identificadores: repetir el control tras compilar.

También está disponible el inspector acotado del build:

```sh
node tools/check-public-build.mjs
```

Comprueba hashes y lista permitida de archivos, rutas internas conocidas y patrones de secretos. Es un control adicional, no una garantía universal; genera `reports/inspeccion-dist-r4.json`, que es un informe interno y no debe cargarse al sitio. No se incluyó configuración de proveedor: para una app estática con HashRouter no hace falta `netlify.toml`, reglas de redirección ni configuración de funciones.

## Verificaciones inmediatamente después de publicar

1. Abrir la URL pública en una ventana privada, sin sesión de Netlify; confirmar carga de la portada, título neutral y acceso a los cuatro módulos.
2. Abrir directamente y recargar `/#/atlas`, `/#/matriz`, `/#/potencia` y `/#/clima`; confirmar que las rutas con hash cargan sin 404.
3. Revisar que mapas, tablas y gráficos carguen sus recursos JSON/GeoJSON, licencias y atribuciones; revisar consola y pestaña Network por errores, rutas rotas o solicitudes a servicios inesperados.
4. Abrir el pie «Uso de inteligencia artificial» y las notas metodológicas; confirmar que advertencias científicas, de IA y reservas de atribución siguen visibles.
5. Confirmar que el manifiesto desplegado conserva los cuatro estados esperados, sin interpretar integración aprobada como autorización de publicación.
6. Revisar la URL, el nombre público del sitio y la configuración de visibilidad en Netlify; confirmar que no aparece nombre del participante ni información de cuenta en la página.

Referencia del procedimiento manual: [crear deploys en Netlify](https://docs.netlify.com/deploy/create-deploys/) y [guía de Netlify CLI](https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/).
