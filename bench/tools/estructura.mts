// ¿Cuánto se gana en PDFs sin imágenes solo reempaquetando? Recomprime flujos Flate (nivel 9) y guarda con flujos de objetos.
import { readFileSync, readdirSync } from 'node:fs';
import { PDFDocument, PDFName, PDFRawStream } from 'pdf-lib';
import { unzlibSync, zlibSync } from 'fflate';
const dir = new URL('../../revision/corpus/', import.meta.url).pathname;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.pdf'))) {
    const buf = readFileSync(dir + f);
    const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
    let n = 0;
    for (const [, o] of doc.context.enumerateIndirectObjects()) {
        if (
            !(o instanceof PDFRawStream) ||
            o.dict.get(PDFName.of('Filter')) !== PDFName.of('FlateDecode') ||
            o.dict.has(PDFName.of('DecodeParms'))
        )
            continue;
        try {
            const raw = unzlibSync(o.contents);
            const re = zlibSync(raw, { level: 9, mem: 12 });
            if (re.length < o.contents.length) {
                (o as unknown as { contents: Uint8Array }).contents = re;
                o.dict.set(PDFName.of('Length'), doc.context.obj(re.length));
                n++;
            }
        } catch {
            /* flujo raro: se deja */
        }
    }
    const out = await doc.save({ useObjectStreams: true });
    console.log(
        f.padEnd(30),
        `${(buf.length / 1024).toFixed(0).padStart(6)} KB → ${(out.length / 1024).toFixed(0).padStart(6)} KB (${((out.length / buf.length - 1) * 100).toFixed(1)} %), ${n} flujos`,
    );
}
