// Pruebas de los motores (sin navegador). Ejecutar con: npm test
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { mergeJs } from '../src/tools/merge/engine.ts';
import { splitJs, parseRanges } from '../src/tools/split/engine.ts';
import { imagesToPdfJs } from '../src/tools/images-to-pdf/engine.ts';
import { rotateJs, deletePagesJs, readPlan } from '../src/tools/organize/engine.ts';
import { check } from './helpers/check.mts';

async function makePdf(label: string, pages: number): Promise<ArrayBuffer> {
    const d = await PDFDocument.create();
    const f = await d.embedFont(StandardFonts.Helvetica);
    for (let i = 1; i <= pages; i++) d.addPage([300, 200]).drawText(`${label} ${i}`, { x: 20, y: 100, size: 18, font: f });
    const b = await d.save();
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
}

const PNG_1X1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const pngBuffer = () => PNG_1X1.buffer.slice(PNG_1X1.byteOffset, PNG_1X1.byteOffset + PNG_1X1.byteLength) as ArrayBuffer;

const pages = async (buf: ArrayBuffer) => (await PDFDocument.load(buf)).getPageCount();
const noop = () => {};

const A = { name: 'A.pdf', type: 'application/pdf', buffer: await makePdf('A', 2) };
const B = () => ({ name: 'B.pdf', type: 'application/pdf', buffer: undefined as unknown as ArrayBuffer });
const bBuf = await makePdf('B', 3);
const fileB = () => ({ ...B(), buffer: bBuf.slice(0) });

const merged = await mergeJs([A, fileB()], {}, noop);
check('merge 2+3 pages', await pages(merged[0].buffer), 5);

const all = await splitJs([fileB()], { mode: 'all' }, noop);
check(
    'split all: names',
    all.map((f) => f.name),
    ['B-1.pdf', 'B-2.pdf', 'B-3.pdf'],
);
check('split all: 1 page each', await Promise.all(all.map((f) => pages(f.buffer))), [1, 1, 1]);

const ranges = await splitJs([fileB()], { mode: 'ranges', ranges: '1-2, 3' }, noop);
check(
    'split ranges: names',
    ranges.map((f) => f.name),
    ['B-1-2.pdf', 'B-3.pdf'],
);
check('split ranges: pages', await Promise.all(ranges.map((f) => pages(f.buffer))), [2, 1]);

for (const bad of ['', 'abc', '0-2', '3-1', '1-9', '1,,x']) {
    let err = '';
    try {
        parseRanges(bad, 3);
    } catch (e) {
        err = (e as Error).message;
    }
    check(`parseRanges(${JSON.stringify(bad)}) rejects`, err, 'INVALID_RANGE');
}

const imgs = await imagesToPdfJs(
    [
        { name: 'a.png', type: 'image/png', buffer: pngBuffer() },
        { name: 'b.png', type: 'image/png', buffer: pngBuffer() },
    ],
    {},
    noop,
);
check('images-to-pdf 2 PNG -> 2 pages', await pages(imgs[0].buffer), 2);

// Organizar páginas (girar, quitar, reordenar)
const text = async (buf: ArrayBuffer) => {
    const d = await PDFDocument.load(buf);
    return d.getPages().map((p) => [p.getRotation().angle, Math.round(p.getWidth())]);
};
const rot = await rotateJs(
    [fileB()],
    {
        plan: JSON.stringify([
            [0, 0, 90],
            [0, 1, 0],
            [0, 2, -90],
        ]),
    },
    noop,
);
check('rotate: name', rot[0].name, 'B-rotated.pdf');
check(
    'rotate: angles (−90 → 270)',
    (await text(rot[0].buffer)).map((r) => r[0]),
    [90, 0, 270],
);
const rot2 = await rotateJs(
    [{ ...B(), buffer: rot[0].buffer }],
    {
        plan: JSON.stringify([
            [0, 0, 270],
            [0, 1, 0],
            [0, 2, 180],
        ]),
    },
    noop,
);
check(
    'rotate: adds to existing rotation',
    (await text(rot2[0].buffer)).map((r) => r[0]),
    [0, 0, 90],
);

const del = await deletePagesJs(
    [fileB()],
    {
        plan: JSON.stringify([
            [0, 0, 0],
            [0, 2, 0],
        ]),
    },
    noop,
);
check('delete pages: 3 → 2', await pages(del[0].buffer), 2);
check('delete pages: name', del[0].name, 'B-edited.pdf');

const mergedPlan = await mergeJs(
    [A, fileB()],
    {
        plan: JSON.stringify([
            [1, 2, 0],
            [0, 0, 180],
            [1, 0, 0],
        ]),
    },
    noop,
);
check('merge with plan: 3 pages in chosen order', await pages(mergedPlan[0].buffer), 3);
check(
    'merge with plan: rotation kept',
    (await text(mergedPlan[0].buffer)).map((r) => r[0]),
    [0, 180, 0],
);

for (const [label, raw, want] of [
    ['empty plan', '[]', 'NO_PAGES'],
    ['not JSON array', '{"a":1}', 'INVALID_PLAN'],
    ['rotation not multiple of 90', '[[0,0,45]]', 'INVALID_PLAN'],
    ['missing', undefined, 'INVALID_PLAN'],
] as const) {
    let err = '';
    try {
        readPlan(raw);
    } catch (e) {
        err = (e as Error).message;
    }
    check(`readPlan ${label}`, err, want);
}
let outOfRange = '';
try {
    await deletePagesJs([fileB()], { plan: JSON.stringify([[0, 7, 0]]) }, noop);
} catch (e) {
    outOfRange = (e as Error).message;
}
check('plan page out of range rejected', outOfRange, 'INVALID_PLAN');
