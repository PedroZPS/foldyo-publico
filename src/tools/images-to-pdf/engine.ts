import { PDFDocument } from 'pdf-lib';
import type { InputFile, ToolRunner } from '../../core/types';
import { toArrayBuffer } from '../../core/bytes.ts';

async function toPngBytes(file: InputFile): Promise<Uint8Array> {
    // webp u otros formatos: se redibujan en un canvas del worker y se re-codifican como PNG
    const bitmap = await createImageBitmap(new Blob([file.buffer], { type: file.type }));
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
    ctx.drawImage(bitmap, 0, 0);
    const blob = await canvas.convertToBlob({ type: 'image/png' });
    return new Uint8Array(await blob.arrayBuffer());
}

export const imagesToPdfJs: ToolRunner = async (files, _options, onProgress) => {
    const doc = await PDFDocument.create();
    for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const isJpg = f.type === 'image/jpeg' || /\.jpe?g$/i.test(f.name);
        const isPng = f.type === 'image/png' || /\.png$/i.test(f.name);
        const img = isJpg ? await doc.embedJpg(f.buffer) : isPng ? await doc.embedPng(f.buffer) : await doc.embedPng(await toPngBytes(f));
        // La página toma el tamaño de la imagen (a 72 ppp), con tope para imágenes enormes.
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = img.width * scale;
        const h = img.height * scale;
        const page = doc.addPage([w, h]);
        page.drawImage(img, { x: 0, y: 0, width: w, height: h });
        onProgress((i + 1) / files.length);
    }
    const bytes = await doc.save();
    return [
        {
            name: 'foldyo-images.pdf',
            type: 'application/pdf',
            buffer: toArrayBuffer(bytes),
        },
    ];
};
