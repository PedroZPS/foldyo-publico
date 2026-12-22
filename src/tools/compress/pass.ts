import { PDFDocument } from 'pdf-lib';
import { findCandidates } from './candidates.ts';
import { measurePlacements, type Placement } from './placement.ts';
import { recompress, replaceImage, type PassParams } from './recompress.ts';
import { tidyStructure } from './structure.ts';
import type { Codecs } from './types.ts';

/** Resultado de un paso: found = hay imágenes candidatas; saved = PDF con al menos una imagen sustituida. */
export interface Pass {
    found: boolean;
    saved?: Uint8Array;
}

/** Si la medición falla por cualquier motivo, las imágenes se tratan sin ella. */
function safeMeasure(doc: PDFDocument): Map<string, Placement> {
    try {
        return measurePlacements(doc);
    } catch {
        return new Map();
    }
}

/** Un paso de compresión: localiza las imágenes, las recomprime con los parámetros dados y guarda el PDF. */
export async function runPass(
    buffer: ArrayBuffer,
    codecs: Codecs,
    params: PassParams,
    onProgress: (fraction: number) => void,
): Promise<Pass> {
    const doc = await PDFDocument.load(buffer);
    const candidates = findCandidates(doc, { flate: !!codecs.raw, jpx: !!codecs.jpx });
    if (candidates.length === 0) return { found: false };

    const placements = params.ppi ? safeMeasure(doc) : new Map<string, Placement>();
    let replaced = 0;
    for (let i = 0; i < candidates.length; i++) {
        try {
            const r = await recompress(doc, candidates[i], codecs, params, placements.get(candidates[i].ref.toString()));
            if (r && replaceImage(doc, candidates[i], r, params)) replaced++;
        } catch (e) {
            if (e instanceof Error && e.message === 'OFFSCREEN_UNAVAILABLE') throw e; // el navegador no puede comprimir
            // Una imagen que no se pueda decodificar se deja tal cual.
        } finally {
            onProgress((i + 1) / candidates.length);
        }
    }
    if (replaced === 0) return { found: true };
    tidyStructure(doc);
    return { found: true, saved: await doc.save({ useObjectStreams: true }) };
}
