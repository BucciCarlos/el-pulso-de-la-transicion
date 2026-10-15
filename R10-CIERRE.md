# R10 — Cierre editorial y preparación de publicación

**Fecha:** 14 de octubre de 2026

**Commit base revisado:** `d878aafa24e4e86629454df9ddb5b118c5ef1743` (`main`, frontend)

## Aprobación humana

El participante comunicó directamente en esta conversación que inspeccionó R9 y aprueba portada, Matriz, Atlas, Potencia, Clima y la declaración de IA, sin cambios adicionales. Esta constancia registra esa aprobación editorial de las piezas visibles. No afirma que agentes hayan realizado personalmente actividades atribuidas en el texto aprobado.

La aprobación no es una comprobación técnica ni una opinión jurídica de terceros. Tampoco acredita aval de Contar con Datos, UdeSA o la Secretaría de Innovación, Ciencia y Tecnología. La consulta sobre la regla del concurso para visualizaciones creadas con asistencia de IA permanece sin respuesta documentada en `research/cierre-concurso/R8A.md`; concierne a la admisibilidad de una presentación al concurso.

## Procedencia y permisos de Atlas

El paquete publicado indica que deriva de A3 (generación histórica y potencia instalada de CAMMESA republicadas por la Secretaría de Energía), D1 (centrales de generación de la Secretaría) y Georef (validación territorial). El inventario R8A indica hashes, fechas, transformaciones, límites y que los datos públicos no derivan de los conjuntos CAMMESA restringidos. La atribución publicada identifica las modificaciones y niega aval institucional.

El endpoint CKAN vigente del editor para A3/A4 informa `license_id: CC-BY-4.0`; el endpoint de D1 también informa `CC-BY-4.0`: [ficha CKAN A3/A4](https://datos.energia.gob.ar/api/3/action/package_show?id=2b4dfee6-6fca-4e4d-9611-a12d65cd4aa8), [ficha CKAN D1](https://datos.energia.gob.ar/api/3/action/package_show?id=c62df6c6-73af-4039-b956-db081ff6eebe). Los registros de recursos no incluyen un `license_url`. La licencia CC BY permite compartir y adaptar con atribución, enlace a la licencia, indicación de cambios y sin sugerir aval. Georef publica expresamente CC BY 4.0, exige atribución e indicación de cambios. Las atribuciones del paquete cubren estos requisitos.

**Incertidumbre pendiente:** no se encontró en la evidencia revisada un contrato o autorización de CAMMESA a la Secretaría que documente la republicación de A3/A4. La licencia del catálogo demuestra la declaración de la Secretaría como editor, pero no demuestra por sí sola ese eslabón contractual. No hay infracción acreditada; para cerrar la cadena antes de publicar Atlas se requiere confirmación documental de la Secretaría/CAMMESA o una determinación jurídica competente. La consulta en `docs/legal/consultas-institucionales.md` es un borrador no enviado. No se contactó a terceros.

El Atlas no queda aprobado para publicación hasta resolver esa incertidumbre. La página completa incluye el paquete Atlas; por ello no se debe desplegar mientras siga incluido y bloqueado.

## Aprobaciones por módulo

Ember publica explícitamente Yearly Electricity Data bajo CC BY 4.0. Los metadatos conservan dataset, snapshot, hash, URL original y atribución de las transformaciones. La declaración de licencia de Ember es evidencia directa de permiso para compartir y adaptar con crédito. La reserva registrada sobre permisos contractuales de proveedores no identifica una prohibición o condición incompatible con la licencia pública de Ember.

| Módulo | `publicationApproved` | Motivo |
|---|---:|---|
| Atlas | `false` | Cadena de republicación CAMMESA → Secretaría sin evidencia documental suficiente. |
| Matriz | `true` | Aprobación humana R10 y CC BY 4.0 de Ember con atribución incluida. |
| Potencia | `true` | Aprobación humana R10 y CC BY 4.0 de Ember con atribución incluida. |
| Clima | `true` | Aprobación humana R10 y CC BY 4.0 de Ember con atribución incluida. |

El contrato ahora conserva el estado de integración `ember-r1` o `atlas-open-r1` y permite registrar por separado el booleano de publicación; no convierte aprobación de integración en aprobación editorial. Se actualizó la prueba del manifiesto.

## Build, privacidad y publicación

Se usó Node 24 del proyecto para compilar `dist/`: `npm run build` pasó, con dos avisos de Vite sobre la directiva `use client` de React Router que fueron ignorados por el empaquetador. El inspector público pasó (21 archivos, 14 assets de datos, hashes coincidentes y ningún conjunto restringido detectado). También pasó la prueba unitaria afectada del manifiesto/Atlas (37 pruebas). Se revisaron rutas, enlaces de fuente/licencia y patrones de identificación en los recursos compilados. No se encontraron el nombre del participante, correo, URL personal de GitHub, rutas locales ni documentos internos en el paquete público. Los documentos de cierre no se copian a `dist/`.

El remoto verificado es `BucciCarlos/el-pulso-de-la-transicion`, rama `main`, visibilidad `PRIVATE`; HEAD local coincidía con `origin/main` antes de preparar este cierre. No había cambios pendientes separados de R7 en el árbol de trabajo inspeccionado; el diff funcional pendiente corresponde a R9 y las modificaciones R10 están acotadas a aprobación, contrato y documentación. No se cambiará la visibilidad. El despliegue Netlify será manual y no se conectará GitHub. Identificador neutral sugerido: `pulso-transicion-ar`.

Una vez resuelto el bloqueo Atlas, desde `frontend/` con Node 24:

```sh
npm run build
PATH="$PWD/node_modules/node/bin:$PATH" node tools/check-public-build.mjs
npx netlify-cli deploy --prod --dir=dist
```

La última línea crea o selecciona el sitio manual durante el flujo de CLI y despliega directamente a producción. No ejecutarla antes de resolver el bloqueo y recibir la decisión final de publicación. Después, abrir la URL en ventana privada y verificar portada, cuatro rutas con hash, recursos JSON/GeoJSON, atribuciones/licencias, consola y Network.

**Estado al cierre:** preparado localmente para publicación manual, pero bloqueado para desplegar el sitio completo por la incertidumbre documentada de derechos de Atlas. No hubo deploy ni publicación pública.
