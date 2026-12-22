// Tabla antes/después de Comprimir por nivel sobre el corpus (motor real; codec = sharp como proxy del navegador).
// Uso: node bench/tools/comprimir.mts [archivo.pdf ...]
import { readFileSync, readdirSync } from 'node:fs';
import sharp, { type Sharp } from 'sharp';
import { createCompressRunner, LEVELS, type ImageCodec, type RawCodec } from '../../src/tools/compress/engine.ts';

const enc = (img: Sharp, channels: number, quality: number, w: number, h: number) => {
    let i = img.resize(w, h);
    if (channels === 1) i = i.toColourspace('b-w');
    return i.jpeg({ quality: Math.round(quality * 100), optimiseCoding: false, progressive: false }).toBuffer({ resolveWithObject: true });
};
const codec: ImageCodec = async (jpeg, { quality, maxSide }) => {
    const m = await sharp(jpeg).metadata();
    const s = Math.min(1, maxSide / Math.max(m.width!, m.height!));
    const w = Math.round(m.width! * s),
        h = Math.round(m.height! * s);
    const o = await enc(sharp(jpeg), m.channels!, quality, w, h);
    return { bytes: new Uint8Array(o.data), width: w, height: h, channels: o.info.channels as 1 | 3 };
};
const raw: RawCodec = async ({ pixels, width, height, channels }, { quality, maxSide }) => {
    const s = Math.min(1, maxSide / Math.max(width, height));
    const w = Math.round(width * s),
        h = Math.round(height * s);
    const o = await enc(sharp(Buffer.from(pixels), { raw: { width, height, channels } }), channels, quality, w, h);
    return { bytes: new Uint8Array(o.data), width: w, height: h, channels: o.info.channels as 1 | 3 };
};
const dir = new URL('../../revision/corpus/', import.meta.url).pathname;
const files = process.argv.slice(2).length
    ? process.argv.slice(2)
    : readdirSync(dir)
          .filter((f) => f.endsWith('.pdf'))
          .map((f) => dir + f);
const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`.padStart(8);
// TARGETS=100,500 mide el tamaño objetivo (KB) en lugar de los niveles.
const variants: [string, Record<string, string>][] = process.env.TARGETS
    ? process.env.TARGETS.split(',').map((t) => [`${t} KB`, { target: t }])
    : Object.keys(LEVELS).map((l) => [l, { level: l }]);
console.log('PDF'.padEnd(28), 'original', ...variants.map(([l]) => l.padStart(18)));
for (const f of files) {
    const buf = readFileSync(f);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
    const cells: string[] = [];
    for (const [, opts] of variants) {
        const t0 = performance.now();
        try {
            const [o] = await createCompressRunner(codec, raw)(
                [{ name: 'a.pdf', type: 'application/pdf', buffer: ab.slice(0) }],
                opts,
                () => {},
            );
            if (process.env.OUTDIR)
                (await import('node:fs')).writeFileSync(
                    `${process.env.OUTDIR}/${f.split('/').pop()!.replace('.pdf', '')}-${Object.values(opts)[0]}.pdf`,
                    new Uint8Array(o.buffer),
                );
            const ms = Math.round(performance.now() - t0);
            cells.push(
                (o.notice
                    ? `${o.notice.slice(0, 9)}`
                    : `${kb(o.buffer.byteLength)} ${((o.buffer.byteLength / ab.byteLength - 1) * 100).toFixed(0)}%`
                ).padStart(14) + ` ${ms}ms`.padStart(5),
            );
        } catch (e) {
            cells.push(`error ${(e as Error).message}`.padStart(19));
        }
    }
    console.log(f.split('/').pop()!.padEnd(28), kb(ab.byteLength), ...cells);
}
