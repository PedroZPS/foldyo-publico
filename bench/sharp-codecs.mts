// Codecs de imagen para medir en Node: sharp (libjpeg-turbo) como proxy del codificador del navegador.
import sharp, { type Sharp } from 'sharp';
import type { ImageCodec, RawCodec } from '../src/tools/compress/engine.ts';

const enc = (img: Sharp, channels: number, quality: number, w: number, h: number) => {
    let i = img.resize(w, h);
    if (channels === 1) i = i.toColourspace('b-w');
    // Sin Huffman optimizado ni progresivo: como el convertToBlob de Chrome.
    return i.jpeg({ quality: Math.round(quality * 100), optimiseCoding: false, progressive: false }).toBuffer({ resolveWithObject: true });
};
export const codec: ImageCodec = async (jpeg, { quality, maxSide }) => {
    const m = await sharp(jpeg).metadata();
    const s = Math.min(1, maxSide / Math.max(m.width!, m.height!));
    const w = Math.round(m.width! * s),
        h = Math.round(m.height! * s);
    const o = await enc(sharp(jpeg), m.channels!, quality, w, h);
    return { bytes: new Uint8Array(o.data), width: w, height: h, channels: o.info.channels as 1 | 3 };
};
export const rawCodec: RawCodec = async ({ pixels, width, height, channels }, { quality, maxSide }) => {
    const s = Math.min(1, maxSide / Math.max(width, height));
    const w = Math.round(width * s),
        h = Math.round(height * s);
    const o = await enc(sharp(Buffer.from(pixels), { raw: { width, height, channels } }), channels, quality, w, h);
    return { bytes: new Uint8Array(o.data), width: w, height: h, channels: o.info.channels as 1 | 3 };
};

// JPEG2000: pdf.js (openjpeg wasm, en Node reduce la resolución a la mitad porque no puede medir el canvas) + sharp.
import { createJpxCodec } from '../src/tools/compress/jpx.ts';
const pdfjsRoot = new URL('../node_modules/pdfjs-dist/', import.meta.url).pathname;
export const jpxCodec = createJpxCodec(
    async () => ({
        pdfjs: (await import('pdfjs-dist/legacy/build/pdf.mjs')) as never,
        docOptions: { wasmUrl: pdfjsRoot + 'wasm/', isEvalSupported: false, verbosity: 0, canvasMaxAreaInBytes: 2 ** 30 },
    }),
    async (img, { quality, maxSide }) => {
        const ch = img.kind === 3 ? 4 : 3;
        const s = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.round(img.width * s),
            h = Math.round(img.height * s);
        const o = await sharp(Buffer.from(img.data!.buffer, img.data!.byteOffset, img.data!.byteLength), {
            raw: { width: img.width, height: img.height, channels: ch },
        })
            .removeAlpha()
            .resize(w, h)
            .jpeg({ quality: Math.round(quality * 100), optimiseCoding: false, progressive: false })
            .toBuffer({ resolveWithObject: true });
        return { bytes: new Uint8Array(o.data), width: w, height: h };
    },
);
