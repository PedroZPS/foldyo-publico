# Foldyo

Herramientas PDF gratuitas que procesan todo en el navegador (los archivos nunca se suben). Astro 7 + TypeScript + Tailwind 4, sin framework de UI; pdf-lib y pdf.js en un Web Worker. 4 idiomas (en/es/pt/id) con slugs traducidos.

Antes de cambiar algo, lee [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) (contrato de motores, rutas, rendimiento, privacidad). Comandos en [README.md](README.md). Vocabulario del producto en [GLOSSARY.md](GLOSSARY.md): úsalo en código, textos y conversaciones.

## Reglas de trabajo

- **`main` se publica sola en foldyo.com (Cloudflare Pages).** Nunca hagas commit ni push sin que el usuario lo pida. Los commits locales no cuestan nada; cada push es un build.
- Responde en español.
- No toques `design/` ni `revision/` (bocetos y mediciones del usuario, fuera del repo o sin seguimiento).
- Toda función nueva o cambio de comportamiento se prueba en los 4 idiomas y en móvil (360 px) además de escritorio.

## Antes de dar algo por hecho

```bash
pnpm format:check && pnpm typecheck && pnpm test
pnpm build && pnpm check && pnpm check:mobile && pnpm check:tools
```

Si añades una herramienta o cambias un flujo, añade su escenario en `scripts/check-tools.mjs` (clics reales + comprobación del archivo descargado).

## Código

- Formato: Prettier, 4 espacios, comillas simples, 140 columnas (`pnpm format`). Comentarios en español, breves, explicando el porqué.
- **Núcleo funcional, capa imperativa.** La lógica (estado de la cuadrícula, plan, resúmenes, reglas de bloqueo del botón) va en funciones puras sin DOM, probadas con `node:test`. Los módulos de `src/scripts` solo leen eventos, llaman al núcleo y pintan.
- Patrones acordados, y ninguno más hasta que un problema real lo pida:
    - **Strategy**: diferencias por herramienta en una tabla de perfiles (como `RUNNERS` en el worker), no con `if (tool === …)`.
    - **State**: estados cerrados como unión de tipos (`vacío | listo | procesando | hecho | error`).
    - **Fábricas**: funciones `createX(opciones)` que devuelven un objeto pequeño. Composición, sin clases con `extends`.
    - **Adapter / Facade**: ya existen (motores tras `ToolRunner`, `pdf-preview.ts` sobre pdf.js); se mantienen.
    - Para repintar, una sola función `update()` que cambia el estado y llama a `render()`; no un sistema de suscripciones mientras haya un único suscriptor.
- Nombres del dominio (`plan`, `board`, `profile`), no del patrón (`RotateCommandFactory`).
- Antes de añadir una abstracción, la prueba de borrado: si al quitarla la complejidad solo se mueve, sobra.
- Utilidades compartidas (`fmt`, `prettySize`, iconos, botón de tarjeta, spinner, `HOVER_ONLY`) en `src/scripts/ui-kit.ts`; no las copies en otro archivo.

## Añadir una herramienta

`ToolId` en `src/core/types.ts` → motor en `src/tools/<id>/engine.ts` con pruebas en `tests/` → `RUNNERS` en `src/workers/pdf.worker.ts` → `src/tools/registry.ts` (`inMoreMenu` si va al menú "Más") → icono en `src/components/ToolIcon.astro` → textos, slugs y FAQ en `src/i18n/tools.ts`, `tool-content.ts` y `ui-extra.ts` (4 idiomas) → escenario en `check-tools.mjs`.

## Especificaciones (SDD)

Solo para funciones nuevas o cambios de comportamiento, no para refactors (ahí las pruebas hacen de especificación). Formato de OpenSpec, a mano, en `docs/specs/<nombre>.md`: qué hace, qué no hace, requisitos con escenarios "CUANDO… ENTONCES…" (cada escenario se convierte en una prueba) y casos límite (PDF con contraseña, cientos de páginas, móvil de gama baja).

## Trampas conocidas

- pdf.js 6: el documento no tiene `destroy()`; se libera con `doc.loadingTask.destroy()`.
- `astro check` aún no admite TypeScript 7: se queda en TypeScript 6.
- pdf-lib: tras `removePage`, `getPages()` puede seguir devolviendo la página; en el motor de organizar se gira primero y se quita después, de atrás hacia delante.
- Chrome sin interfaz: CDP no emula `hover`; `check-tools.mjs` arranca Chrome con `--blink-settings` para ratón o táctil.
