// Mide mozjpeg (@jsquash/jpeg) frente a libjpeg-turbo (sharp, proxy del codificador del navegador) sobre los JPEG RGB del corpus.
// Uso: node bench/tools/mozjpeg.mts [archivo.pdf ...]   (sin argumentos: todo revision/corpus)
import { readFileSync, readdirSync } from 'node:fs';
import sharp from 'sharp';
import encodeMoz, { init } from '@jsquash/jpeg/encode.js';
import { PDFDict, PDFDocument, PDFName, PDFRawStream } from 'pdf-lib';
import { LEVELS } from '../../src/tools/compress/engine.ts';

const wasm = await WebAssembly.compile(
    readFileSync(new URL('../../node_modules/@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm', import.meta.url)),
);
await init(wasm);
const N = PDFName.of;
const dir = new URL('../../revision/corpus/', import.meta.url).pathname;
const files = process.argv.slice(2).length
    ? process.argv.slice(2)
    : readdirSync(dir)
          .filter((f) => f.endsWith('.pdf'))
          .map((f) => dir + f);

// SSIM medio sobre luma, ventanas 8×8 sin solape (aproximación suficiente para comparar codificadores).
const ssim = (a: Buffer, b: Buffer, w: number, h: number) => {
    const Y = (x: Buffer, i: number) => 0.299 * x[i * 3] + 0.587 * x[i * 3 + 1] + 0.114 * x[i * 3 + 2];
    let sum = 0,
        n = 0;
    for (let by = 0; by + 8 <= h; by += 8)
        for (let bx = 0; bx + 8 <= w; bx += 8) {
            let ma = 0,
                mb = 0,
                saa = 0,
                sbb = 0,
                sab = 0;
            for (let y = 0; y < 8; y++)
                for (let x = 0; x < 8; x++) {
                    const i = (by + y) * w + bx + x,
                        p = Y(a, i),
                        q = Y(b, i);
                    ma += p;
                    mb += q;
                    saa += p * p;
                    sbb += q * q;
                    sab += p * q;
                }
            ma /= 64;
            mb /= 64;
            const va = saa / 64 - ma * ma,
                vb = sbb / 64 - mb * mb,
                c = sab / 64 - ma * mb;
            sum += ((2 * ma * mb + 6.5025) * (2 * c + 58.5225)) / ((ma * ma + mb * mb + 6.5025) * (va + vb + 58.5225));
            n++;
        }
    return sum / n;
};
const psnr = (a: Buffer, b: Buffer) => {
    let se = 0;
    for (let i = 0; i < a.length; i++) {
        const d = a[i] - b[i];
        se += d * d;
    }
    return 10 * Math.log10((255 * 255) / (se / a.length || 1e-9));
};
const tot: Record<
    string,
    { s1: number; s2: number; eqs: number; eq: number; jpg: number; moz: number; t1: number; t2: number; p1: number; p2: number; n: number }
> = {};

for (const f of files) {
    const doc = await PDFDocument.load(readFileSync(f), { ignoreEncryption: true });
    const jpegs: Uint8Array[] = [];
    for (const [, o] of doc.context.enumerateIndirectObjects()) {
        if (!(o instanceof PDFRawStream)) continue;
        const d: PDFDict = o.dict;
        if (d.get(N('Subtype')) !== N('Image') || d.get(N('Filter')) !== N('DCTDecode')) continue;
        if (o.contents.length < 20_000) continue;
        jpegs.push(o.contents);
    }
    if (!jpegs.length) continue;
    console.log(`\n${f.split('/').pop()}: ${jpegs.length} JPEG ≥20 KB`);
    for (const [level, { quality, maxSide }] of Object.entries(LEVELS)) {
        const t = (tot[level] ??= { s1: 0, s2: 0, eqs: 0, eq: 0, jpg: 0, moz: 0, t1: 0, t2: 0, p1: 0, p2: 0, n: 0 });
        for (const j of jpegs) {
            const meta = await sharp(j).metadata();
            if (meta.channels !== 3) continue;
            const s = Math.min(1, maxSide / Math.max(meta.width!, meta.height!));
            const w = Math.round(meta.width! * s),
                h = Math.round(meta.height! * s);
            const { data } = await sharp(j).resize(w, h).removeAlpha().raw().toBuffer({ resolveWithObject: true }); // RGB
            const q = Math.round(quality * 100);
            let t0 = performance.now();
            const a = await sharp(data, { raw: { width: w, height: h, channels: 3 } })
                .jpeg({ quality: q, optimiseCoding: false, progressive: false })
                .toBuffer();
            const ta = performance.now() - t0;
            const rgba = new Uint8ClampedArray(w * h * 4);
            for (let i = 0, k = 0; i < data.length; i += 3, k += 4) {
                rgba[k] = data[i];
                rgba[k + 1] = data[i + 1];
                rgba[k + 2] = data[i + 2];
                rgba[k + 3] = 255;
            }
            t0 = performance.now();
            const b = Buffer.from(await encodeMoz({ data: rgba, width: w, height: h, colorSpace: 'srgb' } as ImageData, { quality: q }));
            const tb = performance.now() - t0;
            const da = await sharp(a).removeAlpha().raw().toBuffer(),
                db = await sharp(b).removeAlpha().raw().toBuffer();
            // Igualar PSNR: bisección de la calidad de mozjpeg hasta alcanzar el PSNR de libjpeg.
            const enc = async (qq: number) =>
                Buffer.from(await encodeMoz({ data: rgba, width: w, height: h, colorSpace: 'srgb' } as ImageData, { quality: qq }));
            let lo = q,
                hi = 100,
                best = b;
            const target = ssim(data, da, w, h);
            for (let it = 0; it < 6 && hi - lo > 1; it++) {
                const mid = (lo + hi) >> 1,
                    e = await enc(mid);
                if (ssim(data, await sharp(e).removeAlpha().raw().toBuffer(), w, h) >= target) {
                    hi = mid;
                    best = e;
                } else lo = mid;
            }
            if (ssim(data, db, w, h) >= target) best = b;
            t.eq += best.length;
            t.s1 += ssim(data, da, w, h);
            t.s2 += ssim(data, db, w, h);
            t.jpg += a.length;
            t.moz += b.length;
            t.t1 += ta;
            t.t2 += tb;
            t.p1 += psnr(data, da);
            t.p2 += psnr(data, db);
            t.n++;
        }
    }
}
console.log('\nnivel      libjpeg      mozjpeg   Δ(q igual)  Δ(SSIM igual)   ms/img (lj → moz)   SSIM (lj → moz)');
for (const [l, t] of Object.entries(tot))
    console.log(
        `${l.padEnd(9)} ${(t.jpg / 1024).toFixed(0).padStart(7)} KB ${(t.moz / 1024).toFixed(0).padStart(7)} KB ${((t.moz / t.jpg - 1) * 100).toFixed(1).padStart(7)} %   ${((t.eq / t.jpg - 1) * 100).toFixed(1).padStart(7)} %   ${(t.t1 / t.n).toFixed(0)} → ${(t.t2 / t.n).toFixed(0)}   ${(t.s1 / t.n).toFixed(4)} → ${(t.s2 / t.n).toFixed(4)}  (n=${t.n})`,
    );
