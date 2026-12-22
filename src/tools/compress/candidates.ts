import { PDFArray, PDFDict, PDFDocument, PDFRawStream, PDFRef } from 'pdf-lib';
import { N, channelsOf, isDct, isFlate, isJpx, num } from './pdf-objects.ts';

/** Imágenes por debajo de este número de píxeles no merecen el trabajo. */
const MIN_PIXELS = 10_000;

export type ImageKind = 'dct' | 'flate' | 'jpx';

/** Una imagen que se puede recomprimir con seguridad. */
export interface Candidate {
    ref: PDFRef;
    stream: PDFRawStream;
    kind: ImageKind;
    /** Canales de color (0 = lo define el propio flujo, solo JPEG2000). */
    ch: 0 | 1 | 3;
}

/** Qué formatos puede tratar la plataforma además de JPEG. */
export interface Support {
    flate: boolean;
    jpx: boolean;
}

/** Imágenes que otra imagen usa como máscara (SMask o Mask). Se dejan intactas: una máscara tiene que ser gris y sin pérdida visible, y el codificador del navegador siempre devuelve color. */
function maskRefs(doc: PDFDocument): Set<string> {
    const refs = new Set<string>();
    for (const [, obj] of doc.context.enumerateIndirectObjects()) {
        if (!(obj instanceof PDFRawStream) || obj.dict.get(N('Subtype')) !== N('Image')) continue;
        for (const key of ['SMask', 'Mask']) {
            const v = obj.dict.get(N(key));
            if (v instanceof PDFRef) refs.add(v.toString());
        }
    }
    return refs;
}

/** Localiza las imágenes seguras de recomprimir (JPEG, Flate de 8 bits y JPEG2000); las máscaras SMask/Mask de otras imágenes no se tocan. */
export function findCandidates(doc: PDFDocument, support: Support): Candidate[] {
    const found: Candidate[] = [];
    const masks = maskRefs(doc);
    for (const [ref, obj] of doc.context.enumerateIndirectObjects()) {
        if (!(obj instanceof PDFRawStream)) continue;
        if (masks.has(ref.toString())) continue; // las máscaras no se tocan
        const d: PDFDict = obj.dict;
        if (d.get(N('Subtype')) !== N('Image')) continue;
        const filter = d.get(N('Filter'));
        const kind: ImageKind | null = isDct(filter)
            ? 'dct'
            : isFlate(filter) && support.flate
              ? 'flate'
              : isJpx(filter) && support.jpx
                ? 'jpx'
                : null;
        if (!kind) continue;
        if (d.has(N('Decode')) || d.has(N('Matte'))) continue; // inversión: omitir
        if (String(d.get(N('ImageMask'))) === 'true') continue;
        if (d.get(N('Mask')) instanceof PDFArray) continue; // máscara por color clave: la compresión con pérdida la rompería
        let ch = channelsOf(doc, d.get(N('ColorSpace')));
        if (kind === 'jpx') {
            if ((num(doc, d.get(N('SMaskInData'))) ?? 0) !== 0) continue; // la transparencia va dentro del propio JPEG2000
            if (!d.has(N('ColorSpace')))
                ch = 0; // JPEG2000 sin espacio de color en el diccionario: lo define el propio flujo
            else if (!ch) continue;
        } else if (!ch) continue;
        const w = num(doc, d.get(N('Width'))) ?? 0,
            h = num(doc, d.get(N('Height'))) ?? 0;
        if (w * h < MIN_PIXELS) continue;
        if (kind === 'flate' && num(doc, d.get(N('BitsPerComponent'))) !== 8) continue;
        found.push({ ref, stream: obj, kind, ch });
    }
    return found;
}
