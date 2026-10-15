# R10 — Cierre editorial y preparación de publicación

**Fecha:** 14 de octubre de 2026

**Commit base revisado:** `d878aafa24e4e86629454df9ddb5b118c5ef1743` (`main`, frontend)

**Actualización R10.1:** 14 de octubre de 2026. La reevaluación de licencias y coincidencia de recursos que sigue reemplaza la conclusión precautoria inicial sobre el bloqueo de Atlas.

## Aprobación humana

El participante comunicó directamente en esta conversación que inspeccionó R9 y aprueba portada, Matriz, Atlas, Potencia, Clima y la declaración de IA, sin cambios adicionales. Esta constancia registra esa aprobación editorial de las piezas visibles. No afirma que agentes hayan realizado personalmente actividades atribuidas en el texto aprobado.

La aprobación no es una comprobación técnica ni una opinión jurídica de terceros. Tampoco acredita aval de Contar con Datos, UdeSA o la Secretaría de Innovación, Ciencia y Tecnología. La consulta sobre la regla del concurso para visualizaciones creadas con asistencia de IA permanece sin respuesta documentada en `research/cierre-concurso/R8A.md`; concierne a la admisibilidad de una presentación al concurso.

## Procedencia y permisos de Atlas

El paquete publicado indica que deriva de A3 (generación histórica y potencia instalada de CAMMESA republicadas por la Secretaría de Energía), D1 (centrales de generación de la Secretaría) y Georef (validación territorial). El inventario R8A indica hashes, fechas, transformaciones, límites y que los datos públicos no derivan de los conjuntos CAMMESA restringidos. La atribución publicada identifica las modificaciones y niega aval institucional.

El endpoint CKAN vigente del editor para A3/A4 informa `license_id: CC-BY-4.0`; el endpoint de D1 también informa `CC-BY-4.0`: [ficha CKAN A3/A4](https://datos.energia.gob.ar/api/3/action/package_show?id=2b4dfee6-6fca-4e4d-9611-a12d65cd4aa8), [ficha CKAN D1](https://datos.energia.gob.ar/api/3/action/package_show?id=c62df6c6-73af-4039-b956-db081ff6eebe). Los registros de recursos no incluyen un `license_url`. La licencia CC BY permite compartir y adaptar con atribución, enlace a la licencia, indicación de cambios y sin sugerir aval. Georef publica expresamente CC BY 4.0, exige atribución e indicación de cambios. Las atribuciones del paquete cubren estos requisitos.

**Reevaluación R10.1:** se consultaron las fichas CKAN vigentes exactas, [A3/A4](https://datos.energia.gob.ar/api/3/action/package_show?id=2b4dfee6-6fca-4e4d-9611-a12d65cd4aa8) y [D1](https://datos.energia.gob.ar/api/3/action/package_show?id=c62df6c6-73af-4039-b956-db081ff6eebe). Ambas declaran `CC-BY-4.0` a nivel de conjunto. La ficha A3/A4 identifica a CAMMESA como organización; D1 identifica a la Subsecretaría de Eficiencia e Información Energética. Los recursos exactos fueron descargados de sus URLs oficiales y sus SHA-256 coincidieron con los tres snapshots locales (A3 12,150,073 bytes; A4 2,560,641 bytes; D1 97,545 bytes). Los recursos no contienen una licencia por archivo ni `license_url`, y no muestran una exclusión de materiales/derechos de terceros. En D1, metadatos del producto señalan que las filas ENRE/CRPEE no aportan centrales al universo final; las filas DIE indicadas son de la Secretaría.

La atribución pública identifica la Secretaría como fuente/editora de A3/A4 y D1, enlaza CC BY 4.0, explica las transformaciones (deduplicación, agregación, validación y exclusiones) y descarta aval institucional. Georef está atribuido separadamente con su licencia y transformaciones. La licencia CC BY permite redistribuir y adaptar bajo sus condiciones; el catálogo no puede garantizar derechos que su publicador no posea. Permanece esa posibilidad teórica, pero no apareció evidencia concreta de falta de derechos, aviso de terceros o restricción incompatible. La ausencia de un documento que reconstruya cada autorización histórica no es por sí misma una prohibición adicional de CC BY. No se obtuvo dictamen jurídico externo ni se contactó a terceros.

**Determinación:** no hay impedimento concreto acreditado para redistribuir el paquete Atlas bajo la licencia declarada y con las atribuciones presentes. La aprobación humana ya está registrada. El contrato `atlas-open-r1` permite un booleano `publicationApproved`; actualizarlo a `true` expresa esa decisión de publicación y no una garantía jurídica absoluta ni un aval de terceros. Se marca aprobado conforme a la evidencia disponible, manteniendo explícito el riesgo residual anterior.

## Aprobaciones por módulo

Ember publica explícitamente Yearly Electricity Data bajo CC BY 4.0. Los metadatos conservan dataset, snapshot, hash, URL original y atribución de las transformaciones. La declaración de licencia de Ember es evidencia directa de permiso para compartir y adaptar con crédito. La reserva registrada sobre permisos contractuales de proveedores no identifica una prohibición o condición incompatible con la licencia pública de Ember.

| Módulo | `publicationApproved` | Motivo |
|---|---:|---|
| Atlas | `true` | Aprobación humana y recursos exactos con CC BY 4.0 y atribución conforme; no hay impedimento concreto acreditado. |
| Matriz | `true` | Aprobación humana R10 y CC BY 4.0 de Ember con atribución incluida. |
| Potencia | `true` | Aprobación humana R10 y CC BY 4.0 de Ember con atribución incluida. |
| Clima | `true` | Aprobación humana R10 y CC BY 4.0 de Ember con atribución incluida. |

El contrato ahora conserva el estado de integración `ember-r1` o `atlas-open-r1` y permite registrar por separado el booleano de publicación; no convierte aprobación de integración en aprobación editorial. Se actualizó la prueba del manifiesto.

## Build, privacidad y publicación

Se usó Node 24 del proyecto para compilar `dist/`: `npm run build` pasó, con dos avisos de Vite sobre la directiva `use client` de React Router que fueron ignorados por el empaquetador. El inspector público pasó (21 archivos, 14 assets de datos, hashes coincidentes y ningún conjunto restringido detectado). También pasó la prueba unitaria afectada del manifiesto/Atlas (37 pruebas). Se revisaron rutas, enlaces de fuente/licencia y patrones de identificación en los recursos compilados. No se encontraron el nombre del participante, correo, URL personal de GitHub, rutas locales ni documentos internos en el paquete público. Los documentos de cierre no se copian a `dist/`.

El remoto verificado es `BucciCarlos/el-pulso-de-la-transicion`, rama `main`, visibilidad `PRIVATE`; HEAD local coincidía con `origin/main` antes de preparar este cierre. No había cambios pendientes separados de R7 en el árbol de trabajo inspeccionado; el diff funcional pendiente corresponde a R9 y las modificaciones R10 están acotadas a aprobación, contrato y documentación. No se cambiará la visibilidad. El despliegue Netlify será manual y no se conectará GitHub. Identificador neutral sugerido: `pulso-transicion-ar`.

Para publicación manual, desde `frontend/` con Node 24:

```sh
npm run build
PATH="$PWD/node_modules/node/bin:$PATH" node tools/check-public-build.mjs
npx netlify-cli deploy --prod --dir=dist
```

La última línea crea o selecciona el sitio manual durante el flujo de CLI y despliega directamente a producción. La ejecución sigue sujeta a la decisión final de publicación. Después, abrir la URL en ventana privada y verificar portada, cuatro rutas con hash, recursos JSON/GeoJSON, atribuciones/licencias, consola y Network.

**Estado al cierre R10.1:** los cuatro módulos tienen `publicationApproved: true`; el sitio está preparado técnicamente para publicación manual. La incertidumbre residual de derechos no constituye un impedimento acreditado según la evidencia revisada. No hubo deploy ni publicación pública. La admisibilidad en el concurso por la regla de visualizaciones con asistencia de IA sigue sin resolución documentada y es independiente de esta licencia.

La comprobación focal posterior al cambio pasó: prueba de Atlas/manifiesto (37 tests), TypeScript y build, e inspector público (21 archivos, 14 assets de datos, hashes coincidentes, sin recursos restringidos detectados). No se repitieron suites exhaustivas.
