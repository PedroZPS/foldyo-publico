// Plataforma de pruebas para el motor PDF → Word: sharp codifica imágenes y Tesseract.js reconoce texto con datos locales.
import sharp from 'sharp';
import { createWorker } from 'tesseract.js';
import type { Platform } from '../../src/tools/pdf-to-word/engine.ts';
import { tesseractLines } from '../../src/tools/pdf-to-word/ocr.ts';

export const nodePlatform: Platform = {
    async encodeImage(img, format) {
        const s = sharp(Buffer.from(img.data.buffer, img.data.byteOffset, img.data.byteLength), {
            raw: { width: img.width, height: img.height, channels: img.channels },
        });
        return new Uint8Array(await (format === 'jpeg' ? s.jpeg({ quality: 90 }) : s.png()).toBuffer());
    },
    async renderPage(page, scale) {
        const { createCanvas } = await import('@napi-rs/canvas');
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const p = page as any;
        const vp = p.getViewport({ scale });
        const c = createCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        await p.render({ canvas: null, canvasContext: ctx, viewport: vp }).promise;
        const d = ctx.getImageData(0, 0, c.width, c.height);
        return { data: d.data, width: c.width, height: c.height, channels: 4 };
    },
    async createOcr(lang) {
        const worker = await createWorker(lang, 1, {
            langPath: `node_modules/@tesseract.js-data/${lang}/4.0.0_best_int`,
            gzip: true,
            cacheMethod: 'none',
        });
        await worker.setParameters({ user_defined_dpi: '200' });
        return {
            async recognize(image) {
                const { data } = await worker.recognize(Buffer.from(image), {}, { blocks: true });
                return tesseractLines(data as never);
            },
            async terminate() {
                await worker.terminate();
            },
        };
    },
};
