// Copia los archivos de OCR de node_modules a public/ocr para servirlos desde el propio sitio (sin CDN de terceros).
// Se ejecuta antes de `dev` y `build`. Los archivos generados no se guardan en git (ver .gitignore).
import { cpSync, mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const out = join(root, 'public/ocr');
const nm = (p) => join(root, 'node_modules', p);
const LANGS = ['eng', 'spa', 'por', 'ind'];
const CORES = ['tesseract-core-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js'];

// Fuentes estándar de pdf.js (Times, Helvetica… no incrustadas en el PDF): hacen falta para dibujar páginas en el worker (OCR de
// páginas con texto ilegible). Apache-2.0: se copia también la licencia.
const fontsOut = join(root, 'public/pdfjs/standard_fonts');
if (!existsSync(join(fontsOut, 'LICENSE_FOXIT'))) {
    mkdirSync(fontsOut, { recursive: true });
    cpSync(nm('pdfjs-dist/standard_fonts'), fontsOut, { recursive: true });
    cpSync(nm('pdfjs-dist/LICENSE'), join(root, 'public/pdfjs/LICENSE'));
    console.log('[pdfjs] fuentes estándar copiadas a public/pdfjs/standard_fonts');
}

// Decodificadores WASM de pdf.js que usa Comprimir para JPEG2000 (openjpeg) y perfiles ICC (qcms): solo se descargan si hacen falta.
const wasmOut = join(root, 'public/pdfjs/wasm');
if (!existsSync(join(wasmOut, 'openjpeg.wasm'))) {
    mkdirSync(wasmOut, { recursive: true });
    for (const f of ['openjpeg.wasm', 'qcms_bg.wasm', 'LICENSE_OPENJPEG', 'LICENSE_PDFJS_OPENJPEG', 'LICENSE_QCMS', 'LICENSE_PDFJS_QCMS'])
        cpSync(nm(`pdfjs-dist/wasm/${f}`), join(wasmOut, f));
    console.log('[pdfjs] decodificadores WASM (openjpeg, qcms) copiados a public/pdfjs/wasm');
}

const marker = join(out, '.ready');
const wanted = `${JSON.stringify(LANGS)}|${JSON.parse(readFileSync(nm('tesseract.js/package.json'), 'utf8')).version}`;
if (existsSync(marker) && readFileSync(marker, 'utf8') === wanted) {
    console.log('[ocr] archivos ya copiados');
    process.exit(0);
}

mkdirSync(join(out, 'core'), { recursive: true });
mkdirSync(join(out, 'lang/best_int'), { recursive: true });
mkdirSync(join(out, 'licenses'), { recursive: true });

cpSync(nm('tesseract.js/dist/worker.min.js'), join(out, 'worker.min.js'));
for (const f of CORES) cpSync(nm(`tesseract.js-core/${f}`), join(out, 'core', f));
for (const l of LANGS)
    cpSync(nm(`@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`), join(out, 'lang/best_int', `${l}.traineddata.gz`));

// Licencias (Apache-2.0 exige conservar el texto de la licencia junto a lo redistribuido)
cpSync(nm('tesseract.js/LICENSE.md'), join(out, 'licenses/tesseract.js-LICENSE.md'));
cpSync(nm('tesseract.js-core/LICENSE'), join(out, 'licenses/tesseract.js-core-LICENSE.txt'));
if (existsSync(nm('tesseract.js/dist/worker.min.js.LICENSE.txt')))
    cpSync(nm('tesseract.js/dist/worker.min.js.LICENSE.txt'), join(out, 'licenses/worker.min.js.LICENSE.txt'));
for (const l of LANGS) {
    const lic = nm(`@tesseract.js-data/${l}/LICENSE`);
    if (existsSync(lic)) cpSync(lic, join(out, `licenses/tesseract.js-data-${l}-LICENSE.txt`));
}
writeFileSync(marker, wanted);
console.log(`[ocr] copiados worker, ${CORES.length} núcleos y ${LANGS.length} idiomas a public/ocr`);
