# Especificaciones

Una ficha por función nueva o cambio de comportamiento, escrita **antes** de programar. Formato inspirado en [OpenSpec](https://github.com/Fission-AI/OpenSpec), a mano y sin su CLI. Los refactors no llevan ficha: ahí las pruebas hacen de especificación.

- Nombre del archivo: `docs/specs/<herramienta-o-funcion>.md` (por ejemplo `pdf-to-jpg.md`).
- Usa los términos de [GLOSSARY.md](../../GLOSSARY.md).
- Cada escenario se convierte en una prueba: en `tests/` si es lógica (`node:test`) o en `scripts/check-tools.mjs` si es un flujo en el navegador. Anota cuál al lado.
- Cuando la función esté publicada, la ficha se queda como documentación; si el comportamiento cambia, se edita la ficha en el mismo commit.

## Plantilla

```markdown
# <Nombre>

Estado: borrador | aprobada | hecha

## Por qué

Una o dos frases: qué problema de la persona resuelve.

## Qué hace

- …

## Qué no hace

- … (lo que alguien podría esperar y queda fuera, a propósito)

## Requisitos

### Requisito: <nombre corto>

<Frase con DEBE / NO DEBE.>

#### Escenario: <caso>

- CUANDO …
- ENTONCES …
- Prueba: `tests/<archivo>.test.mts` | `check-tools: <escenario>`

## Casos límite

- PDF con contraseña o dañado
- Cientos de páginas o archivos grandes (memoria en un móvil de gama baja)
- Móvil táctil a 360 px
- Los 4 idiomas (textos largos en pt e id)

## Textos nuevos

Claves de `src/i18n` que hacen falta, en los 4 idiomas.
