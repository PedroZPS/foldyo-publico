import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef } from 'pdf-lib';

/** Lectura de objetos PDF: nombres, números, filtros, espacios de color y parámetros de decodificación. */

export const N = (name: string) => PDFName.of(name);

export const num = (doc: PDFDocument, v: unknown): number | undefined => {
    const x = v instanceof PDFRef ? doc.context.lookup(v) : v;
    return x instanceof PDFNumber ? x.asNumber() : undefined;
};

/** ¿El `Filter` es exactamente ese (solo, o en una lista de uno)? */
function isFilter(filter: unknown, name: string): boolean {
    if (filter === N(name)) return true;
    return filter instanceof PDFArray && filter.size() === 1 && filter.get(0) === N(name);
}
export const isDct = (filter: unknown) => isFilter(filter, 'DCTDecode');
export const isJpx = (filter: unknown) => isFilter(filter, 'JPXDecode');
export const isFlate = (filter: unknown) => isFilter(filter, 'FlateDecode');

/** Canales de un espacio de color con 8 bits: DeviceRGB/ICC N=3 → 3; DeviceGray/CalGray/ICC N=1 → 1. Indexado, CMYK, Lab… → 0 (se omite). */
export function channelsOf(doc: PDFDocument, cs: unknown): 0 | 1 | 3 {
    if (cs === N('DeviceRGB')) return 3;
    if (cs === N('DeviceGray')) return 1;
    if (cs instanceof PDFArray) {
        const kind = cs.get(0);
        if (kind === N('CalGray')) return 1;
        if (kind === N('ICCBased')) {
            const ref = cs.get(1);
            const prof = ref instanceof PDFRef ? doc.context.lookup(ref) : ref;
            if (prof instanceof PDFRawStream || (prof && 'dict' in (prof as object))) {
                const n = (prof as PDFRawStream).dict.get(N('N'));
                if (n instanceof PDFNumber && (n.asNumber() === 3 || n.asNumber() === 1)) return n.asNumber() as 1 | 3;
            }
        }
    }
    return 0;
}

/** Diccionario de DecodeParms (objeto o lista de uno). */
export function parmsOf(doc: PDFDocument, d: PDFDict): PDFDict | undefined {
    let p: unknown = d.get(N('DecodeParms'));
    if (p instanceof PDFArray) p = p.size() === 1 ? p.get(0) : undefined;
    if (p instanceof PDFRef) p = doc.context.lookup(p);
    return p instanceof PDFDict ? p : undefined;
}
