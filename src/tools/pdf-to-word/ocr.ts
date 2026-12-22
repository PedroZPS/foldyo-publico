// Tipos y conversión del resultado de OCR. Independiente de Tesseract para poder inyectar otro motor o simularlo.

export interface OcrWord {
    text: string;
    x0: number;
    y0: number;
    x1: number;
    y1: number;
    conf: number;
}
export interface OcrLine {
    words: OcrWord[];
    /** Línea base (y, en píxeles de la imagen) si el motor la entrega. */
    baseline?: number;
    /** Altura de fila ≈ tamaño de letra, en píxeles, si el motor la entrega. */
    rowHeight?: number;
}
export interface OcrEngine {
    /** Reconoce una imagen (PNG/JPEG) y devuelve las líneas con sus palabras, en píxeles de la imagen. */
    recognize(image: Uint8Array): Promise<OcrLine[]>;
    terminate(): Promise<void>;
}

/** Palabras con menos confianza que esto (0-100) se descartan como ruido. */
export const MIN_WORD_CONFIDENCE = 30;

interface TessBbox {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
}
interface TessData {
    blocks?: Array<{
        paragraphs: Array<{
            lines: Array<{
                words: Array<{ text: string; confidence: number; bbox: TessBbox }>;
                baseline?: { y0: number; y1: number; has_baseline?: boolean };
                rowAttributes?: { rowHeight?: number };
            }>;
        }>;
    }> | null;
}

/** Convierte `data` de Tesseract.js (bloques → párrafos → líneas → palabras) en líneas simples. */
export function tesseractLines(data: TessData): OcrLine[] {
    const lines: OcrLine[] = [];
    for (const b of data.blocks ?? [])
        for (const p of b.paragraphs)
            for (const l of p.lines) {
                const words = l.words
                    .filter((w) => w.text.trim() && w.confidence >= MIN_WORD_CONFIDENCE)
                    .map((w) => ({ text: w.text.trim(), x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1, conf: w.confidence }));
                if (!words.length) continue;
                const bl = l.baseline;
                const baseline = bl && bl.has_baseline !== false && Number.isFinite(bl.y0) ? (bl.y0 + bl.y1) / 2 : undefined;
                const rh = l.rowAttributes?.rowHeight;
                lines.push({ words, baseline, rowHeight: rh && rh > 0 ? rh : undefined });
            }
    return lines;
}
