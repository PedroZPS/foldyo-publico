import type { Platform, RawImage } from './engine';
import { tesseractLines } from './ocr';

/** Codificación de imágenes con OffscreenCanvas (disponible en Web Workers de los navegadores actuales). */
async function encodeImage(img: RawImage, format: 'jpeg' | 'png'): Promise<Uint8Array> {
    if (typeof OffscreenCanvas === 'undefined') throw new Error('OFFSCREEN_UNAVAILABLE');
    const { width, height, channels, data } = img;
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0, j = 0; i < width * height; i++, j += 4) {
        if (channels === 4) {
            rgba[j] = data[i * 4];
            rgba[j + 1] = data[i * 4 + 1];
            rgba[j + 2] = data[i * 4 + 2];
            rgba[j + 3] = data[i * 4 + 3];
        } else if (channels === 3) {
            rgba[j] = data[i * 3];
            rgba[j + 1] = data[i * 3 + 1];
            rgba[j + 2] = data[i * 3 + 2];
            rgba[j + 3] = 255;
        } else {
            rgba[j] = rgba[j + 1] = rgba[j + 2] = data[i];
            rgba[j + 3] = 255;
        }
    }
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
    ctx.putImageData(new ImageData(rgba, width, height), 0, 0);
    const blob = await canvas.convertToBlob(format === 'jpeg' ? { type: 'image/jpeg', quality: 0.9 } : { type: 'image/png' });
    return new Uint8Array(await blob.arrayBuffer());
}

async function bitmapToRaw(bitmap: unknown, width: number, height: number): Promise<RawImage> {
    // ImageBitmap o VideoFrame (pdf.js usa WebCodecs para decodificar JPEG); se dibuja con el tamaño real de la imagen.
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
    ctx.drawImage(bitmap as CanvasImageSource, 0, 0, width, height);
    const d = ctx.getImageData(0, 0, width, height);
    return { data: d.data, width, height, channels: 4 };
}

/** Idiomas con datos propios en /ocr/lang (ver scripts/copy-ocr-assets.mjs). */
const OCR_LANGS = new Set(['eng', 'spa', 'por', 'ind']);

/** Dibuja una página con pdf.js en un OffscreenCanvas (fondo blanco) y devuelve sus píxeles. */
async function renderPage(page: unknown, scale: number): Promise<RawImage> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const p = page as any;
    const vp = p.getViewport({ scale });
    const width = Math.ceil(vp.width),
        height = Math.ceil(vp.height);
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    await p.render({ canvas: null, canvasContext: ctx, viewport: vp }).promise;
    const d = ctx.getImageData(0, 0, width, height);
    return { data: d.data, width, height, channels: 4 };
}

export const browserPlatform: Platform = {
    encodeImage,
    bitmapToRaw,
    renderPage,
    async createOcr(lang) {
        const code = OCR_LANGS.has(lang) ? lang : 'eng';
        const { createWorker } = await import('tesseract.js');
        const base = self.location.origin;
        // Todo se sirve desde el propio sitio. cacheMethod 'none': no se guarda nada en el dispositivo (sin IndexedDB).
        const worker = await createWorker(code, 1, {
            workerPath: `${base}/ocr/worker.min.js`,
            corePath: `${base}/ocr/core`,
            langPath: `${base}/ocr/lang/best_int`,
            gzip: true,
            workerBlobURL: false,
            cacheMethod: 'none',
        });
        await worker.setParameters({ user_defined_dpi: '200' });
        return {
            async recognize(image) {
                const { data } = await worker.recognize(new Blob([image as BlobPart], { type: 'image/png' }), {}, { blocks: true });
                return tesseractLines(data as never);
            },
            async terminate() {
                await worker.terminate();
            },
        };
    },
};
