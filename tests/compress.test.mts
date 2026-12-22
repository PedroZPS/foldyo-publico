// Pruebas del motor de compresión (sin navegador; el codec de imágenes es sharp). Ejecutar con: npm test
import sharp from 'sharp';
import { PDFDocument, PDFName, PDFRawStream, StandardFonts } from 'pdf-lib';
import { readFileSync } from 'node:fs';
import { createJpxCodec } from '../src/tools/compress/jpx.ts';
import { createCompressRunner, LEVELS, unpredict, type ImageCodec, type RawCodec } from '../src/tools/compress/engine.ts';
import { measurePlacements } from '../src/tools/compress/placement.ts';
import { sideLimit } from '../src/tools/compress/recompress.ts';
import { check } from './helpers/check.mts';

const sharpCodec: ImageCodec = async (jpeg, { quality, maxSide }) => {
    const meta = await sharp(jpeg).metadata();
    const scale = Math.min(1, maxSide / Math.max(meta.width!, meta.height!));
    const w = Math.max(1, Math.round(meta.width! * scale)),
        h = Math.max(1, Math.round(meta.height! * scale));
    let img = sharp(jpeg).resize(w, h);
    if (meta.channels === 1) img = img.toColourspace('b-w');
    const out = await img.jpeg({ quality: Math.round(quality * 100) }).toBuffer({ resolveWithObject: true });
    return { bytes: new Uint8Array(out.data), width: out.info.width, height: out.info.height, channels: out.info.channels as 1 | 3 };
};
const sharpRaw: RawCodec = async ({ pixels, width, height, channels }, { quality, maxSide }) => {
    const scale = Math.min(1, maxSide / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale)),
        h = Math.max(1, Math.round(height * scale));
    let img = sharp(Buffer.from(pixels), { raw: { width, height, channels } }).resize(w, h);
    if (channels === 1) img = img.toColourspace('b-w');
    const out = await img.jpeg({ quality: Math.round(quality * 100) }).toBuffer({ resolveWithObject: true });
    return { bytes: new Uint8Array(out.data), width: w, height: h, channels: out.info.channels as 1 | 3 };
};

const ab = (b: Uint8Array) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

async function noisyJpeg(w: number, h: number, channels: 1 | 3 = 3, seed = 0) {
    const raw = Buffer.alloc(w * h * channels);
    for (let i = 0; i < raw.length; i++) raw[i] = (Math.sin(i / 991 + seed) * 60 + 128 + Math.random() * 40) & 255;
    let img = sharp(raw, { raw: { width: w, height: h, channels } });
    if (channels === 1) img = img.toColourspace('b-w');
    return await img.jpeg({ quality: 95 }).toBuffer();
}
async function pdfWithImages(jpegs: Buffer[]) {
    const d = await PDFDocument.create();
    for (const j of jpegs) {
        const img = await d.embedJpg(j);
        d.addPage([595, 400]).drawImage(img, { x: 0, y: 0, width: 595, height: 400 });
    }
    return ab(await d.save());
}
const imageProp = async (buf: ArrayBuffer, key: string) => {
    const d = await PDFDocument.load(buf);
    const v: (string | undefined)[] = [];
    for (const [, o] of d.context.enumerateIndirectObjects())
        if (o instanceof PDFRawStream && o.dict.get(PDFName.of('Subtype')) === PDFName.of('Image'))
            v.push(o.dict.get(PDFName.of(key))?.toString());
    return v;
};
const input = (name: string, buffer: ArrayBuffer) => [{ name, type: 'application/pdf', buffer }];
const imageWidths = async (buf: ArrayBuffer) => {
    const d = await PDFDocument.load(buf);
    const w: number[] = [];
    for (const [, o] of d.context.enumerateIndirectObjects())
        if (o instanceof PDFRawStream && o.dict.get(PDFName.of('Subtype')) === PDFName.of('Image'))
            w.push(Number(String(o.dict.get(PDFName.of('Width')))));
    return w;
};

const run = createCompressRunner(sharpCodec, sharpRaw);
const progress: number[] = [];

// 1) Fotos grandes en RGB: se recomprimen
const big = await pdfWithImages([await noisyJpeg(3000, 2000, 3, 1), await noisyJpeg(3000, 2000, 3, 2), await noisyJpeg(2400, 1600, 3, 3)]);
const sizes: Record<string, number> = {};
for (const level of ['light', 'balanced', 'strong'] as const) {
    const [out] = await run(input('fotos.pdf', big.slice(0)), { level }, (p) => progress.push(p));
    sizes[level] = out.buffer.byteLength;
    const reopened = await PDFDocument.load(out.buffer);
    check(`[${level}] sin aviso y nombre -compressed`, [out.notice ?? null, out.name], [null, 'fotos-compressed.pdf']);
    check(`[${level}] mantiene las 3 páginas y abre bien`, reopened.getPageCount(), 3);
    check(
        `[${level}] imágenes ≤ ${LEVELS[level].maxSide}px`,
        (await imageWidths(out.buffer)).every((w) => w <= LEVELS[level].maxSide),
        true,
    );
    check(`[${level}] pesa al menos 40 % menos`, out.buffer.byteLength < big.byteLength * 0.6, true);
}
check('fuerte ≤ equilibrado ≤ suave', sizes.strong <= sizes.balanced && sizes.balanced <= sizes.light, true);
check('el progreso llega a 1', progress.at(-1), 1);

// 2) Solo texto: nada que comprimir
const d2 = await PDFDocument.create();
const f2 = await d2.embedFont(StandardFonts.Helvetica);
d2.addPage([300, 200]).drawText('Solo texto', { x: 20, y: 100, size: 14, font: f2 });
const textOnly = ab(await d2.save());
const [r2] = await run(input('texto.pdf', textOnly), {}, () => {});
check(
    'solo texto → aviso no-images y devuelve el original',
    [r2.notice, r2.buffer.byteLength, r2.name],
    ['no-images', textOnly.byteLength, 'texto.pdf'],
);

// 3) Imagen ya minúscula: no mejora → ya optimizado
const tiny = await sharp(Buffer.alloc(16 * 16 * 3, 128), { raw: { width: 16, height: 16, channels: 3 } })
    .jpeg({ quality: 30 })
    .toBuffer();
const [r3] = await run(input('tiny.pdf', await pdfWithImages([tiny])), {}, () => {});
check('imagen minúscula (<10 000 px) → se omite (no-images)', r3.notice, 'no-images');
// Imagen mediana ya muy comprimida: no mejora → ya optimizado
const small = await sharp(Buffer.alloc(200 * 200 * 3, 128), { raw: { width: 200, height: 200, channels: 3 } })
    .jpeg({ quality: 30 })
    .toBuffer();
const [r3b] = await run(input('small.pdf', await pdfWithImages([small])), {}, () => {});
check('imagen ya comprimida → already-optimized', r3b.notice, 'already-optimized');

// 4) JPEG en gris (DeviceGray): se recomprime y sigue en gris
const grayPdf = await pdfWithImages([await noisyJpeg(2000, 1500, 1, 5)]);
const [r4] = await run(input('gris.pdf', grayPdf), {}, () => {});
check('fotos en gris → se recomprimen', [r4.notice ?? null, r4.buffer.byteLength < grayPdf.byteLength * 0.6], [null, true]);
check('gris sigue DeviceGray', await imageProp(r4.buffer, 'ColorSpace'), ['/DeviceGray']);

// 5a) Flate (PNG con predictor) de foto: pasa a JPEG
async function noisyPng(w: number, h: number, channels: 1 | 3 | 4, seed = 0) {
    const raw = Buffer.alloc(w * h * channels);
    for (let i = 0; i < raw.length; i++)
        raw[i] = channels === 4 && i % 4 === 3 ? ((i >> 2) % 200) + 20 : (Math.sin(i / 991 + seed) * 60 + 128 + Math.random() * 40) & 255;
    let img = sharp(raw, { raw: { width: w, height: h, channels } });
    if (channels === 1) img = img.toColourspace('b-w');
    return await img.png().toBuffer();
}
async function pdfWithPngs(pngs: Buffer[]) {
    const d = await PDFDocument.create();
    for (const p of pngs) {
        const img = await d.embedPng(p);
        d.addPage([595, 400]).drawImage(img, { x: 0, y: 0, width: 595, height: 400 });
    }
    return ab(await d.save());
}
const flatePdf = await pdfWithPngs([await noisyPng(1600, 1000, 3, 7)]);
const [r5] = await run(input('flate.pdf', flatePdf), { level: 'balanced' }, () => {});
check('Flate foto RGB → JPEG, mucho menor', [r5.notice ?? null, r5.buffer.byteLength < flatePdf.byteLength * 0.3], [null, true]);
check(
    'Flate → DCTDecode sin DecodeParms',
    [await imageProp(r5.buffer, 'Filter'), await imageProp(r5.buffer, 'DecodeParms')],
    [['/DCTDecode'], [undefined]],
);
// pdf-lib convierte los PNG en gris a RGB: la imagen Flate en DeviceGray se arma a mano.
const grayFlate = await (async () => {
    const w = 1200,
        h = 800,
        px = new Uint8Array(w * h).map((_, i) => (Math.sin(i / 991 + 8) * 60 + 128 + Math.random() * 40) & 255);
    const d = await PDFDocument.create();
    const ref = d.context.register(
        d.context.flateStream(px, {
            Type: 'XObject',
            Subtype: 'Image',
            Width: w,
            Height: h,
            ColorSpace: 'DeviceGray',
            BitsPerComponent: 8,
        }),
    );
    const page = d.addPage([595, 400]);
    const xo = d.context.obj({ Im0: ref });
    page.node.Resources()!.set(PDFName.of('XObject'), xo);
    page.node.addContentStream(d.context.register(d.context.flateStream('q 595 0 0 400 0 0 cm /Im0 Do Q')));
    return ab(await d.save());
})();
const [r5g] = await run(input('flate-gris.pdf', grayFlate), {}, () => {});
check('Flate gris → JPEG gris', [r5g.notice ?? null, await imageProp(r5g.buffer, 'ColorSpace')], [null, ['/DeviceGray']]);

// 5b) Flate de dibujo (pocos colores): solo se convierte de Equilibrado hacia arriba
const flat = Buffer.alloc(1200 * 800 * 3);
const tile = (x: number, y: number) => ((((x >> 3) * 73856093) ^ ((y >> 3) * 19349663)) >>> 7) % 8; // 8 colores en teselas aleatorias de 8 px
for (let i = 0; i < 1200 * 800; i++) {
    const t = tile(i % 1200, Math.floor(i / 1200));
    flat[i * 3] = t * 30;
    flat[i * 3 + 1] = 255 - t * 25;
    flat[i * 3 + 2] = (t * 90) & 255;
}
const drawing = await pdfWithPngs([
    await sharp(flat, { raw: { width: 1200, height: 800, channels: 3 } })
        .png()
        .toBuffer(),
]);
const [r5d] = await run(input('dibujo.pdf', drawing), {}, () => {});
check('Flate dibujo → no se toca (already-optimized)', r5d.notice, 'already-optimized');
// (con un codec de mentira muy eficaz: aquí solo se comprueba la decisión, no la compresión)
const stub = createCompressRunner(sharpCodec, async () => ({ bytes: new Uint8Array(100), width: 10, height: 10 }));
const [r5l] = await stub(input('dibujo.pdf', drawing), { level: 'light' }, () => {});
check('Flate dibujo en Suave → ni se intenta', r5l.notice, 'already-optimized');
const [r5b] = await stub(input('dibujo.pdf', drawing), { level: 'balanced' }, () => {});
check('Flate dibujo en Equilibrado → sí se convierte', [r5b.notice ?? null, await imageProp(r5b.buffer, 'Filter')], [null, ['/DCTDecode']]);
// Ahorro marginal (10 %): un dibujo solo se convierte si el ahorro compensa (Equilibrado 25 %, Fuerte 5 %)
const dl = await (async () => {
    const d = await PDFDocument.load(drawing);
    for (const [, o] of d.context.enumerateIndirectObjects())
        if (o instanceof PDFRawStream && o.dict.get(PDFName.of('Subtype')) === PDFName.of('Image')) return o.contents.length;
    return 0;
})();
const marginal = createCompressRunner(sharpCodec, async () => ({ bytes: new Uint8Array(Math.floor(dl * 0.9)), width: 10, height: 10 }));
const [r5m] = await marginal(input('dibujo.pdf', drawing), { level: 'balanced' }, () => {});
check('dibujo con ahorro del 10 % en Equilibrado → se deja (no compensa)', r5m.notice, 'already-optimized');
const [r5s] = await stub(input('dibujo.pdf', drawing), { level: 'strong' }, () => {});
check(
    'Flate dibujo en nivel Fuerte → sí se convierte',
    [r5s.notice ?? null, await imageProp(r5s.buffer, 'Filter')],
    [null, ['/DCTDecode']],
);

// 5c) PNG con transparencia: la imagen se recomprime y la máscara SMask se conserva intacta
const alphaPdf = await pdfWithPngs([await noisyPng(1600, 1000, 4, 9)]);
const [r5a] = await run(input('alfa.pdf', alphaPdf), {}, () => {});
const hasSmask = async (b: ArrayBuffer) => {
    const d = await PDFDocument.load(b);
    let n = 0;
    for (const [, o] of d.context.enumerateIndirectObjects()) if (o instanceof PDFRawStream && o.dict.has(PDFName.of('SMask'))) n++;
    return n;
};
check(
    'imagen con SMask → recomprimida y SMask conservada',
    [r5a.notice ?? null, await hasSmask(r5a.buffer), r5a.buffer.byteLength < alphaPdf.byteLength * 0.5],
    [null, 1, true],
);
// Con el codificador del navegador (siempre devuelve color) la máscara no puede tocarse: sería una máscara RGB y los visores la rechazan.
const browserLikeRaw: RawCodec = async (img, o) => ({ ...(await sharpRaw(img, o)), channels: 3 });
const brun = createCompressRunner(sharpCodec, browserLikeRaw);
const maskInfo = async (b: ArrayBuffer) => {
    const d = await PDFDocument.load(b);
    const out: string[] = [];
    for (const [, o] of d.context.enumerateIndirectObjects())
        if (
            o instanceof PDFRawStream &&
            o.dict.get(PDFName.of('Subtype')) === PDFName.of('Image') &&
            !o.dict.has(PDFName.of('SMask')) &&
            o.dict.get(PDFName.of('ColorSpace')) === PDFName.of('DeviceGray')
        )
            out.push(String(o.dict.get(PDFName.of('Filter'))) + String(o.dict.get(PDFName.of('ColorSpace'))));
    return out;
};
for (const level of ['balanced', 'strong']) {
    const [rm] = await brun(input('alfa.pdf', alphaPdf), { level }, () => {});
    check(
        `máscara SMask intacta en ${level} (gris y sin pérdida, aunque el codificador devuelva color)`,
        [await maskInfo(alphaPdf), await maskInfo(rm.buffer)].map((m) => m.join()).filter((v, k, a) => v === a[0]).length,
        2,
    );
}

// 5d) Predictores PNG: round-trip con los 5 filtros
{
    const w = 7,
        h = 5,
        ch = 3,
        row = w * ch;
    const img = new Uint8Array(row * h).map((_, i) => (i * 37 + (i >> 3) * 11) & 255);
    const enc = new Uint8Array((row + 1) * h);
    for (let y = 0; y < h; y++) {
        const type = y % 5;
        enc[y * (row + 1)] = type;
        for (let x = 0; x < row; x++) {
            const a = x >= ch ? img[y * row + x - ch] : 0,
                b = y ? img[(y - 1) * row + x] : 0,
                c = y && x >= ch ? img[(y - 1) * row + x - ch] : 0;
            const p = a + b - c,
                pa = Math.abs(p - a),
                pb = Math.abs(p - b),
                pc = Math.abs(p - c);
            const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][type];
            enc[y * (row + 1) + 1 + x] = (img[y * row + x] - pred) & 255;
        }
    }
    check('unpredict deshace los filtros PNG 0-4', Array.from(unpredict(enc, 15, w, h, ch)!), Array.from(img));
    check('unpredict rechaza TIFF y longitudes raras', [unpredict(enc, 2, w, h, ch), unpredict(enc.slice(1), 15, w, h, ch)], [null, null]);
}

// 5) PDF corrupto: debe fallar con error, no colgarse
let err = '';
try {
    await run(input('malo.pdf', new TextEncoder().encode('esto no es un pdf').buffer as ArrayBuffer), {}, () => {});
} catch (e) {
    err = (e as Error).message;
}
check('PDF inválido lanza error', err.length > 0, true);

// 6) Un codec que falla deja la imagen intacta
const failing = createCompressRunner(async () => {
    throw new Error('boom');
});
const [r6] = await failing(input('f.pdf', big.slice(0)), {}, () => {});
check('si el codec falla → already-optimized', r6.notice, 'already-optimized');

// 6b) JPEG2000: pdf.js (openjpeg wasm) decodifica y sharp codifica; el resto de la página queda igual
{
    const pdfjsRoot = new URL('../node_modules/pdfjs-dist/', import.meta.url).pathname;
    const nodeJpx = createJpxCodec(
        async () => ({
            pdfjs: (await import('pdfjs-dist/legacy/build/pdf.mjs')) as never,
            docOptions: { wasmUrl: pdfjsRoot + 'wasm/', isEvalSupported: false, verbosity: 0, canvasMaxAreaInBytes: 2 ** 30 },
        }),
        async (img, { quality }) => {
            const ch = img.kind === 3 ? 4 : 3;
            const o = await sharp(Buffer.from(img.data!.buffer, img.data!.byteOffset, img.data!.byteLength), {
                raw: { width: img.width, height: img.height, channels: ch },
            })
                .removeAlpha()
                .jpeg({ quality: Math.round(quality * 100) })
                .toBuffer({ resolveWithObject: true });
            return { bytes: new Uint8Array(o.data), width: img.width, height: img.height };
        },
    );
    const jp2 = new Uint8Array(readFileSync(new URL('./fixtures/photo.jp2', import.meta.url)));
    const mk = async (extra: Record<string, unknown> = {}) => {
        const d = await PDFDocument.create();
        const ref = d.context.register(
            PDFRawStream.of(
                d.context.obj({
                    Type: 'XObject',
                    Subtype: 'Image',
                    Width: 800,
                    Height: 560,
                    ColorSpace: 'DeviceRGB',
                    BitsPerComponent: 8,
                    Filter: 'JPXDecode',
                    Length: jp2.length,
                    ...extra,
                }),
                jp2,
            ),
        );
        const page = d.addPage([595, 420]);
        page.node.Resources()!.set(PDFName.of('XObject'), d.context.obj({ Im0: ref }));
        page.node.addContentStream(d.context.register(d.context.flateStream('q 595 0 0 420 0 0 cm /Im0 Do Q')));
        return ab(await d.save());
    };
    const jpxPdf = await mk();
    const jrun = createCompressRunner(sharpCodec, sharpRaw, nodeJpx);
    const [j1] = await jrun(input('jpx.pdf', jpxPdf), { level: 'strong' }, () => {});
    check('JPEG2000 → JPEG, menor y sin aviso', [j1.notice ?? null, j1.buffer.byteLength < jpxPdf.byteLength * 0.8], [null, true]);
    check(
        'JPEG2000 → DCTDecode, mismas páginas',
        [await imageProp(j1.buffer, 'Filter'), (await PDFDocument.load(j1.buffer)).getPageCount()],
        [['/DCTDecode'], 1],
    );
    const [j2] = await run(input('jpx.pdf', jpxPdf), { level: 'strong' }, () => {});
    check('sin codec JPEG2000 → se omite (no-images)', j2.notice, 'no-images');
    const [j3] = await jrun(input('jpx.pdf', await mk({ SMaskInData: 1 })), { level: 'strong' }, () => {});
    check('JPEG2000 con transparencia interna → se omite', j3.notice, 'no-images');
}

// 7) Tamaño objetivo
{
    const kb = (n: number) => n * 1024;
    const [t1] = await run(input('t.pdf', big.slice(0)), { target: 400 }, () => {});
    check(
        'objetivo 400 KB → se cumple y no se pasa de largo (> 40 % del objetivo)',
        [t1.notice ?? null, t1.buffer.byteLength <= kb(400), t1.buffer.byteLength > kb(160)],
        [null, true, true],
    );
    check('objetivo 400 KB → PDF válido con 3 páginas', (await PDFDocument.load(t1.buffer)).getPageCount(), 3);
    const [t2] = await run(input('t.pdf', big.slice(0)), { target: 1 }, () => {});
    check(
        'objetivo imposible (1 KB) → devuelve lo más pequeño con aviso',
        [t2.notice, t2.buffer.byteLength < big.byteLength * 0.2],
        ['target-not-reached', true],
    );
    const [t3] = await run(input('t.pdf', big.slice(0)), { target: 999999 }, () => {});
    check('el original ya cabe → ya optimizado, sin tocar', [t3.notice, t3.buffer.byteLength], ['already-optimized', big.byteLength]);
    const [t4] = await run(input('texto.pdf', textOnly), { target: 0.01 }, () => {});
    check('objetivo en PDF sin imágenes → no-images', t4.notice, 'no-images');
}

// 8) Resolución real (ppi): se reduce lo que sobra según el tamaño al que se dibuja cada imagen
{
    const jpg = await noisyJpeg(1200, 800);
    const draw = async (draws: { w: number; h: number }[]) => {
        const d = await PDFDocument.create();
        const img = await d.embedJpg(jpg);
        const page = d.addPage([595, 842]);
        for (const { w, h } of draws) page.drawImage(img, { x: 10, y: 10, width: w, height: h });
        return ab(await d.save());
    };
    const small = await draw([{ w: 120, h: 80 }]); // 720 ppi: le sobra casi todo
    const m = measurePlacements(await PDFDocument.load(small));
    const [only] = [...m.values()];
    check('medidor: tamaño de dibujo en puntos', [Math.round(only.widthPt), Math.round(only.heightPt)], [120, 80]);
    const twice = measurePlacements(
        await PDFDocument.load(
            await draw([
                { w: 120, h: 80 },
                { w: 300, h: 200 },
            ]),
        ),
    );
    check('medidor: usada dos veces, gana el tamaño mayor', [Math.round([...twice.values()][0].widthPt)], [300]);

    const [r1] = await run(input('p.pdf', small), { level: 'balanced' }, () => {});
    const [w1] = await imageWidths(r1.buffer);
    check('balanced: imagen a 720 ppi baja a ~140 ppi (≈233 px de ancho), no a 1200', w1 >= 228 && w1 <= 240, true);
    const [r2] = await run(input('p.pdf', small), { level: 'light' }, () => {});
    const [w2] = await imageWidths(r2.buffer);
    check('light: baja a ~220 ppi (≈367 px de ancho)', w2 >= 360 && w2 <= 375, true);

    const exact = await draw([{ w: 620, h: 413 }]); // ≈ 139 ppi: ya está por debajo del objetivo de 140
    const [r3] = await run(input('e.pdf', exact), { level: 'balanced' }, () => {});
    const [w3] = await imageWidths(r3.buffer);
    check('imagen que ya está a ≈139 ppi no se reduce de tamaño en píxeles', w3, 1200);

    check(
        'sideLimit: sin medida, manda el tope del nivel',
        sideLimit({ quality: 0.7, maxSide: 1600, ppi: 150, drawingGain: 0 }, 3000, 2000),
        1600,
    );
    check(
        'sideLimit: nunca por debajo de 32 px',
        sideLimit({ quality: 0.7, maxSide: 1600, ppi: 150, drawingGain: 0 }, 3000, 2000, { widthPt: 1, heightPt: 1 }),
        32,
    );
    check(
        'sideLimit: no amplía (tope del nivel)',
        sideLimit({ quality: 0.7, maxSide: 1000, ppi: 150, drawingGain: 0 }, 3000, 2000, { widthPt: 2000, heightPt: 1000 }),
        1000,
    );
}

// 9) Estructura: objetos huérfanos y XMP (salvo PDF/A)
{
    const jpg = await noisyJpeg(1200, 800);
    const build = async (xmp?: string) => {
        const d = await PDFDocument.create();
        const img = await d.embedJpg(jpg);
        d.addPage([595, 842]).drawImage(img, { x: 10, y: 10, width: 300, height: 200 });
        d.context.register(
            d.context.stream(
                new Uint8Array(30000).map((_, i) => (i * 7919) & 255),
                { Type: 'Huerfano' },
            ),
        ); // nadie lo referencia
        if (xmp)
            d.catalog.set(
                PDFName.of('Metadata'),
                d.context.register(d.context.stream(new TextEncoder().encode(xmp), { Type: 'Metadata', Subtype: 'XML' })),
            );
        return ab(await d.save());
    };
    const count = async (b: ArrayBuffer, pred: (o: PDFRawStream) => boolean) => {
        const d = await PDFDocument.load(b);
        let n = 0;
        for (const [, o] of d.context.enumerateIndirectObjects()) if (o instanceof PDFRawStream && pred(o)) n++;
        return n;
    };
    const orphan = (o: PDFRawStream) => o.dict.get(PDFName.of('Type')) === PDFName.of('Huerfano');
    const meta = (o: PDFRawStream) => o.dict.get(PDFName.of('Type')) === PDFName.of('Metadata');
    const plain = await build('<x:xmpmeta><rdf:Description dc:title="demo"/></x:xmpmeta>');
    const [e1] = await run(input('e.pdf', plain), { level: 'balanced' }, () => {});
    check('estructura: el objeto huérfano se elimina', [await count(plain, orphan), await count(e1.buffer, orphan)], [1, 0]);
    check('estructura: el XMP de un PDF normal se elimina', [await count(plain, meta), await count(e1.buffer, meta)], [1, 0]);
    const pdfa = await build('<x:xmpmeta><rdf:Description pdfaid:part="1" pdfaid:conformance="B"/></x:xmpmeta>');
    const [e2] = await run(input('a.pdf', pdfa), { level: 'balanced' }, () => {});
    check('estructura: el XMP de un PDF/A se conserva', await count(e2.buffer, meta), 1);
    // XMP incrustado en una imagen: se descarta al recomprimirla (describía la original)
    const withImgMeta = await (async () => {
        const d = await PDFDocument.load(await build());
        for (const [, o] of d.context.enumerateIndirectObjects())
            if (o instanceof PDFRawStream && o.dict.get(PDFName.of('Subtype')) === PDFName.of('Image'))
                o.dict.set(
                    PDFName.of('Metadata'),
                    d.context.register(
                        d.context.stream(new TextEncoder().encode('<x:xmpmeta>imagen</x:xmpmeta>'), { Type: 'Metadata', Subtype: 'XML' }),
                    ),
                );
        return ab(await d.save());
    })();
    const [e3] = await run(input('i.pdf', withImgMeta), { level: 'balanced' }, () => {});
    check(
        'estructura: el XMP de una imagen recomprimida se elimina',
        [await count(withImgMeta, meta), await count(e3.buffer, meta)],
        [1, 0],
    );
    check(
        'estructura: el PDF sigue válido con su imagen y su página',
        [(await PDFDocument.load(e1.buffer)).getPageCount(), (await imageWidths(e1.buffer)).length],
        [1, 1],
    );
}
