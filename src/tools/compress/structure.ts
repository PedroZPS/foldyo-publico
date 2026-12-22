import { PDFArray, PDFDict, PDFDocument, PDFRawStream, PDFRef, PDFStream } from 'pdf-lib';
import { N } from './pdf-objects.ts';

/** Limpieza de estructura antes de guardar: objetos que ya no cuelgan de nada y metadatos XMP prescindibles. */

/** Referencias de todo lo alcanzable desde la raíz, la información del documento y el cifrado. */
function reachable(doc: PDFDocument): Set<string> {
    const seen = new Set<string>();
    const stack: unknown[] = [];
    const trailer = doc.context.trailerInfo;
    for (const root of [trailer.Root, trailer.Info, trailer.Encrypt]) if (root) stack.push(root);
    while (stack.length > 0) {
        const o = stack.pop();
        if (o instanceof PDFRef) {
            const key = o.toString();
            if (seen.has(key)) continue;
            seen.add(key);
            const target = doc.context.lookup(o);
            if (target) stack.push(target);
        } else if (o instanceof PDFStream) stack.push(o.dict);
        else if (o instanceof PDFDict) for (const v of o.values()) stack.push(v);
        else if (o instanceof PDFArray) for (const v of o.asArray()) stack.push(v);
    }
    return seen;
}

/** Un PDF/A necesita su XMP; los demás pueden prescindir de él (la información básica sigue en el diccionario Info). */
function xmpIsRequired(doc: PDFDocument, ref: PDFRef | undefined): boolean {
    const stream = ref && doc.context.lookup(ref);
    if (!(stream instanceof PDFRawStream)) return true; // no es lo que se esperaba: no se toca
    if (stream.dict.has(N('Filter'))) return true; // comprimido: no se puede comprobar si es PDF/A, así que se conserva
    try {
        return /pdfaid:/i.test(new TextDecoder('latin1').decode(stream.contents.subarray(0, 20000)));
    } catch {
        return true;
    }
}

/** Quita el XMP del documento si no hace falta y los objetos huérfanos; devuelve cuántos objetos eliminó. */
export function tidyStructure(doc: PDFDocument): number {
    const catalog = doc.catalog;
    const meta = catalog.get(N('Metadata'));
    if (meta instanceof PDFRef && !xmpIsRequired(doc, meta)) catalog.delete(N('Metadata'));

    const alive = reachable(doc);
    const dead: PDFRef[] = [];
    for (const [ref] of doc.context.enumerateIndirectObjects()) if (!alive.has(ref.toString())) dead.push(ref);
    for (const ref of dead) doc.context.delete(ref);
    return dead.length;
}
