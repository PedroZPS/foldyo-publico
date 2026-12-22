// Prototipo Fase 1b: PDF con páginas JPEG2000 (JPXDecode) → decodificar cada flujo con pdf.js (mini-PDF de una imagen) → JPEG con sharp.
// Uso: node bench/tools/proto-jpx2.mts salida.pdf pagina1.jp2 pagina2.jp2 ...   (construye el PDF y mide la decodificación)
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { PDFDocument, PDFName, PDFNumber, PDFRawStream } from 'pdf-lib';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

const [out, ...jp2s] = process.argv.slice(2);
const dims = (b: Buffer) => {
    const i = b.indexOf('ihdr');
    return { h: b.readUInt32BE(i + 4), w: b.readUInt32BE(i + 8) };
};
const N = PDFName.of;
// 1) PDF con el JPEG2000 tal cual (como lo guardan algunos escáneres y bibliotecas digitales)
async function pdfWithJpx(streams: { bytes: Uint8Array; w: number; h: number }[], pixelSized = false) {
    const d = await PDFDocument.create();
    for (const s of streams) {
        const ref = d.context.register(
            PDFRawStream.of(
                d.context.obj({
                    Type: 'XObject',
                    Subtype: 'Image',
                    Width: s.w,
                    Height: s.h,
                    ColorSpace: 'DeviceRGB',
                    BitsPerComponent: 8,
                    Filter: 'JPXDecode',
                    Length: s.bytes.length,
                }),
                s.bytes,
            ),
        );
        // pixelSized: la imagen se dibuja a w×h puntos; pdf.js decodifica JPEG2000 a la medida con que se dibuja (si no, a menos resolución).
        const [pw, ph] = pixelSized ? [s.w, s.h] : [595, 842];
        const page = d.addPage([pw, ph]);
        page.node.Resources()!.set(N('XObject'), d.context.obj({ Im0: ref }));
        page.node.addContentStream(d.context.register(d.context.flateStream(`q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`)));
    }
    return await d.save();
}
const streams = jp2s.map((f) => {
    const b = readFileSync(f);
    return { bytes: new Uint8Array(b), ...dims(b) };
});
writeFileSync(out, await pdfWithJpx(streams));
console.log(`PDF JPX: ${(readFileSync(out).length / 1024).toFixed(0)} KB, ${streams.length} páginas`);

// 2) Decodificar cada flujo: mini-PDF con solo esa imagen → pdf.js (openjpeg wasm) → RGB
const root = new URL('../../node_modules/pdfjs-dist/', import.meta.url).pathname;
const t0 = performance.now();
const m0 = process.memoryUsage().rss;
let jpegTotal = 0;
for (const [i, s] of streams.entries()) {
    const t = performance.now();
    const mini = await pdfWithJpx([s], true);
    const doc = await pdfjs.getDocument({
        data: new Uint8Array(mini),
        wasmUrl: root + 'wasm/',
        verbosity: 0,
        canvasMaxAreaInBytes: 2 ** 30,
    }).promise;
    const page = await doc.getPage(1);
    const ops = await page.getOperatorList();
    const k = ops.fnArray.indexOf(pdfjs.OPS.paintImageXObject);
    const img: any = await new Promise((ok) => page.objs.get(ops.argsArray[k][0], ok));
    const ch = img.kind === 3 ? 4 : 3; // 2 = RGB 24 bits, 3 = RGBA 32 bits
    const side = 1600,
        sc = Math.min(1, side / Math.max(img.width, img.height));
    const jpeg = await sharp(Buffer.from(img.data.buffer, img.data.byteOffset, img.data.byteLength), {
        raw: { width: img.width, height: img.height, channels: ch },
    })
        .removeAlpha()
        .resize(Math.round(img.width * sc), Math.round(img.height * sc))
        .jpeg({ quality: 70 })
        .toBuffer();
    jpegTotal += jpeg.length;
    console.log(
        `  p${i + 1}: declarada ${s.w}x${s.h} → pdf.js ${img.width}x${img.height} kind=${img.kind} jpx ${(s.bytes.length / 1024).toFixed(0)} KB → jpeg ${(jpeg.length / 1024).toFixed(0)} KB, ${(performance.now() - t).toFixed(0)} ms`,
    );
}
console.log(
    `total: ${(jpegTotal / 1024).toFixed(0)} KB de JPEG, ${(performance.now() - t0).toFixed(0)} ms, pico RSS +${((process.memoryUsage().rss - m0) / 1048576).toFixed(0)} MB`,
);
