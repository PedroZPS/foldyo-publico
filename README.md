# Foldyo

Herramientas PDF gratuitas que se procesan en el navegador (los archivos no se suben). Multilenguaje (en, es, pt-BR, id).
Publicado en [foldyo.com](https://foldyo.com). Desarrollado íntegramente con Claude Code: reglas para el agente en `CLAUDE.md`, especificaciones en `docs/specs/` y arquitectura en `docs/ARCHITECTURE.md`.

## Comandos

```bash
pnpm install   # pnpm 11 (fijado en package.json); scripts de instalación autorizados en pnpm-workspace.yaml
pnpm dev       # http://localhost:4321
pnpm build     # sitio estático en dist/
pnpm test      # pruebas con node:test: motores, rangos, regiones, compresión y PDF→Word (Node 22.18+/24)
pnpm typecheck # tipos de TypeScript y Astro (astro check)
pnpm format    # Prettier, 4 espacios (format:check solo comprueba)
pnpm check     # tras el build: SEO, hreflang, JSON-LD, enlaces rotos, sitemap (--strict falla si el texto legal es borrador)
pnpm check:mobile # tras el build: desbordamiento y tamaños táctiles en 360, 390 y 768 px
pnpm check:tools  # tras el build: cada herramienta en Chrome sin interfaz, con clics y el archivo descargado
pnpm og        # regenera public/og.png
```

## Estructura

```
src/
  core/types.ts          Contrato: ToolRunner, ToolDefinition, mensajes del worker
  core/bytes.ts          Utilidad: Uint8Array -> ArrayBuffer transferible
  core/engine.ts         Lanza el Web Worker y devuelve el resultado (punto donde se elegirá js / wasm / server)
  workers/pdf.worker.ts  Tabla herramienta -> motor. Cambiar un motor = cambiar una línea aquí
  tools/<id>/engine.ts   Lógica pura de cada herramienta (pdf-lib; pdf.js + docx + Tesseract en PDF a Word)
  tools/registry.ts      Lista de herramientas, límites y opciones
  i18n/                  locales.ts, ui.ts y ui-extra.ts (textos de interfaz), tools.ts (slug, título SEO, textos por herramienta),
                         tool-content.ts (casos de uso y FAQ), legal.ts y privacy.ts (textos legales)
  i18n/routes.ts         Rutas por idioma y alternates (hreflang)
  tools/organize/        Rotar, eliminar páginas y Unir por páginas: arma el PDF según un plan [archivo, página, giro]
  scripts/tool-runner.ts UI de la herramienta (área de trabajo, tarjetas, progreso, descarga, ZIP)
  scripts/page-board.ts  Cuadrícula de páginas editable (girar, quitar, ordenar) que produce el plan
  scripts/split-pages.ts Cuadrícula de Dividir, coloreada por archivo de salida
  scripts/pdf-preview.ts Miniaturas con pdf.js (cargado bajo demanda); pdf-viewer.ts es el visor ampliado
  scripts/ui-kit.ts      Piezas compartidas de la interfaz (fmt, iconos, botón de tarjeta, spinner)
  scripts/consent.ts     Banner y carga de Google Analytics solo tras aceptar; region.ts decide en qué países se ofrece
  pages/[lang]/          Home y página de herramienta por idioma (URLs traducidas)
```

## Añadir una herramienta
1. `src/tools/<id>/engine.ts` con un `ToolRunner`. Si necesita canvas u OCR, recíbelo como parámetro (ver `compress` y `pdf-to-word`) para poder probarlo en Node.
2. Añadir el id a `ToolId` (`core/types.ts`), a `TOOLS` (`tools/registry.ts`) y a `RUNNERS` (`workers/pdf.worker.ts`).
3. Textos por idioma (slug incluido) en `i18n/tools.ts` y casos de uso y FAQ en `i18n/tool-content.ts`; un icono en `components/ToolIcon.astro`. Si faltan, TypeScript no compila.
4. Si la herramienta tiene opciones propias, hoy hay que añadir también sus controles a `components/ToolRunner.astro`, que los dibuja a mano.
5. Pruebas en `tests/<nombre>.test.mts` (`node:test` las encuentra solas) y un escenario en `scripts/check-tools.mjs`.

La lista completa de archivos que hay que tocar está en `CLAUDE.md`; si es una función nueva, escribe antes su ficha en `docs/specs/`.

## Añadir un idioma
Agregarlo a `LOCALES`, `LOCALE_LABEL`, `HTML_LANG` (`i18n/locales.ts`), `UI` y `TOOL_TEXT`, y a `astro.config.mjs` (sitemap).

## Contenido y textos legales
- `src/i18n/tool-content.ts`: casos de uso y FAQ por herramienta e idioma (cada afirmación debe coincidir con el código).
- `src/i18n/legal.ts`: privacidad y condiciones. `src/site.ts`: datos del titular y `legalReviewed` (revisados por el titular).
- `src/i18n/privacy.ts`: política de privacidad (con Google Analytics bajo consentimiento).
- Analítica: GA4 solo se carga tras aceptar el banner (`src/scripts/consent.ts`). Definir `PUBLIC_GA_ID` (ver `.env.example`).
- Si se añade cualquier otra cookie, almacenamiento, anuncio o proveedor, actualizar `privacy.ts` ANTES de activarlo.
