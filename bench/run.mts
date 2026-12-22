// Banco de pruebas de Comprimir: corpus × variantes → ratio, tiempo, fidelidad (páginas, texto, SSIM de la 1.ª página).
//   node bench/run.mts            informe
//   node bench/run.mts --save     guarda el resultado como línea base (bench/baseline.json)
//   node bench/run.mts --check    compara con la línea base y falla si algo empeora (ratio > 2 puntos, fidelidad, páginas)
// El codec de imágenes es sharp (proxy del navegador): sirve para comparar versiones del motor, no para medir bytes exactos del navegador.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { PDFDocument } from 'pdf-lib';
import { createCompressRunner } from '../src/tools/compress/engine.ts';
import { codec, jpxCodec, rawCodec } from './sharp-codecs.mts';

const root = new URL('../', import.meta.url).pathname;
const corpus = JSON.parse(readFileSync(root + 'bench/corpus.json', 'utf8')).archivos as { dir: string; file: string; caso: string }[];
const VARIANTS: [string, Record<string, string>][] = [
    ['suave', { level: 'light' }],
    ['equil.', { level: 'balanced' }],
    ['fuerte', { level: 'strong' }],
    ['200 KB', { target: '200' }],
];
const run = createCompressRunner(codec, rawCodec, jpxCodec);
const tmp = mkdtempSync(join(tmpdir(), 'bench-'));

const words = (pdf: string) => {
    try {
        return execFileSync('pdftotext', [pdf, '-'], { maxBuffer: 1 << 28 })
            .toString()
            .split(/\s+/)
            .filter(Boolean).length;
    } catch {
        return -1;
    }
};
let renders = 0;
const render = async (pdf: string) => {
    const dir = mkdtempSync(join(tmpdir(), `bench-r${++renders}-`)); // directorio nuevo: pdftoppm cambia el nombre según el nº de páginas
    execFileSync('pdftoppm', ['-f', '1', '-l', '1', '-r', '50', '-gray', '-png', pdf, join(dir, 'p')]);
    const png = join(dir, readdirSync(dir)[0]);
    return sharp(png).resize(400, 560, { fit: 'fill' }).raw().toBuffer();
};
// SSIM medio sobre ventanas 8×8 sin solape (aproximación para comparar versiones).
const ssim = (a: Buffer, b: Buffer, w = 400, h = 560) => {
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
                        p = a[i],
                        q = b[i];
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

type Row = {
    file: string;
    caso: string;
    variant: string;
    original: number;
    bytes: number;
    ratio: number;
    ms: number;
    notice: string;
    pages: number;
    pagesOk: boolean;
    wordsOk: boolean;
    ssim: number;
};
const rows: Row[] = [];
for (const c of corpus) {
    const path = `${root}revision/${c.dir}/${c.file}`;
    if (!existsSync(path)) {
        console.log(`(falta ${c.dir}/${c.file}: ver bench/fetch-corpus.sh)`);
        continue;
    }
    const buf = readFileSync(path);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
    const pages = (await PDFDocument.load(ab, { ignoreEncryption: true })).getPageCount();
    const w0 = words(path);
    const img0 = await render(path);
    for (const [variant, options] of VARIANTS) {
        const t0 = performance.now();
        const [o] = await run([{ name: c.file, type: 'application/pdf', buffer: ab.slice(0) }], options, () => {});
        const ms = Math.round(performance.now() - t0);
        const out = join(tmp, 'out.pdf');
        writeFileSync(out, new Uint8Array(o.buffer));
        const w1 = words(out);
        rows.push({
            file: c.file,
            caso: c.caso,
            variant,
            original: buf.length,
            bytes: o.buffer.byteLength,
            ratio: +(o.buffer.byteLength / buf.length).toFixed(4),
            ms,
            notice: o.notice ?? '',
            pages,
            pagesOk: (await PDFDocument.load(o.buffer)).getPageCount() === pages,
            wordsOk: w0 < 0 || Math.abs(w1 - w0) <= Math.max(2, w0 * 0.01),
            ssim: +ssim(img0, await render(out)).toFixed(4),
        });
    }
}

const kb = (n: number) => `${(n / 1024).toFixed(0)} KB`.padStart(9);
console.log('\nArchivo'.padEnd(34), 'Original'.padStart(9), ...VARIANTS.map(([v]) => v.padStart(22)));
for (const c of corpus) {
    const r = rows.filter((x) => x.file === c.file);
    if (!r.length) continue;
    console.log(
        c.file.padEnd(33),
        kb(r[0].original),
        ...r.map((x) =>
            `${x.notice ? x.notice.slice(0, 8).padEnd(8) : `${((x.ratio - 1) * 100).toFixed(0)}%`.padStart(8)} ${x.ssim.toFixed(2)} ${String(x.ms).padStart(5)}ms${x.pagesOk && x.wordsOk ? '' : ' !'}`.padStart(
                22,
            ),
        ),
    );
}
const bad = rows.filter((r) => !r.pagesOk || !r.wordsOk || r.ssim < 0.8);
console.log(
    `\n${rows.length} medidas. Columnas: variación de tamaño, SSIM 1.ª página (1 = idéntica), tiempo; "!" = cambió el nº de páginas o el texto.`,
);
if (bad.length)
    console.log(
        'FIDELIDAD:',
        bad.map((r) => `${r.file}/${r.variant} (páginas ${r.pagesOk}, texto ${r.wordsOk}, ssim ${r.ssim})`).join('; '),
    );

const base = root + 'bench/baseline.json';
const key = (r: Row) => `${r.file}|${r.variant}`;
if (process.argv.includes('--save')) {
    writeFileSync(
        base,
        JSON.stringify(
            rows.map(({ ms, ...r }) => r),
            null,
            1,
        ),
    );
    console.log('Línea base guardada.');
}
if (process.argv.includes('--check')) {
    const old = new Map((JSON.parse(readFileSync(base, 'utf8')) as Row[]).map((r) => [key(r), r]));
    const regress: string[] = [];
    for (const r of rows) {
        const o = old.get(key(r));
        if (!o) continue;
        if (r.ratio > o.ratio + 0.02)
            regress.push(`${key(r)}: ${(o.ratio * 100).toFixed(0)}% → ${(r.ratio * 100).toFixed(0)}% del original`);
        if (r.ssim < o.ssim - 0.03) regress.push(`${key(r)}: SSIM ${o.ssim} → ${r.ssim}`);
    }
    if (bad.length) regress.push('fidelidad (ver arriba)');
    console.log(regress.length ? `\nREGRESIONES:\n - ${regress.join('\n - ')}` : '\nSin regresiones frente a la línea base.');
    process.exit(regress.length ? 1 : 0);
}
