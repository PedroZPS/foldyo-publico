# Design System — Foldyo

## Tesis visual

**Precisión tipo Linear, calidez para el público general.**
Foldyo abandona la estética genérica de plantilla Tailwind (`slate` azulado + `indigo-600` + cajas idénticas) en favor de una interfaz de estudio editorial-técnica: neutros puros (papel limpio en claro, grafito profundo en oscuro), bordes finos de `1px`, tipografía geométrica-humanista real y un acento violeta-iris conectado directamente con el isotipo de Foldyo.

- **Portada (Modo `Persuade`):** limpia, con atmósfera sutil, jerarquía tipográfica nítida y una disposición asimétrica de las 7 herramientas (3 principales + 4 complementarias) que elimina la tarjeta huérfana.
- **Herramientas y área de trabajo (Modo `Operate`):** máxima calma visual, protagonismo total para el documento, controles táctiles precisos y contenido informativo inferior presentado con ritmo editorial (divisores finos) en lugar de apilar tarjetas iguales.

---

## Color y superficies

Ambos temas (claro y oscuro) son ciudadanos de primera clase. Se respeta `prefers-color-scheme` por defecto y se ofrece un selector manual discreto en la cabecera (sin parpadeo al cargar).

### Neutros (sin tinte azulado genérico)

| Token semántico | Modo Claro | Modo Oscuro | Uso |
| :--- | :--- | :--- | :--- |
| `--surface-base` | `#FAFAFB` | `#09090C` | Fondo principal de página |
| `--surface-elevated` | `#FFFFFF` | `#111116` | Tarjetas, paneles, cabecera, menús |
| `--surface-subtle` | `#F3F3F6` | `#16161D` | Lienzo del área de trabajo, controles segmentados |
| `--surface-hover` | `#ECECF1` | `#1E1E27` | Hover en filas, botones secundarios, menús |
| `--border-subtle` | `#E4E4E9` | `rgba(255, 255, 255, 0.08)` | Bordes hairline, separadores |
| `--border-strong` | `#CFCFD8` | `rgba(255, 255, 255, 0.16)` | Bordes al hover, inputs, foco secundario |
| `--ink-primary` | `#0E0E12` | `#F4F4F6` | Titulares y texto principal |
| `--ink-secondary` | `#52525E` | `#A1A1AF` | Subtítulos, descripciones, etiquetas |
| `--ink-muted` | `#71717F` | `#727282` | Metadatos, pistas, placeholders |

### Acento de marca (conectado al isotipo `/favicon.svg`)

- `--accent-50`: `#F5F3FF` (claro) / `rgba(139, 92, 246, 0.14)` (oscuro)
- `--accent-100`: `#EDE9FE`
- `--accent-500`: `#8B5CF6` (foco, estado activo oscuro)
- `--accent-600`: `#7C3AED` (botón primario, enlaces destacados)
- `--accent-700`: `#6D28D9` (hover primario)
- `--accent-glow`: brillo radial muy contenido (`6–10%` de opacidad) detrás del hero, nunca neón chillón.

### Semánticos

- **Privacidad / éxito:** `#059669` (claro) / `#34D399` (oscuro). Se expresa como indicador discreto (punto vivo + línea limpia), nunca como píldora verde gigante duplicada.
- **Aviso:** `#B45309` / `#FBBF24` sobre tintes suaves.
- **Error:** `#DC2626` / `#F87171`.

---

## Tipografía

- **Familia principal:** `Plus Jakarta Sans` (variable WOFF2 self-hosted vía `@fontsource-variable/plus-jakarta-sans`), fallback `ui-sans-serif, system-ui, sans-serif`.
- **Escala y ritmo:**
  - H1 Portada: `clamp(2rem, 4.5vw, 3.35rem)`, `font-weight: 700`, `letter-spacing: -0.025em`, `line-height: 1.08`, `text-wrap: balance`.
  - H1 Herramienta: `clamp(1.75rem, 3.5vw, 2.5rem)`, `font-weight: 700`, `letter-spacing: -0.025em`, `line-height: 1.12`.
  - H2 Sección: `1.25rem–1.5rem`, `font-weight: 650`, `letter-spacing: -0.02em`.
  - Cuerpo: `0.9375rem–1rem`, `line-height: 1.6`, medida máxima `65ch` en bloques de lectura.
- **Números:** `font-variant-numeric: tabular-nums` en contadores de páginas, tamaños de archivo, progreso y zoom.

---

## Reglas de composición y elevación

1. **Una sola declaración de elevación:** bordes `1px` nítidos (`--border-subtle`) para jerarquía en plano; sombra suave solo en elementos flotantes (menús desplegables, visor `<dialog>`, banner de cookies). Nunca tarjeta fantasma (borde + sombra ancha a la vez).
2. **Sin tarjetas huérfanas en portada:** las 7 herramientas se organizan en 2 niveles visuales:
   - **Fila superior (3 columnas en `lg`):** las 3 herramientas principales (`Unir PDF`, `Comprimir PDF`, `PDF a Word`) con mayor respiro, micro-ilustración geométrica o acento limpio y flecha sutil al hover.
   - **Fila inferior (4 columnas en `lg`, 2×2 en `sm`):** las 4 herramientas complementarias (`Dividir`, `Rotar`, `Eliminar páginas`, `JPG a PDF`), compactas y perfectamente balanceadas.
3. **Ritmo editorial en secciones secundarias:** "Por qué Foldyo", "Cómo funciona", "Casos de uso" y "Preguntas frecuentes" usan divisores hairline (`border-t`), numeración tabular limpia y acordeones minimalistas en lugar de repetir el mismo bloque de tarjeta.
4. **Dropzone coherente con la privacidad:** ícono geométrico de documento con esquina doblada + signo `+` (nunca flecha de subida a la nube). El aviso de privacidad aparece integrado con sobriedad una sola vez.
5. **Superficies del navegador:** `::selection`, `caret-color`, `:focus-visible` y barras de desplazamiento adaptadas a la paleta.
6. **Prohibiciones estrictas (`impeccable` craft floor):**
   - Sin kickers/eyebrows encima de titulares.
   - Sin texto con degradado.
   - Sin tarjetas anidadas.
   - Sin animaciones gratuitas en cada sección; transiciones cortas (`150–200ms`, `ease-out`) solo en interacción real.
