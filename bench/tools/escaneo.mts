// Simula un escaneo/foto de móvil (página de un PDF público, con ruido y ligera inclinación) y mide Comprimir por nivel y por tamaño objetivo.
// Uso: node bench/tools/escaneo.mts pagina.png [color|gris]
import { readFileSync } from 'node:fs';
import sharp, { type Sharp } from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { createCompressRunner, LEVELS, type ImageCodec, type RawCodec } from '../../src/tools/compress/engine.ts';

const [png, mode = 'color'] = process.argv.slice(2);
const { data, info } = await sharp(readFileSync(png))
    .rotate(0.6, { background: '#e8e4dc' })
    .modulate({ brightness: 0.96 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i++) data[i] = Math.max(0, Math.min(255, data[i] + (Math.random() - 0.5) * 18));
let img = sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } });
if (mode === 'gris') img = img.toColourspace('b-w');
const jpeg = await img.jpeg({ quality: 92 }).toBuffer();
const doc = await PDFDocument.create();
const emb = await doc.embedJpg(jpeg);
doc.addPage([595, 842]).drawImage(emb, { x: 0, y: 0, width: 595, height: 842 });
const pdf = await doc.save();
const ab = pdf.buffer.slice(pdf.byteOffset, pdf.byteOffset + pdf.byteLength) as ArrayBuffer;
console.log(`escaneo ${mode} ${info.width}x${info.height}: ${(pdf.length / 1024).toFixed(0)} KB`);

const enc = (i: Sharp, ch: number, q: number, w: number, h: number) => {
    let x = i.resize(w, h);
    if (ch === 1) x = x.toColourspace('b-w');
    return x.jpeg({ quality: Math.round(q * 100) }).toBuffer({ resolveWithObject: true });
};
const codec: ImageCodec = async (j, { quality, maxSide }) => {
    const m = await sharp(j).metadata();
    const s = Math.min(1, maxSide / Math.max(m.width!, m.height!));
    const w = Math.round(m.width! * s),
        h = Math.round(m.height! * s);
    const o = await enc(sharp(j), m.channels!, quality, w, h);
    return { bytes: new Uint8Array(o.data), width: w, height: h, channels: o.info.channels as 1 | 3 };
};
const raw: RawCodec = async () => {
    throw new Error('no se usa');
};
const run = createCompressRunner(codec, raw);
const go = async (label: string, options: Record<string, string>) => {
    const [o] = await run([{ name: 'e.pdf', type: 'application/pdf', buffer: ab.slice(0) }], options, () => {});
    if (process.env.OUT && label === 'objetivo 100 KB') (await import('node:fs')).writeFileSync(process.env.OUT, new Uint8Array(o.buffer));
    console.log(label.padEnd(18), `${(o.buffer.byteLength / 1024).toFixed(0).padStart(5)} KB`, o.notice ?? '');
};
for (const l of Object.keys(LEVELS)) await go(`nivel ${l}`, { level: l });
for (const t of ['500', '200', '100']) await go(`objetivo ${t} KB`, { target: t });
