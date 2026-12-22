import { PDFDocument, PDFName, PDFRawStream } from 'pdf-lib';
import type { CodecResult, JpxCodec } from './types.ts';

/** Imagen ya decodificada por pdf.js: píxeles sin comprimir (kind 2 = RGB, 3 = RGBA, 1 = gris) o un ImageBitmap del navegador. */
export interface DecodedImage {
    width: number;
    height: number;
    data?: Uint8Array | Uint8ClampedArray;
    kind?: number;
    bitmap?: ImageBitmap;
}
export type EncodeDecoded = (img: DecodedImage, opts: { quality: number; maxSide: number }) => Promise<CodecResult>;

/** Lo mínimo que se usa de pdf.js (módulo `pdfjs-dist`). */
interface PdfjsLike {
    getDocument(src: Record<string, unknown>): {
        promise: Promise<{ getPage(n: number): Promise<PageLike>; destroy?: () => Promise<void> }>;
    };
    OPS: { paintImageXObject: number };
}
interface PageLike {
    getOperatorList(): Promise<{ fnArray: number[]; argsArray: unknown[][] }>;
    objs: { get(id: string, cb: (img: DecodedImage) => void): void };
    cleanup?: () => void;
}

const N = PDFName.of;

/** PDF de una sola página que dibuja el flujo JPEG2000 a su tamaño en píxeles (así pdf.js no lo reduce). */
async function miniPdf(jpx: Uint8Array, width: number, height: number): Promise<Uint8Array> {
    const d = await PDFDocument.create();
    const stream = PDFRawStream.of(
        d.context.obj({
            Type: 'XObject',
            Subtype: 'Image',
            Width: width,
            Height: height,
            ColorSpace: 'DeviceRGB',
            BitsPerComponent: 8,
            Filter: 'JPXDecode',
            Length: jpx.length,
        }),
        jpx,
    );
    const ref = d.context.register(stream);
    const page = d.addPage([width, height]);
    page.node.Resources()!.set(N('XObject'), d.context.obj({ Im0: ref }));
    page.node.addContentStream(d.context.register(d.context.flateStream(`q ${width} 0 0 ${height} 0 0 cm /Im0 Do Q`)));
    return d.save();
}

/**
 * Codec de JPEG2000: pdf.js (openjpeg en WASM) decodifica el flujo dentro de un mini-PDF con solo esa imagen, lo que evita
 * depender de cómo pdf.js fusiona las máscaras; el PDF original conserva la suya intacta. `encode` hace el JPEG final.
 */
export function createJpxCodec(
    loadPdfjs: () => Promise<{ pdfjs: PdfjsLike; docOptions: Record<string, unknown> }>,
    encode: EncodeDecoded,
): JpxCodec {
    return async (jpx, { width, height }, opts) => {
        const { pdfjs, docOptions } = await loadPdfjs();
        const doc = await pdfjs.getDocument({ ...docOptions, data: await miniPdf(jpx, width, height) }).promise;
        try {
            const page = await doc.getPage(1);
            const ops = await page.getOperatorList();
            const k = ops.fnArray.indexOf(pdfjs.OPS.paintImageXObject);
            if (k < 0) throw new Error('JPX_NOT_DECODED');
            const img = await new Promise<DecodedImage>((ok) => page.objs.get(ops.argsArray[k][0] as string, ok));
            return await encode(img, opts);
        } finally {
            await doc.destroy?.();
        }
    };
}
