import type { ImageCodec, RawCodec } from './types.ts';
import type { EncodeDecoded } from './jpx';

/** Codec del navegador (Web Worker): decodifica con createImageBitmap y recodifica con OffscreenCanvas. */
export const canvasCodec: ImageCodec = async (jpeg, { quality, maxSide }) => {
    if (typeof OffscreenCanvas === 'undefined') throw new Error('OFFSCREEN_UNAVAILABLE');
    const blob = new Blob([jpeg as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' });
    let bitmap: ImageBitmap;
    try {
        // Un PDF ignora la orientación EXIF; el canvas no debe girarla.
        bitmap = await createImageBitmap(blob, { imageOrientation: 'none' });
    } catch {
        bitmap = await createImageBitmap(blob);
    }
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height)); // nunca ampliar
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const out = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    return { bytes: new Uint8Array(await out.arrayBuffer()), width, height };
};

/** Imágenes sin comprimir (Flate): se pintan en un canvas a tamaño original y se reescalan al codificar. */
export const canvasRawCodec: RawCodec = async ({ pixels, width, height, channels }, { quality, maxSide }) => {
    if (typeof OffscreenCanvas === 'undefined') throw new Error('OFFSCREEN_UNAVAILABLE');
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0, k = 0; i < width * height; i++, k += 4) {
        if (channels === 3) {
            rgba[k] = pixels[i * 3];
            rgba[k + 1] = pixels[i * 3 + 1];
            rgba[k + 2] = pixels[i * 3 + 2];
        } else rgba[k] = rgba[k + 1] = rgba[k + 2] = pixels[i];
        rgba[k + 3] = 255;
    }
    const bitmap = await createImageBitmap(new ImageData(rgba, width, height));
    const scale = Math.min(1, maxSide / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale)),
        h = Math.max(1, Math.round(height * scale));
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const out = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    return { bytes: new Uint8Array(await out.arrayBuffer()), width: w, height: h };
};

/** Imagen decodificada por pdf.js (ImageBitmap en el navegador, o píxeles RGB/RGBA/gris) → JPEG reescalado. */
export const canvasEncodeDecoded: EncodeDecoded = async (img, { quality, maxSide }) => {
    if (img.bitmap) {
        const scale = Math.min(1, maxSide / Math.max(img.bitmap.width, img.bitmap.height));
        const w = Math.max(1, Math.round(img.bitmap.width * scale)),
            h = Math.max(1, Math.round(img.bitmap.height * scale));
        if (typeof OffscreenCanvas === 'undefined') throw new Error('OFFSCREEN_UNAVAILABLE');
        const canvas = new OffscreenCanvas(w, h);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
        ctx.fillStyle = '#ffffff'; // el JPEG no tiene transparencia
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img.bitmap, 0, 0, w, h);
        img.bitmap.close();
        const out = await canvas.convertToBlob({ type: 'image/jpeg', quality });
        return { bytes: new Uint8Array(await out.arrayBuffer()), width: w, height: h };
    }
    const ch = img.kind === 3 ? 4 : img.kind === 1 ? 1 : 3;
    const px = img.data!;
    const rgb = new Uint8Array(img.width * img.height * (ch === 1 ? 1 : 3));
    if (ch === 4)
        for (let i = 0, k = 0; i < px.length; i += 4, k += 3) {
            rgb[k] = px[i];
            rgb[k + 1] = px[i + 1];
            rgb[k + 2] = px[i + 2];
        }
    else rgb.set(px.subarray(0, rgb.length));
    return canvasRawCodec({ pixels: rgb, width: img.width, height: img.height, channels: ch === 1 ? 1 : 3 }, { quality, maxSide });
};
