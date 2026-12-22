# Foldyo

Herramientas PDF que trabajan dentro del navegador de la persona: sus archivos nunca salen de su dispositivo.

## Herramientas y resultado

**Herramienta**:
Una tarea concreta que ofrece el sitio (Unir, Dividir, Comprimir, Rotar, Eliminar páginas, JPG a PDF, PDF a Word), con su propia página en cada idioma.
_Evitar_: función, utilidad, app

**Motor**:
La parte que transforma los archivos de una herramienta, sin interfaz; hoy siempre en JavaScript dentro de un worker.
_Evitar_: runner, procesador, backend

**Resultado**:
Los archivos que devuelve una herramienta y que la persona descarga (uno suelto o un .zip con varios).
_Evitar_: salida, output, export

**Aviso**:
Mensaje del motor que acompaña al resultado sin ser un error (por ejemplo, "ya estaba optimizado" o "se usó OCR").
_Evitar_: notice, warning

## Área de trabajo

**Área de trabajo**:
Lo que se ve tras elegir archivos: el lienzo con los archivos o las páginas a la izquierda y el panel con opciones y botón a la derecha (en móvil, apilados).
_Evitar_: workspace, editor

**Tarjeta**:
Un archivo elegido, con su miniatura, su número de orden y sus acciones (ver, mover, quitar).
_Evitar_: item, ficha

**Cuadrícula de páginas**:
Las páginas de uno o varios archivos como miniaturas que se pueden girar, quitar o reordenar (Rotar, Eliminar páginas y la vista Páginas de Unir).
_Evitar_: board, grid, tablero

**Vista**:
En Unir, si el lienzo muestra Archivos (tarjetas) o Páginas (cuadrícula de páginas).

**Visor**:
La ventana ampliada para ver un archivo página a página, con zoom.
_Evitar_: preview modal, lightbox

**Miniatura**:
La imagen pequeña de una página, dibujada en el navegador.
_Evitar_: thumb, preview

## Páginas

**Plan**:
La lista ordenada de páginas que tendrá el resultado: de qué archivo sale cada una y cuánto se gira. Es lo que la cuadrícula de páginas entrega al motor.
_Evitar_: layout, orden

**Giro**:
Cuántos grados se gira una página además de su orientación original, siempre en múltiplos de 90.
_Evitar_: rotación (en textos de interfaz se dice "girar")

**Página quitada**:
Una página que sigue visible (atenuada) en la cuadrícula pero no irá al resultado; se puede recuperar.
_Evitar_: borrada, eliminada (no se borra nada del archivo original)

**Rango**:
En Dividir, un grupo de páginas consecutivas que forma un archivo del resultado (por ejemplo, 2–3).
_Evitar_: intervalo, sección

## Privacidad

**En el navegador**:
El principio del producto: todo el trabajo ocurre en el dispositivo de la persona y no hay servidor que reciba archivos.
_Evitar_: offline, local (son otra cosa)
