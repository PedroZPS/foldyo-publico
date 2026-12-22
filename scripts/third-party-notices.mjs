// Genera public/third-party-notices.txt: licencias del software de terceros que el sitio distribuye a los navegadores
// (código empaquetado, worker y núcleo de OCR, datos de idioma y fuentes estándar de pdf.js). Las licencias Apache-2.0 (pdf.js,
// Tesseract.js) exigen entregar una copia del texto de la licencia con lo redistribuido. Se ejecuta antes de `dev` y `build`.
import { existsSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const nm = (p) => join(root, 'node_modules', p);

// Lo que llega al navegador: dependencias directas que se empaquetan o se copian a public/ (ver scripts/copy-ocr-assets.mjs).
const ROOTS = [
    'pdfjs-dist',
    'docx',
    'pdf-lib',
    'fflate',
    'tesseract.js',
    'tesseract.js-core',
    '@tesseract.js-data/eng',
    '@tesseract.js-data/spa',
    '@tesseract.js-data/por',
    '@tesseract.js-data/ind',
];
// Dependencias de Node que no se envían al navegador (tesseract.js trae su propio worker empaquetado).
const NODE_ONLY = new Set([
    '@types/node',
    'undici-types',
    'node-fetch',
    'whatwg-url',
    'tr46',
    'webidl-conversions',
    'is-url',
    'is-electron',
    'bmp-js',
    'opencollective-postinstall',
    'regenerator-runtime',
    'wasm-feature-detect',
    'zlibjs',
]);

// Busca un paquete como lo hace Node: en los node_modules de los directorios superiores al que lo pide. Funciona con npm (todo
// aplanado en la raíz) y con pnpm (cada dependencia junto a su paquete, en node_modules/.pnpm/…).
const findPkg = (name, fromDir) => {
    for (let d = fromDir; ; d = dirname(d)) {
        for (const c of [join(d, 'node_modules', name), basename(d) === 'node_modules' ? join(d, name) : null]) {
            if (c && existsSync(join(c, 'package.json'))) return realpathSync(c);
        }
        if (dirname(d) === d) return null;
    }
};

const seen = new Map();
const missing = [];
const visit = (name, fromDir = root) => {
    if (seen.has(name) || NODE_ONLY.has(name)) return;
    const dir = findPkg(name, fromDir);
    if (!dir) {
        missing.push(name);
        return;
    }
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    const licFile = readdirSync(dir).find((f) => /^(licen[cs]e|copying)(\.|$)/i.test(f));
    seen.set(name, {
        version: pkg.version,
        license: typeof pkg.license === 'string' ? pkg.license : (pkg.license?.type ?? 'ver texto'),
        text: licFile ? readFileSync(join(dir, licFile), 'utf8').trim() : '',
    });
    for (const dep of Object.keys(pkg.dependencies ?? {})) visit(dep, dir);
};
ROOTS.forEach((r) => visit(r));
// Una dependencia no encontrada dejaría la lista de licencias incompleta sin avisar: se detiene la compilación.
if (missing.length) {
    console.error(`[licencias] no se encontraron: ${missing.join(', ')}`);
    process.exit(1);
}

const extra = [
    ['Fuentes estándar de pdf.js: Foxit (public/pdfjs/standard_fonts/Foxit*)', nm('pdfjs-dist/standard_fonts/LICENSE_FOXIT')],
    [
        'Fuentes estándar de pdf.js: Liberation (public/pdfjs/standard_fonts/Liberation*)',
        nm('pdfjs-dist/standard_fonts/LICENSE_LIBERATION'),
    ],
    ['Decodificador JPEG2000 openjpeg (public/pdfjs/wasm/openjpeg.wasm)', nm('pdfjs-dist/wasm/LICENSE_OPENJPEG')],
    ['Adaptación de openjpeg para pdf.js (public/pdfjs/wasm/openjpeg.wasm)', nm('pdfjs-dist/wasm/LICENSE_PDFJS_OPENJPEG')],
    ['Gestión de color qcms (public/pdfjs/wasm/qcms_bg.wasm)', nm('pdfjs-dist/wasm/LICENSE_QCMS')],
    ['Adaptación de qcms para pdf.js (public/pdfjs/wasm/qcms_bg.wasm)', nm('pdfjs-dist/wasm/LICENSE_PDFJS_QCMS')],
    ['Worker empaquetado de Tesseract.js (public/ocr/worker.min.js)', nm('tesseract.js/dist/worker.min.js.LICENSE.txt')],
];

const line = '='.repeat(78);
let out = `Foldyo: software de terceros / third-party software notices\n\nFoldyo distribuye a tu navegador el siguiente software de código abierto. Cada componente se rige por su propia licencia,\ncuyo texto se reproduce a continuación. / Foldyo ships the following open-source software to your browser; each component\nis governed by its own license, reproduced below.\n\nLos modelos de idioma de OCR (*.traineddata) proceden de tessdata_best del proyecto Tesseract (Apache-2.0).\n\n`;
for (const [name, p] of [...seen.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    out += `${line}\n${name} ${p.version} — ${p.license}\n${line}\n${p.text || `(El paquete no incluye archivo de licencia; licencia declarada: ${p.license}.)`}\n\n`;
}
for (const [title, file] of extra) {
    if (!existsSync(file)) continue;
    out += `${line}\n${title}\n${line}\n${readFileSync(file, 'utf8').trim()}\n\n`;
}
writeFileSync(join(root, 'public/third-party-notices.txt'), out);
console.log(`[licencias] ${seen.size} paquetes + ${extra.length} avisos en public/third-party-notices.txt`);
