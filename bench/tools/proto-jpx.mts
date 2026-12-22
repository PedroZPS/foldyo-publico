// Prototipo Fase 1: ¿pdf.js decodifica JPEG2000/JBIG2 (wasm) y a qué coste? Uso: node bench/tools/proto-jpx.mts archivo.pdf
import { readFileSync } from 'node:fs';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
const path = process.argv[2];
const root = new URL('../../node_modules/pdfjs-dist/', import.meta.url).pathname;
const t0 = performance.now();
const m0 = process.memoryUsage().rss;
const doc = await pdfjs.getDocument({
    data: new Uint8Array(readFileSync(path)),
    wasmUrl: root + 'wasm/',
    standardFontDataUrl: root + 'standard_fonts/',
    verbosity: 0,
}).promise;
console.log('páginas', doc.numPages);
let n = 0;
for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const ops = await page.getOperatorList();
    const OPS = pdfjs.OPS;
    for (let i = 0; i < ops.fnArray.length; i++) {
        const fn = ops.fnArray[i];
        if (fn !== OPS.paintImageXObject && fn !== OPS.paintInlineImageXObject && fn !== OPS.paintImageMaskXObject) continue;
        const id = ops.argsArray[i][0];
        const t = performance.now();
        const img: any = typeof id === 'string' ? await new Promise((ok) => page.objs.get(id, ok)) : id;
        n++;
        console.log(
            `p${p} op=${fn === OPS.paintImageXObject ? 'image' : fn === OPS.paintImageMaskXObject ? 'mask' : 'inline'} ${img.width}x${img.height} kind=${img.kind} bytes=${img.data?.length} bitmap=${!!img.bitmap} ${(performance.now() - t).toFixed(0)}ms`,
        );
    }
}
console.log(`${n} imágenes, ${(performance.now() - t0).toFixed(0)} ms, +${((process.memoryUsage().rss - m0) / 1048576).toFixed(0)} MB RSS`);
await doc.loadingTask.destroy();
