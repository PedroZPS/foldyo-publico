// Valida el medidor de resolución (placement.ts) contra `pdfimages -list`: node bench/tools/ppi.mts archivo.pdf
import { readFileSync } from 'node:fs';
import { PDFDocument, PDFName, PDFNumber, PDFRawStream } from 'pdf-lib';
import { measurePlacements } from '../../src/tools/compress/placement.ts';

const doc = await PDFDocument.load(readFileSync(process.argv[2]));
const t = performance.now();
const m = measurePlacements(doc);
console.log(`medido en ${Math.round(performance.now() - t)} ms; ${m.size} imágenes`);
console.log('obj    px           ppi_x  ppi_y');
for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream) || obj.dict.get(PDFName.of('Subtype')) !== PDFName.of('Image')) continue;
    const p = m.get(ref.toString());
    const w = (obj.dict.get(PDFName.of('Width')) as PDFNumber).asNumber(),
        h = (obj.dict.get(PDFName.of('Height')) as PDFNumber).asNumber();
    if (!p) {
        console.log(String(ref.objectNumber).padEnd(6), `${w}x${h}`.padEnd(12), 'sin medir');
        continue;
    }
    console.log(
        String(ref.objectNumber).padEnd(6),
        `${w}x${h}`.padEnd(12),
        (w / (p.widthPt / 72)).toFixed(0).padStart(5),
        (h / (p.heightPt / 72)).toFixed(0).padStart(6),
    );
}
