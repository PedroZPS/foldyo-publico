# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Público general (estudiantes, trabajadores de oficina, freelancers y personas haciendo trámites) que necesita resolver una tarea puntual con un PDF o imagen en segundos, desde escritorio o móvil, sin crear cuenta ni subir documentos sensibles a servidores desconocidos.

## Product Purpose

Foldyo ofrece herramientas PDF gratuitas que trabajan íntegramente en el navegador. El éxito significa que cualquier persona entienda la herramienta al instante, complete su tarea (unir, dividir, comprimir, girar, eliminar páginas, convertir) sin fricción y descargue el resultado con total confianza en su privacidad.

## Positioning

Todo el procesamiento ocurre en el navegador del usuario dentro de un Web Worker (pdf-lib, pdf.js, docx, Tesseract.js): ningún archivo sale del dispositivo y se puede verificar en la pestaña Red.

## Operating Context

- Uso rápido y orientado a tarea: aterrizar desde buscador o enlace directo a una herramienta, soltar o elegir archivos, ajustar opciones mínimas y descargar el resultado.
- Cuatro idiomas completos con rutas y slugs traducidos: `en`, `es`, `pt`, `id`.
- Uso frecuente en móvil (360 px de ancho mínimo) y escritorio, tanto con ratón como con pantalla táctil.

## Capabilities and Constraints

- 7 herramientas activas: Unir PDF, Comprimir PDF, PDF a Word, Dividir PDF, Rotar PDF, Eliminar páginas y JPG a PDF.
- Stack fijo: Astro 7 + TypeScript + Tailwind 4 (sitio estático sin framework de UI; interactividad en TypeScript plano en `src/scripts/`).
- Rendimiento estricto: JS inicial mínimo en portada, sin cargar librerías de PDF hasta que se usan; el hilo principal nunca se bloquea.
- Privacidad y legal: banner de consentimiento GA4 con igual prominencia visual en aceptar/rechazar (guías EDPB), desactivado en EEE/UK/CH.
- Vocabulario obligatorio del producto definido en `GLOSSARY.md` (herramienta, motor, resultado, aviso, área de trabajo, tarjeta, cuadrícula de páginas, vista, visor, miniatura, plan, giro, página quitada, rango, en el navegador).

## Brand Commitments

- Nombre: Foldyo.
- Isotipo existente: `/favicon.svg` (hoja con esquina doblada y letra «F» en degradado índigo–violeta–magenta).
- Tono de voz: directo, claro, honesto y sin relleno comercial.
- Dirección visual elegida por el usuario: precisión y limpieza tipo Linear, pero cercana y atractiva para el público general, con modo claro y modo oscuro de primera clase.

## Evidence on Hand

- Textos reales y verificados en 4 idiomas en `src/i18n/` (`ui.ts`, `ui-extra.ts`, `tools.ts`, `tool-content.ts`, `legal.ts`).
- Suite de pruebas reales: `pnpm test`, `pnpm check`, `pnpm check:mobile`, `pnpm check:tools`.
- Sin testimonios, métricas de usuarios ni logos de clientes: no inventar reclamos comerciales.

## Product Principles

1. **Claridad en el primer segundo:** el área para elegir archivos y la acción principal deben estar visibles sin scroll innecesario, en escritorio y en 360 px.
2. **Privacidad verificable, no decorativa:** comunicar que todo ocurre en el navegador de forma serena y creíble, sin iconos contradictorios de "subir a la nube" ni repeticiones redundantes.
3. **Precisión en la herramienta, calidez en la entrada:** la portada transmite confianza y carácter; el área de trabajo cede el protagonismo a las páginas del usuario.
4. **Cero regresiones de rendimiento y accesibilidad:** tipografía ligera self-hosted, contraste WCAG AA y objetivos táctiles ≥ 44 px.

## Accessibility & Inclusion

- Contraste mínimo WCAG AA (≥ 4.5:1 texto normal, ≥ 3:1 texto grande y controles).
- Navegación completa por teclado, `:focus-visible` nítido, `skip-to-content` y soporte táctil en cuadrícula de páginas y visor.
- Soporte completo para textos de longitud variable en español, inglés, portugués e indonesio sin desbordamientos en 360 px.
