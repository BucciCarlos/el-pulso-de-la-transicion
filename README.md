# El pulso de la transición

Visualización interactiva de la transición energética argentina: cómo cambió la generación eléctrica del país, su reparto territorial, la potencia instalada y la huella climática estimada de la generación.

**Ver aplicación:** https://pulso-transicion-ar.netlify.app/

**Video demostrativo:** https://youtu.be/9Tg5moWol9g

Proyecto desarrollado para el concurso **Contar con Datos 2026**.

## Qué permite explorar

La portada cuenta la historia en tres capítulos y lleva a cuatro módulos de exploración detallada:

| Ruta | Módulo | Cobertura | Fuente |
|---|---|---|---|
| `#/atlas` | Atlas territorial — «El despegue renovable» | Argentina por provincia, **2013–2019** (años completos). Comparación inicial entre 2015 y 2019. | Secretaría de Energía (generación histórica y centrales); límites Georef (IGN) |
| `#/matriz` | Matriz eléctrica nacional | Argentina, **2015–2025**, composición de la generación por tecnología | Ember — Yearly Electricity Data |
| `#/potencia` | Potencia instalada y generación | Argentina, **2015–2025** | Ember |
| `#/clima` | Huella climática | Argentina, **2015–2025** | Ember |

## Funciones principales

- **Recorrido narrativo** en la portada, con acceso directo a cada módulo.
- **Mapa provincial** del Atlas, con marcadores de centrales y comparación de hasta dos provincias.
- **Selección de año**: deslizador en la portada y selector «Consultar año» en los gráficos de cada módulo.
- **Atribuciones visibles** dentro de la aplicación, con enlaces a las licencias de cada conjunto de datos.

## Fuentes, atribuciones y licencias de los datos

Los datos de terceros **conservan sus condiciones originales**; el código propio no está cubierto por ellas.

- **Ember**, *Yearly Electricity Data* (CC BY 4.0). Extracción de Argentina 2015–2025 y conversiones de unidades (TWh→GWh, GW→MW) propias. Las emisiones de ciclo de vida son estimaciones de Ember (metodología v1.6), no emisiones operativas medidas. <https://ember-energy.org/creative-commons/>
- **Secretaría de Energía de la Nación**, conjuntos «Datos de CAMMESA» (generación histórica) y «Generación Eléctrica – Centrales de generación», <https://datos.energia.gob.ar> (CC BY 4.0). Elaboración propia: deduplicación, agregación por provincia y tecnología, validación de ubicación y cálculo de aportes. **Esta elaboración no cuenta con el aval de la Secretaría de Energía, de CAMMESA ni de Georef.**
- **Servicio Georef / IGN**, límites provinciales (CC BY 4.0), simplificados para la web. <https://www.argentina.gob.ar/georef>
- **Tipografías** Source Serif 4 y Source Sans 3 (SIL Open Font License 1.1), servidas localmente. Los textos de licencia están en `public/licenses/`.

Las atribuciones completas, los hashes y los metadatos de cada conjunto están en `public/data/**/` (`ATRIBUCION.md`, `*metadatos*.json`, `integrity.json`) y se muestran en la propia aplicación.

## Limitaciones metodológicas

- Ember (generación bruta nacional, 2015–2025) y la Secretaría de Energía (generación neta del MEM, 2013–2019) usan denominadores y clasificaciones distintos: **no se mezclan ni se comparan**. La clasificación «renovable» de Ember incluye toda la hidráulica y no equivale al universo de la Ley 27.191; la nuclear no es renovable.
- El Atlas representa generación **por ubicación de las instalaciones, no consumo provincial**. Cubre solo 2013–2019 y no describe la situación actual. Un faltante no equivale a cero. La cobertura provincial es incompleta y el biogás no ofrece ranking.
- Los marcadores de centrales son un inventario sin fecha de referencia, independiente del año visible.
- Los datos de 2025 de Ember están publicados con revisión no identificada y no se presentan como definitivos.
- La intensidad y las emisiones de ciclo de vida son estimaciones; la aplicación no afirma una relación causal entre la composición de la generación y las emisiones.
- La fecha exacta del stock de potencia instalada no está verificada y no se calcula factor de carga.
- Persiste una reserva sobre la cadena de derechos entre CAMMESA y la Secretaría de Energía para los datos del Atlas, documentada en `public/data/atlas-abierto/ATRIBUCION.md`.

## Tecnología

React 19, TypeScript 5.9, Vite 7, React Router (`HashRouter`), d3 (`d3-scale`, `d3-shape`, `d3-geo`, `d3-dsv`). Pruebas con Vitest, Testing Library, Playwright y axe-core. Tipografías de `@fontsource-variable`.

## Instalación y ejecución

Requiere Node.js y npm. `package.json` no declara una versión mínima de Node; el proyecto usa tipos de `@types/node` 24.

```sh
npm ci
npm run dev
```

Abrir `http://127.0.0.1:5173/#/`. Rutas directas: `#/atlas`, `#/matriz`, `#/potencia`, `#/clima`.

## Compilación y pruebas

```sh
npm run build      # TypeScript + build estático en dist/
npm run preview    # sirve dist/ en http://127.0.0.1:4173
npm run check      # TypeScript
npm test           # pruebas unitarias
npm run test:e2e   # recorridos de navegador (requiere Chrome)
```

El build es estático y usa rutas relativas (`base: './'`) y `HashRouter`, de modo que puede alojarse en un subdirectorio de cualquier servidor de archivos estáticos. Las pruebas de navegador usan `/usr/bin/google-chrome`; la variable `CHROME_PATH` permite indicar otro ejecutable.

**Estado de las pruebas:** en la última ejecución de `npm test`, 136 de 137 pruebas unitarias pasaron y **1 falló**: `tests/ember.test.tsx`, «permite integración y conserva publicación pendiente en el manifiesto» (un `AssertionError` sobre el estado `ember-r1` del manifiesto). Esa falla es preexistente, está documentada y queda pendiente de corrección. Las pruebas de navegador (`npm run test:e2e`) no se ejecutaron en esta revisión.

## Estructura

```
src/             aplicación (portada en src/cover/, módulos en src/pages/)
public/data/     datos abiertos con metadatos, atribución y hashes de integridad
public/licenses/ licencias de las tipografías
tests/ e2e/      pruebas unitarias y de navegador
tools/           inspector del build público
```

## Uso de inteligencia artificial

Este proyecto se desarrolló con asistencia de IA, que no se considera autora del trabajo:

- Codex (OpenAI): asistencia en programación, correcciones y auditoría técnica de etapas anteriores. No existe un registro verificable de modelo y versión para todas esas etapas.
- Claude Code (Anthropic; modelo Claude Sonnet 5.5, `claude-sonnet-5-5` según el entorno de la sesión): portada narrativa (R5) y armonización visual de los módulos internos (R6), incluidas sus pruebas y documentación.

La IA asistió la exploración de fuentes, la preparación y validación de datos, la programación, las pruebas y la revisión técnica. Las cifras proceden de Ember y de la Secretaría de Energía. El 14 de octubre de 2026 el autor aprobó la declaración de IA y las visualizaciones de la revisión R9. El alcance de esa aprobación está registrado en [R10-CIERRE.md](R10-CIERRE.md).

## Autor y estado

- **Autor:** Carlos Matías Bucci · [LinkedIn](https://www.linkedin.com/in/carlosmatiasbucci/) · [GitHub](https://github.com/BucciCarlos)
- **Estado:** terminado y enviado al concurso Contar con Datos 2026.
- **Licencia del código:** este repositorio todavía no declara una licencia para el código propio; hasta que se decida, rigen los derechos de autor por defecto. Los datos y las tipografías conservan las licencias indicadas.
