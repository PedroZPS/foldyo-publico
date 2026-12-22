// Arma un PDF con una página por JPEG (simula un escaneo). Uso: node bench/tools/pdf-de-jpegs.mts salida.pdf a.jpg b.jpg ...
import { readFileSync, writeFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';
const [out, ...jpgs] = process.argv.slice(2);
const d = await PDFDocument.create();
for (const j of jpgs) {
    const im = await d.embedJpg(readFileSync(j));
    d.addPage([595, 842]).drawImage(im, { x: 0, y: 0, width: 595, height: 842 });
}
writeFileSync(out, await d.save());
