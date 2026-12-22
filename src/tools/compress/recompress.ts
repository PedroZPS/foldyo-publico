import { PDFDocument, PDFNumber, PDFRawStream } from 'pdf-lib';
import { unzlibSync } from 'fflate';
import type { Candidate } from './candidates.ts';
import { MIN_IMAGE_GAIN } from './levels.ts';
import { N, num, parmsOf } from './pdf-objects.ts';
import type { Placement } from './placement.ts';
import { looksLikePhoto, unpredict } from './pixels.ts';
import type { CodecResult, Codecs } from './types.ts';

/** Parámetros de un paso de compresión. */
export interface PassParams {
    quality: number;
    maxSide: number;
    /** Resolución máxima en ppi según el tamaño al que se dibuja cada imagen; sin valor, solo cuenta `maxSide`. */
    ppi?: number;
    /** Fracción máxima del peso original con que se acepta convertir un dibujo o captura (Flate con pocos colores) a JPEG; 0 = no convertirlos. */
    drawingGain: number;
}

/** Imagen recodificada y si era un dibujo o captura (que exige más ahorro para compensar la pérdida). */
export interface Recompressed {
    out: CodecResult;
    drawing: boolean;
}

/** Nunca se reduce una imagen por debajo de este lado: sería una miniatura sin utilidad. */
const MIN_SIDE = 32;

/** Lado máximo en píxeles: el del nivel o, si la imagen se dibuja pequeña y le sobra resolución, el que da el ppi pedido. */
export function sideLimit(p: PassParams, w: number, h: number, placement?: Placement): number {
    if (!p.ppi || !placement) return p.maxSide;
    const scale = Math.max(((placement.widthPt / 72) * p.ppi) / w, ((placement.heightPt / 72) * p.ppi) / h);
    return Math.max(MIN_SIDE, Math.min(p.maxSide, Math.ceil(Math.max(w, h) * scale)));
}

/** Recodifica una imagen según su formato; null si no procede (formato raro, dibujo en un nivel suave…). */
export async function recompress(
    doc: PDFDocument,
    c: Candidate,
    codecs: Codecs,
    p: PassParams,
    placement?: Placement,
): Promise<Recompressed | null> {
    const d = c.stream.dict;
    const w = num(doc, d.get(N('Width')))!,
        h = num(doc, d.get(N('Height')))!;
    const enc = { quality: p.quality, maxSide: sideLimit(p, w, h, placement) };

    if (c.kind === 'dct') return { out: await codecs.jpeg(c.stream.contents, enc), drawing: false };
    if (c.kind === 'jpx') return { out: await codecs.jpx!(c.stream.contents, { width: w, height: h }, enc), drawing: false };

    const parms = parmsOf(doc, d);
    const predictor = parms ? (num(doc, parms.get(N('Predictor'))) ?? 1) : 1;
    const colors = parms ? (num(doc, parms.get(N('Colors'))) ?? 1) : 1;
    const columns = parms ? (num(doc, parms.get(N('Columns'))) ?? 1) : 1;
    if (predictor > 1 && (colors !== c.ch || columns !== w)) return null;
    const px = unpredict(unzlibSync(c.stream.contents), predictor, w, h, c.ch as 1 | 3);
    if (!px) return null;
    const drawing = !looksLikePhoto(px, c.ch);
    if (drawing && p.drawingGain <= 0) return null;
    return { out: await codecs.raw!({ pixels: px, width: w, height: h, channels: c.ch as 1 | 3 }, enc), drawing };
}

/** Sustituye la imagen por el JPEG nuevo si pesa al menos un 5 % menos (un dibujo, lo que pida `drawingGain`); devuelve si lo hizo. */
export function replaceImage(doc: PDFDocument, c: Candidate, r: Recompressed, p: PassParams): boolean {
    const { out } = r;
    if (out.bytes.length >= c.stream.contents.length * (r.drawing ? Math.min(MIN_IMAGE_GAIN, p.drawingGain) : MIN_IMAGE_GAIN)) return false;
    const dict = c.stream.dict.clone(doc.context);
    dict.set(N('Width'), PDFNumber.of(out.width));
    dict.set(N('Height'), PDFNumber.of(out.height));
    dict.set(N('Length'), PDFNumber.of(out.bytes.length));
    dict.set(N('Filter'), N('DCTDecode'));
    dict.delete(N('DecodeParms'));
    dict.delete(N('Metadata')); // el XMP describía la imagen original, no la recomprimida
    dict.set(N('ColorSpace'), N(out.channels === 1 ? 'DeviceGray' : 'DeviceRGB')); // el codificador devuelve sRGB o gris
    dict.set(N('BitsPerComponent'), PDFNumber.of(8));
    doc.context.assign(c.ref, PDFRawStream.of(dict, out.bytes));
    return true;
}
