# Banco de pruebas de Comprimir

Mide el motor real (`src/tools/compress/engine.ts`) sobre un corpus fijo, con `sharp` como proxy del codificador del navegador.

| Comando | Qué hace |
|---|---|
| `pnpm bench` | Informe: por archivo y variante (suave, equilibrado, fuerte, 200 KB) da variación de tamaño, SSIM de la 1.ª página, tiempo y avisos |
| `pnpm bench:check` | Compara con `bench/baseline.json`; sale con error si el tamaño empeora más de 2 puntos, el SSIM baja más de 0,03, cambia el número de páginas o el texto |
| `node bench/run.mts --save` | Guarda el resultado actual como línea base (hacerlo solo tras una mejora comprobada) |
| `bench/fetch-corpus.sh` | Descarga el corpus público de archive.org (dominio público) |
| `pnpm build && pnpm check:firefox` | **Navegador real**: comprime 4 PDF públicos en los 3 niveles con la web compilada en Firefox y valida cada resultado con poppler (errores de imagen, páginas, texto idéntico). ~30 s. Es lo que el banco no puede ver: `sharp` devuelve gris, el navegador siempre devuelve color, y eso ya corrompió máscaras de transparencia. Pasarlo antes de publicar cambios del motor |

Hace falta `pdftotext` y `pdftoppm` (poppler). Los PDF viven en `revision/` (fuera de git); el manifiesto con el origen de cada uno es `corpus.json`. Regla: **ningún archivo con datos de terceros se sube a servicios ajenos** (marcados `privado-*`).

`bench/tools/` guarda los scripts de estudio puntuales (mozjpeg frente a libjpeg, simulación de escaneo, reempaquetado de estructura).

**Límites de la medición:** el SSIM es una aproximación (50 ppi, gris, ventanas 8×8, solo la primera página): detecta roturas, no diferencias sutiles de calidad. El tiempo no incluye el navegador. Para medidas en navegador real, usar Chrome sin interfaz.
