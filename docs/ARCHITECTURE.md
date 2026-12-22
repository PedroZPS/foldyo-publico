# Arquitectura

Estado real del código (octubre 2026). Para el mapa archivo por archivo, ver el README.

## Principios
1. El archivo del usuario se procesa en su dispositivo. Ninguna herramienta lo sube a un servidor.
2. Cada herramienta es una función pura con una firma fija (`ToolRunner`). La interfaz no sabe cómo trabaja por dentro.
3. Lo que depende del navegador (canvas, OCR) se inyecta en el motor, de modo que las pruebas corren en Node sin navegador.
4. No se optimiza nada sin medirlo antes.

## Stack
- Astro 7 + TypeScript + Tailwind 4: sitio estático, sin framework de UI. La interactividad es TypeScript plano (`src/scripts/tool-runner.ts`).
- i18n con rutas propias y slugs traducidos (en, es, pt, id), hreflang y sitemap generados.
- Procesamiento en un Web Worker con pdf-lib (unir, dividir, rotar, eliminar páginas, imágenes a PDF, comprimir) y pdf.js + docx + Tesseract.js (PDF a Word).
- Hosting: Cloudflare Pages en foldyo.com (en producción desde el 2026-10-11). Cada push a `main` se publica solo.
- Analítica: Google Analytics 4 solo tras consentimiento, y sin ella en EEE, Reino Unido, Suiza y dependencias.

## Flujo en ejecución

```
Página estática (HTML por idioma y herramienta)
  └─ tool-runner.ts (interfaz, hilo principal)
       └─ core/engine.ts  runTool(): crea un Worker y transfiere los buffers
            └─ workers/pdf.worker.ts  tabla RUNNERS: ToolId → motor
                 └─ tools/<id>/engine.ts  (pdf-lib / pdf.js / docx / Tesseract)
```

## Contrato (`src/core/types.ts`)

```ts
export type ToolRunner = (
  files: InputFile[],
  options: ToolOptions,
  onProgress: (fraction: number) => void,
) => Promise<OutputFile[]>;
```

`ToolDefinition` (en `src/tools/registry.ts`) describe lo que la interfaz necesita: tipos aceptados, si admite varios archivos, límites en MB y opciones.

El motor de cada herramienta se elige en un único lugar: la tabla `RUNNERS` de `src/workers/pdf.worker.ts`. Hoy todos son JavaScript. Pasar una herramienta a WASM o a un servidor significa cambiar su entrada ahí, o ampliar `core/engine.ts` si hace falta decidir según tamaño de archivo o dispositivo. La interfaz, los textos y el SEO no cambian.

## Inyección de dependencias del navegador
- `createCompressRunner(codec)`: el códec de imagen es un parámetro. En el navegador es `canvas-codec.ts` (OffscreenCanvas); en las pruebas, sharp.
- `createPdfToWord(loadLibs, platform)`: pdf.js y docx se cargan bajo demanda y la plataforma (codificar imágenes, crear OCR) se inyecta. En el navegador es `platform-browser.ts`; en las pruebas, `tests/helpers/node-platform.mts`.

## Rutas e i18n
- `/es/unir-pdf/`, `/en/merge-pdf/`, `/pt/juntar-pdf/`, `/id/gabung-pdf/`: el slug sale de `src/i18n/tools.ts`.
- `src/pages/[lang]/[slug].astro` genera herramientas y páginas legales con `getStaticPaths()`.
- La raíz `/` solo redirige según el idioma del navegador y lleva `noindex`.
- Los textos están tipados como `Record<Locale, Record<ToolId, …>>`: si falta una traducción, no compila.

## Reglas de rendimiento
- JS inicial mínimo: la portada no carga ninguna librería de PDF. pdf-lib vive solo en el worker; pdf.js y docx se importan dinámicamente al usar PDF a Word.
- Los archivos de OCR (worker, núcleos y datos de idioma) se sirven desde `/ocr/` (copiados por `scripts/copy-ocr-assets.mjs`), con caché inmutable.
- Vista previa (`src/scripts/pdf-preview.ts` y `pdf-viewer.ts`): al añadir un archivo se importa pdf.js en el hilo principal (su propio worker analiza el PDF) y se dibuja la primera página como miniatura, de una en una. El visor ampliado es un `<dialog>` con paso de página y zoom. Si un PDF no se puede abrir (protegido, dañado), la tarjeta muestra "Sin vista previa" y la herramienta sigue funcionando.
- Con archivos cargados, la herramienta pasa a "área de trabajo": ocupa todo el ancho, con archivos o páginas a la izquierda y opciones y botón en una barra lateral (abajo y fija en móvil). Rotar, Eliminar páginas y Unir (vista Páginas) usan `page-board.ts`: cuadrícula editable (girar, quitar, arrastrar; en táctil se toca una página y aparecen sus acciones) que produce el plan. En Dividir, `split-pages.ts` muestra todas las páginas (miniaturas al entrar en pantalla) coloreadas por archivo de salida; los clics editan los rangos con `tools/split/ranges.ts` (probado en `tests/ranges.test.mts`).
- El worker es obligatorio: el hilo principal nunca se bloquea. Hay progreso y cancelación con `AbortSignal`.
- Cada herramienta tiene límites de tamaño en `registry.ts`. Son estimaciones sin medir en móviles de gama baja.

## Interfaz (`src/scripts`)
- `tool-runner.ts` controla el área de trabajo de todas las herramientas; `page-board.ts` y `split-pages.ts` son las cuadrículas de páginas; `pdf-preview.ts` y `pdf-viewer.ts`, las miniaturas y el visor; `ui-kit.ts`, las piezas compartidas (textos con variables, iconos, botón de tarjeta, spinner).
- Reglas y patrones acordados (núcleo funcional con capa imperativa fina; Strategy, State y fábricas): ver `CLAUDE.md`. Vocabulario: `GLOSSARY.md`.
- Deuda conocida, con refactor acordado y aplazado: `tool-runner.ts` decide con comprobaciones de "qué herramienta es" en lugar de una tabla de perfiles, repinta con llamadas sueltas a `render()` y hay dos cuadrículas casi iguales. Plan: modelo puro de la cuadrícula (`board-model.ts`) con pruebas, una sola cuadrícula, perfiles por herramienta y un único `update()`.

## Cuándo pasar algo a Rust/WASM
Solo si se cumple al menos una:
1. En un celular de gama baja tarda más de unos 10 s con un archivo típico.
2. Supera el límite de memoria con archivos de tamaño común.
3. Es de las herramientas con más tráfico y la mejora se nota.

Hay que medirlo con un banco de pruebas fijo. Existe para comprimir (`bench/`, `pnpm bench` y `pnpm bench:check`, ver `bench/README.md`); para las demás herramientas todavía no. El primer candidato es comprimir.

## Estrategia de motores por herramienta

| Herramienta | Hoy | Posible mejora |
|---|---|---|
| Unir, dividir | js (pdf-lib) | wasm si hay PDFs grandes lentos |
| Rotar, eliminar páginas, Unir en vista Páginas | js: `tools/organize/engine.ts` arma el PDF según un plan `[archivo, página, giro]` que manda la interfaz; con un solo archivo en orden edita en su sitio (conserva marcadores y metadatos) | — |
| Imágenes a PDF | js (WebP pasa por canvas a PNG) | wasm (codificación de imágenes) |
| Comprimir | js: recomprime imágenes JPEG RGB con pdf-lib y OffscreenCanvas | mozjpeg o wasm, y calidad adaptativa |
| PDF a Word | js: pdf.js + docx, OCR con Tesseract.js en el navegador | servidor (LibreOffice) solo si la fidelidad no alcanza |

No implementada todavía: PDF a JPG.

## Privacidad (promesa verificable)
- Ningún archivo se envía. Se puede comprobar en la pestaña Red del navegador.
- Si algún día se añade un motor de servidor: aviso explícito antes de subir, borrado inmediato tras la descarga, máximo 30 minutos, sin registros del contenido.
- Sin Service Worker: la página necesita conexión para cargarse. Funcionar sin conexión una vez cargada es una mejora pendiente, no una propiedad actual.

## Monetización (secuencia)
1. Sin anuncios hasta tener tráfico y medir.
2. Anuncios discretos (AdSense u otro) con una CMP certificada por Google, que sustituirá al banner propio.
3. Donaciones opcionales.
4. Si se agrega servidor: cuotas diarias gratuitas por IP, no muros de pago.

## Licencias
Dependencias MIT o Apache (pdf-lib, pdf.js, docx, Tesseract.js). Evitar MuPDF, Ghostscript y BentoPDF (AGPL) salvo decisión de licencia explícita.
