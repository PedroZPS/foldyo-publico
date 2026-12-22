import type { InputFile, OutputFile, ToolOptions, ToolRunner } from '../../core/types';
import type { OcrEngine, OcrLine } from './ocr';

/**
 * PDF → .docx, todo en local. pdf.js extrae texto (con posiciones y fuentes) e imágenes; `docx` genera el archivo.
 * Páginas sin texto (escaneos) se reconocen con OCR si hay un motor disponible.
 * Heurísticas y límites conocidos: una sola pasada (una columna de texto, tablas por huecos
 * horizontales, encabezados por tamaño/negrita, imágenes en línea sin ajuste de texto alrededor).
 * Las librerías y la plataforma (codificador de imágenes, OCR) se inyectan para poder probarlo en Node.
 */
export interface Libs {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pdfjs: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    docx: any;
    /** Opciones extra para pdf.js getDocument (p. ej. standardFontDataUrl en Node, para dibujar fuentes estándar no incrustadas). */
    docOptions?: Record<string, unknown>;
}
export type LibLoader = () => Promise<Libs>;

export interface RawImage {
    data: Uint8Array | Uint8ClampedArray;
    width: number;
    height: number;
    /** 1 = gris, 3 = RGB, 4 = RGBA */
    channels: 1 | 3 | 4;
}
export interface Platform {
    /** Codifica píxeles a JPEG o PNG. */
    encodeImage(img: RawImage, format: 'jpeg' | 'png'): Promise<Uint8Array>;
    /** Convierte un ImageBitmap (que pdf.js puede entregar en lugar de píxeles) a píxeles RGBA. */
    bitmapToRaw?(bitmap: unknown, width: number, height: number): Promise<RawImage>;
    /** Dibuja una página de pdf.js como imagen a la escala dada (para OCR de páginas con texto ilegible). */
    renderPage?(page: unknown, scale: number): Promise<RawImage>;
    /** Crea el motor de OCR para un idioma (p. ej. 'spa'). Si falta, los escaneos dan NO_TEXT. */
    createOcr?(lang: string): Promise<OcrEngine>;
}

interface Item {
    s: string;
    x: number;
    y: number;
    w: number;
    size: number;
    bold: boolean;
    italic: boolean;
    family: string;
    /** Identificador interno de la fuente en pdf.js (sirve para distinguir fuente de título y de cuerpo). */
    font: string;
    /** Color del texto en hexadecimal sin '#', o ausente si es negro. */
    color?: string;
    /** Fuente real del PDF si Word la tiene de serie ("Calibri"); si no, se usa la familia genérica. */
    face?: string;
    /** Fondo de color detrás del trozo (rectángulo relleno pequeño, p. ej. una etiqueta "CAUTION" en blanco sobre negro). */
    bg?: string;
}
interface Run {
    text: string;
    bold: boolean;
    italic: boolean;
    size: number;
    family: string;
    color?: string;
    face?: string;
    bg?: string;
    /** Salto de línea manual antes del texto (modo "conservar líneas"). */
    br?: boolean;
}
interface Line {
    y: number;
    size: number;
    items: Item[];
    left: number;
    right: number;
    text: string;
    /** Solo en páginas a dos columnas: 0 = ancho completo, 1 = izquierda, 2 = derecha; y orden de lectura. */
    col?: 0 | 1 | 2;
    ord?: number;
}
/** Posición de una imagen en la página, en puntos PDF (origen abajo a la izquierda). */
interface Placement {
    x: number;
    y: number;
    w: number;
    h: number;
    id: string;
    common: boolean;
    inline?: unknown;
}
/** Rectángulo relleno de la página (fondo de celda, banda de color), en puntos PDF. */
interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
    color: string;
}
/** Línea horizontal (filete) de la página: trazo de un solo segmento o rectángulo muy fino. */
interface Rule {
    x: number;
    y: number;
    w: number;
    color: string;
    /** Grosor en puntos. */
    width: number;
}
/** Segmento recto horizontal o vertical de cualquier longitud (bordes de casillas y recuadros de formularios). */
interface Seg {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    color: string;
    width: number;
}
interface PageData {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    page: any;
    rects: Rect[];
    rules: Rule[];
    segs: Seg[];
    curves: number;
    /** Líneas e imágenes de cabecera y pie que se repiten en el documento (van a la cabecera y al pie de Word). */
    header: Line[];
    footer: Line[];
    headerImages: Placement[];
    footerImages: Placement[];
    width: number;
    height: number;
    lines: Line[];
    images: Placement[];
    ocr: boolean;
    /** Calle central entre dos columnas de texto (puntos PDF), si la página la tiene. */
    gutter?: { l: number; r: number };
}

const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const BULLET_RE = /^([•·▪◦‣●○■\-–—*])\s+/;
/** Título numerado: "1 Introduction", "3.2.1 Scaled Dot-Product Attention". */
const NUM_HEAD_RE = /^\d+(\.\d+){0,3}\.?\s+\p{Lu}/u;
/** Línea de índice: texto, al menos 4 puntos (sueltos o seguidos) y un número de página (arábigo o romano) al final. */
const TOC_RE = /^(.*?\S)\s*(?:\.\s*){4,}\s*(\d{1,4}|[ivxlcdm]{1,6})$/i;
const MAX_IMAGES = 120;
/** Escala para dibujar una página con texto ilegible antes del OCR (≈ 180 ppp). */
const OCR_RENDER_SCALE = 2.5;
const MAX_IMAGE_PIXELS = 40_000_000;
const MIN_IMAGE_PT = 12; // ignorar imágenes más pequeñas (viñetas, filetes…)

const median = (nums: number[]) => {
    const a = [...nums].sort((x, y) => x - y);
    return a.length ? a[Math.floor(a.length / 2)] : 0;
};
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type M = [number, number, number, number, number, number];
/** Producto de matrices PDF (convención de vectores fila): a × b. */
const mul = (a: M, b: M): M => [
    a[0] * b[0] + a[1] * b[2],
    a[0] * b[1] + a[1] * b[3],
    a[2] * b[0] + a[3] * b[2],
    a[2] * b[1] + a[3] * b[3],
    a[4] * b[0] + a[5] * b[2] + b[4],
    a[4] * b[1] + a[5] * b[3] + b[5],
];

/** Matriz sin giro o girada un cuarto de vuelta (90°/270°): lo alineado con los ejes sigue alineado (páginas con /Rotate). */
const quarterTurn = (m: M) => (Math.abs(m[1]) < 1e-3 && Math.abs(m[2]) < 1e-3) || (Math.abs(m[0]) < 1e-3 && Math.abs(m[3]) < 1e-3);
/** Aplica la matriz a un punto. */
const apply = (m: M, x: number, y: number): [number, number] => [x * m[0] + y * m[2] + m[4], x * m[1] + y * m[3] + m[5]];

/** Estilo de una fuente a partir de su nombre PostScript ("ABCDEF+NimbusRomNo9L-Medi"). Sin nombre devuelve todo en falso. */
export function classifyFont(rawName: string | undefined): { bold: boolean; italic: boolean; mono: boolean; serif: boolean } {
    const n = (rawName ?? '').replace(/^[A-Z]{6}\+/, '');
    // Sufijos abreviados de Adobe/Linotype: -Bd, -BdIt, -BdOu (negrita), -Blk, -BlkCn (negra).
    const bold = /bold|black|blk|heavy|semibold|demi|medi(um)?$|[-_,]med\b|bd\b|[-_,]bd|^cmbx|^cmb/i.test(n) && !/book$/i.test(n);
    const italic = /ital|obli|slant|[-_,]it\b|^cmti|^cmmi|^cmsl/i.test(n) || /(?<=[a-z\-_,])It$/.test(n);
    const mono = /courier|mono|^cmtt|consolas|typewriter|lucidaconsole/i.test(n);
    const serif =
        !mono &&
        !/sans|arial|helvet|calibri|verdana|tahoma|gothic|segoe|myriad/i.test(n) &&
        /times|nimbusrom|roman|garamond|georgia|serif|^cm(r|b|ti|mi|sy|ex)|palatino|bookman|minion|century|cambria|antiqua|charter|utopia|baskerville|didot|caslon|libertin/i.test(
            n,
        );
    return { bold, italic, mono, serif };
}

/**
 * ¿Es ilegible el texto de una página? Pasa cuando la fuente no dice qué letra es cada glifo (sin ToUnicode): en pantalla se ve bien,
 * pero el texto que se extrae (o se copia) son símbolos sueltos. Medido en el corpus: las páginas normales tienen ≥ 0,8 de letras y
 * cifras (sin contar los puntos de los índices) y las ilegibles ~0,04.
 */
export function isGarbled(text: string): boolean {
    const cs = [...text.replace(/[\s.·…]/g, '')];
    if (cs.length < 200) return false;
    return cs.filter((c) => /[\p{L}\p{N}]/u.test(c)).length / cs.length < 0.5;
}

/** Quita caracteres que XML 1.0 no admite (controles, U+FFFE/FFFF, sustitutos sueltos): un solo carácter así invalida todo el .docx. */
export function xmlSafe(text: string): string {
    return text.replace(
        /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g,
        '',
    );
}

/**
 * Nombre de la fuente de Word equivalente a la del PDF ("ABCDEF+Calibri-Bold" → "Calibri"). Solo las que Word trae de serie
 * (o equivalentes métricos libres: Carlito → Calibri); de las demás devuelve undefined y se usa la familia genérica.
 */
export function wordFont(rawName: string | undefined): string | undefined {
    const n = (rawName ?? '')
        .replace(/^[A-Z]{6}\+/, '')
        .replace(/[\s_]/g, '')
        .toLowerCase();
    const table: [RegExp, string][] = [
        [/^arialnarrow/, 'Arial Narrow'],
        [/^arialblack/, 'Arial Black'],
        // Variantes estrechas de Helvetica/Arial ("-Cn", "Condensed", "Narrow") → Arial Narrow.
        [/^(arial|helvetica|liberationsans|nimbussans)[\w-]*?(cn|cond|narrow)/, 'Arial Narrow'],
        [/^franklingothic/, 'Franklin Gothic Medium'],
        [/^(arial|helvetica|liberationsans|nimbussans|arimo)/, 'Arial'],
        [/^(timesnewroman|times|liberationserif|nimbusroman|tinos)/, 'Times New Roman'],
        [/^(couriernew|courier|liberationmono|nimbusmono|cousine)/, 'Courier New'],
        [/^(calibri|carlito)/, 'Calibri'],
        [/^(cambria|caladea)/, 'Cambria'],
        [/^verdana/, 'Verdana'],
        [/^tahoma/, 'Tahoma'],
        [/^georgia/, 'Georgia'],
        [/^trebuchet/, 'Trebuchet MS'],
        [/^segoeui/, 'Segoe UI'],
        [/^consolas/, 'Consolas'],
        [/^garamond/, 'Garamond'],
        [/^palatino/, 'Palatino Linotype'],
        [/^bookantiqua/, 'Book Antiqua'],
        [/^centuryschoolbook/, 'Century Schoolbook'],
        [/^lucidaconsole/, 'Lucida Console'],
        [/^impact/, 'Impact'],
        [/^comicsans/, 'Comic Sans MS'],
    ];
    return table.find(([re]) => re.test(n))?.[1];
}

function fontName(family: string, face?: string): string {
    if (face) return face;
    if (/mono/i.test(family)) return 'Courier New';
    if (/serif/i.test(family) && !/sans/i.test(family)) return 'Times New Roman';
    return 'Arial';
}

/** Une los trozos de una línea con los espacios que correspondan según los huecos. */
function lineText(items: Item[]): string {
    let out = '';
    for (let i = 0; i < items.length; i++) {
        const it = items[i];
        if (i > 0) {
            const prev = items[i - 1];
            const gap = it.x - (prev.x + prev.w);
            if (gap > it.size * 0.15 && !/\s$/.test(out) && !/^\s/.test(it.s)) out += ' ';
        }
        out += it.s;
    }
    return out.replace(/\s+/g, ' ').trim();
}

function toRuns(items: Item[]): Run[] {
    const runs: Run[] = [];
    items.forEach((it, i) => {
        let text = it.s;
        if (i > 0) {
            const prev = items[i - 1];
            const gap = it.x - (prev.x + prev.w);
            if (gap > it.size * 0.15 && !/\s$/.test(runs.at(-1)?.text ?? '') && !/^\s/.test(text)) text = ' ' + text;
        }
        const last = runs.at(-1);
        if (
            last &&
            last.bold === it.bold &&
            last.italic === it.italic &&
            Math.abs(last.size - it.size) < 0.6 &&
            last.family === it.family &&
            last.color === it.color &&
            last.face === it.face &&
            last.bg === it.bg
        ) {
            last.text += text;
        } else
            runs.push({
                text,
                bold: it.bold,
                italic: it.italic,
                size: it.size,
                family: it.family,
                color: it.color,
                face: it.face,
                bg: it.bg,
            });
    });
    return runs.map((r) => ({ ...r, text: r.text.replace(/\s+/g, ' ') }));
}

/** Parte la línea en celdas cuando hay huecos horizontales grandes (columnas de una tabla). */
function splitCells(line: Line, gapFactor = 3): Item[][] {
    const cells: Item[][] = [[line.items[0]]];
    for (let i = 1; i < line.items.length; i++) {
        const prev = line.items[i - 1];
        const gap = line.items[i].x - (prev.x + prev.w);
        if (gap >= line.size * gapFactor) cells.push([line.items[i]]);
        else cells.at(-1)!.push(line.items[i]);
    }
    return cells;
}

/** Texto girado (más vertical que horizontal) dentro del 8 % lateral de la página. */
function isMarginStamp(t: number[], pageWidth: number): boolean {
    const vertical = Math.abs(t[1]) > Math.abs(t[0]);
    return vertical && (t[4] < pageWidth * 0.08 || t[4] > pageWidth * 0.92);
}

const WORD_RE = /^\p{L}[\p{L}'’-]*\p{L}$/u;
interface Vocab {
    whole: Set<string>;
    hyphenated: Set<string>;
}
/** Palabras que aparecen enteras en el documento (sueltas o con guion), para decidir qué hacer con los guiones de fin de línea. */
function buildVocab(pages: { lines: { text: string }[] }[]): Vocab {
    const whole = new Set<string>(),
        hyphenated = new Set<string>();
    for (const p of pages) {
        let skipFirst = false; // el primer trozo tras un guion de fin de línea es un fragmento, no una palabra
        for (const l of p.lines) {
            const tokens = l.text.split(/\s+/).filter(Boolean);
            const endsHyphen = /\p{L}-$/u.test(l.text);
            tokens.forEach((raw, i) => {
                if ((i === 0 && skipFirst) || (i === tokens.length - 1 && endsHyphen)) return;
                const w = raw.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '').toLowerCase();
                if (WORD_RE.test(w)) (w.includes('-') ? hyphenated : whole).add(w);
            });
            skipFirst = endsHyphen;
        }
    }
    return { whole, hyphenated };
}
const MIN_PART = 4; // partes más cortas ("in-", "re-") se unen casi siempre: no se arriesga
/**
 * Un guion a final de línea puede ser de partición ("recur-" + "rent" → "recurrent") o parte de la palabra
 * ("English-" + "to-German"). 'join' quita el guion; 'keep' lo conserva sin espacio. Pistas, en orden:
 * continuación ya compuesta → conservar; la palabra unida existe en el documento → unir; la compuesta existe → conservar;
 * ambas mitades existen sueltas y la unida no → conservar; si no, se asume partición.
 */
function hyphenAction(prevText: string, nextText: string, v: Vocab): 'join' | 'keep' | 'space' {
    const pre = /([\p{L}]+)-$/u.exec(prevText)?.[1]?.toLowerCase();
    const sufRaw = /^([\p{L}]+(?:-[\p{L}]+)*)/u.exec(nextText)?.[1];
    if (!pre || !sufRaw) return 'space';
    if (sufRaw.includes('-')) return 'keep';
    const suf = sufRaw.toLowerCase();
    if (v.whole.has(pre + suf)) return 'join';
    if (v.hyphenated.has(`${pre}-${suf}`)) return 'keep';
    if (pre.length >= MIN_PART && suf.length >= MIN_PART && v.whole.has(pre) && v.whole.has(suf)) return 'keep';
    return 'join';
}

/** ¿Pertenece el trozo a la línea? Los superíndices/subíndices (más pequeños y desplazados) cuentan como la misma línea. */
function sameLine(ln: Line, it: Item): boolean {
    const dy = Math.abs(ln.y - it.y);
    if (dy < Math.max(2, Math.min(it.size, ln.size) * 0.45)) return true;
    const big = Math.max(it.size, ln.size),
        small = Math.min(it.size, ln.size);
    return small < big * 0.8 && dy <= big * 0.5;
}

/**
 * Busca la calle vertical entre dos columnas de texto: una franja central que casi ningún trozo de texto cruza.
 * Se exige texto largo a ambos lados (así una tabla de celdas cortas no se lee por columnas).
 */
export function detectGutter(items: Item[], pageWidth: number): { l: number; r: number } | null {
    if (items.length < 30) return null;
    const n = Math.ceil(pageWidth) + 2;
    const cov = new Int32Array(n);
    for (const it of items) {
        const a = Math.max(0, Math.floor(it.x)),
            b = Math.min(n - 1, Math.ceil(it.x + it.w));
        for (let i = a; i <= b; i++) cov[i]++;
    }
    const thresh = Math.max(1, Math.floor(Math.max(...cov) * 0.3));
    const lo = Math.floor(pageWidth * 0.3),
        hi = Math.ceil(pageWidth * 0.7);
    let best: { l: number; r: number } | null = null;
    for (let i = lo; i <= hi;) {
        if (cov[i] > thresh) {
            i++;
            continue;
        }
        let j = i;
        while (j + 1 <= hi && cov[j + 1] <= thresh) j++;
        if (j - i + 1 >= 8 && (!best || j - i > best.r - best.l)) best = { l: i, r: j };
        i = j + 1;
    }
    if (!best) return null;
    const g = best,
        tol = 2;
    const left = items.filter((it) => it.x + it.w <= g.l + tol);
    const right = items.filter((it) => it.x >= g.r - tol);
    const cross = items.length - left.length - right.length;
    const longLines = (a: Item[]) => a.filter((it) => it.s.length >= 25).length;
    if (left.length < 12 || right.length < 12 || cross > items.length * 0.25 || longLines(left) < 10 || longLines(right) < 10) return null;
    return g;
}

/** Líneas en orden de lectura de una página a dos columnas: por franjas, columna izquierda y luego derecha; el ancho completo corta la franja. */
function layoutColumns(items: Item[], g: { l: number; r: number }): Line[] {
    const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
    const out: Line[] = [];
    let L: Item[] = [],
        R: Item[] = [],
        S: Item[] = [];
    let ord = 0;
    const emit = (its: Item[], col: 0 | 1 | 2) => {
        if (!its.length) return;
        for (const ln of groupLines(its)) {
            ln.col = col;
            ln.ord = ord++;
            out.push(ln);
        }
    };
    const flushCols = () => {
        emit(L, 1);
        emit(R, 2);
        L = [];
        R = [];
    };
    const flushSpan = () => {
        emit(S, 0);
        S = [];
    };
    for (const it of sorted) {
        // Izquierda: empieza antes de la calle y no llega a la columna derecha (puede invadir algo la calle, p. ej. una línea justificada
        // larga); derecha: empieza pasada la mitad de la calle; ancho completo: cruza de una columna a la otra.
        const k = it.x >= (g.l + g.r) / 2 ? 2 : it.x + it.w <= g.r + 2 ? 1 : 0;
        if (k === 0) {
            flushCols();
            S.push(it);
        } else {
            flushSpan();
            (k === 1 ? L : R).push(it);
        }
    }
    flushCols();
    flushSpan();
    return out;
}

function groupLines(items: Item[]): Line[] {
    const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
    const lines: Line[] = [];
    for (const it of sorted) {
        const l = lines.find((ln) => sameLine(ln, it));
        if (l) {
            l.items.push(it);
            l.size = Math.max(l.size, it.size);
        } else lines.push({ y: it.y, size: it.size, items: [it], left: 0, right: 0, text: '' });
    }
    return finishLines(lines);
}

function finishLines(lines: Line[]): Line[] {
    for (const l of lines) {
        l.items.sort((a, b) => a.x - b.x);
        l.size = Math.max(...l.items.map((i) => i.size));
        l.left = l.items[0].x;
        const last = l.items.at(-1)!;
        l.right = last.x + last.w;
        l.text = lineText(l.items);
    }
    return lines.filter((l) => l.text.length > 0).sort((a, b) => b.y - a.y);
}

/** Posiciones de las imágenes de una página, siguiendo la pila de transformaciones del operador de pdf.js. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function imagePlacements(pdfjs: any, ops: any, base: M): Placement[] {
    const OPS = pdfjs.OPS;
    const out: Placement[] = [];
    let ctm: M = [...base] as M;
    const stack: M[] = [];
    for (let i = 0; i < ops.fnArray.length; i++) {
        const fn = ops.fnArray[i];
        const args = ops.argsArray[i];
        if (fn === OPS.save) stack.push([...ctm] as M);
        else if (fn === OPS.restore) ctm = stack.pop() ?? ctm;
        else if (fn === OPS.transform) ctm = mul(args as M, ctm);
        else if (fn === OPS.paintFormXObjectBegin) {
            stack.push([...ctm] as M);
            if (args?.[0]) ctm = mul(args[0] as M, ctm);
        } else if (fn === OPS.paintFormXObjectEnd) ctm = stack.pop() ?? ctm;
        else if (fn === OPS.paintImageXObject || fn === OPS.paintInlineImageXObject) {
            // Solo imágenes sin giro (b = c = 0). El cuadrado unidad (0,0)-(1,1) se transforma con la CTM.
            if (!quarterTurn(ctm)) continue;
            const [ax, ay] = apply(ctm, 0, 0),
                [bx, by] = apply(ctm, 1, 1);
            const x = Math.min(ax, bx),
                y = Math.min(ay, by),
                w = Math.abs(bx - ax),
                h = Math.abs(by - ay);
            if (fn === OPS.paintImageXObject) {
                const id = String(args[0]);
                out.push({ x, y, w, h, id, common: id.startsWith('g_') });
            } else out.push({ x, y, w, h, id: `inline-${i}`, common: false, inline: args[0] });
        }
    }
    return out;
}

/** "#rrggbb" (o [r,g,b] 0-255) → "RRGGBB". */
function hexColor(c: unknown): string | undefined {
    if (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) return c.slice(1).toUpperCase();
    if (Array.isArray(c) && c.length >= 3)
        return c
            .slice(0, 3)
            .map((v) =>
                clamp(Math.round(Number(v)), 0, 255)
                    .toString(16)
                    .padStart(2, '0'),
            )
            .join('')
            .toUpperCase();
    return undefined;
}
const channels = (hex: string) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const isDark = (hex: string) => channels(hex).every((v) => v < 0x38); // también el "negro de imprenta" (231F20): no es un color
const isLight = (hex: string) => channels(hex).every((v) => v > 0xe8);

interface PageStyle {
    /** Un elemento por carácter visible mostrado, en el orden del contenido, con su color de relleno. */
    glyphs: { ch: string; color?: string }[];
    rects: Rect[];
    rules: Rule[];
    segs: Seg[];
    /** Trazados con curvas (gráficas, dibujos): distinguen una figura de un formulario. */
    curves: number;
}
/** Colores de texto y rectángulos rellenos de una página, siguiendo el estado gráfico del operador de pdf.js. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function pageStyle(pdfjs: any, ops: any, pageArea: number, base: M): PageStyle {
    const OPS = pdfjs.OPS;
    const fills = new Set<number>([OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
    const strokes = new Set<number>([
        OPS.stroke,
        OPS.closeStroke,
        OPS.fillStroke,
        OPS.eoFillStroke,
        OPS.closeFillStroke,
        OPS.closeEOFillStroke,
    ]);
    const out: PageStyle = { glyphs: [], rects: [], rules: [], segs: [], curves: 0 };
    let ctm: M = [...base] as M;
    let fill: string | undefined;
    let stroke: string | undefined;
    let lineWidth = 1;
    type State = { ctm: M; fill?: string; stroke?: string; lineWidth: number };
    const stack: State[] = [];
    // Un mismo filete suele venir dos veces (contorno y relleno, a veces con unas décimas de diferencia): se guarda uno, el más grueso.
    const pushRule = (r: Rule) => {
        const dup = out.rules.find(
            (o) => o.color === r.color && Math.abs(o.x - r.x) < 1 && Math.abs(o.w - r.w) < 1 && Math.abs(o.y - r.y) < 3,
        );
        if (!dup) out.rules.push(r);
        else if (r.width > dup.width) Object.assign(dup, r);
    };
    const snap = (): State => ({ ctm: [...ctm] as M, fill, stroke, lineWidth });
    const restore = () => {
        const s = stack.pop();
        if (s) ({ ctm, fill, stroke, lineWidth } = s);
    };
    for (let i = 0; i < ops.fnArray.length; i++) {
        const fn = ops.fnArray[i];
        const args = ops.argsArray[i];
        if (fn === OPS.save) stack.push(snap());
        else if (fn === OPS.restore) restore();
        else if (fn === OPS.transform) ctm = mul(args as M, ctm);
        else if (fn === OPS.paintFormXObjectBegin) {
            stack.push(snap());
            if (args?.[0]) ctm = mul(args[0] as M, ctm);
        } else if (fn === OPS.paintFormXObjectEnd) restore();
        else if (fn === OPS.setFillRGBColor) fill = hexColor(args?.[0]) ?? hexColor(args);
        else if (fn === OPS.setStrokeRGBColor) stroke = hexColor(args?.[0]) ?? hexColor(args);
        else if (fn === OPS.setLineWidth) lineWidth = Number(args?.[0]) || 1;
        else if (fn === OPS.showText || (OPS.showSpacedText !== undefined && fn === OPS.showSpacedText)) {
            const color = fill && !isDark(fill) ? fill : undefined;
            for (const g of (args?.[0] ?? []) as unknown[]) {
                const u = g && typeof g === 'object' ? (g as { unicode?: string }).unicode : undefined;
                if (u) for (const ch of u.normalize('NFKC')) if (!/\s/.test(ch)) out.glyphs.push({ ch, color });
            }
        } else if (fn === OPS.constructPath && (fills.has(args?.[0]) || strokes.has(args?.[0]))) {
            const paint: number = args[0];
            const raw = args[1];
            const data: ArrayLike<number> | undefined =
                Array.isArray(raw) && raw.length && (Array.isArray(raw[0]) || ArrayBuffer.isView(raw[0])) ? raw[0] : raw;
            if (!data || !data.length || !quarterTurn(ctm)) continue;
            // Solo mover + líneas rectas (+ cerrar).
            const pts: number[][] = [];
            let ok = true;
            for (let k = 0; k < data.length && ok;) {
                const op = data[k];
                if (op === 0 || op === 1) {
                    const last = pts.at(-1);
                    if (!last || last[0] !== data[k + 1] || last[1] !== data[k + 2]) pts.push([data[k + 1], data[k + 2]]); // algunos generadores repiten el punto
                    k += 3;
                } else if (op === 4) k += 1;
                else {
                    ok = false;
                    if (op === 2 || op === 3) out.curves++;
                }
            }
            if (!ok) continue;
            const P = (q: number[]) => apply(ctm, q[0], q[1]);
            const scale = Math.hypot(ctm[0], ctm[1]);
            // Todos los segmentos rectos horizontales o verticales del trazo (por subtrayecto, cerrando si hace falta): recuadros y casillas.
            if (strokes.has(paint) && stroke && !isLight(stroke)) {
                let start: number[] | null = null,
                    last: number[] | null = null;
                const add = (a: number[], b: number[]) => {
                    const [x1, y1] = P(a),
                        [x2, y2] = P(b);
                    if ((Math.abs(y1 - y2) < 0.01 || Math.abs(x1 - x2) < 0.01) && Math.hypot(x2 - x1, y2 - y1) >= 2) {
                        out.segs.push({
                            x1: Math.min(x1, x2),
                            y1: Math.min(y1, y2),
                            x2: Math.max(x1, x2),
                            y2: Math.max(y1, y2),
                            color: stroke!,
                            width: Math.max(0.25, lineWidth * scale),
                        });
                    }
                };
                for (let k = 0; k < data.length;) {
                    const op = data[k];
                    if (op === 0) {
                        start = last = [data[k + 1], data[k + 2]];
                        k += 3;
                    } else if (op === 1) {
                        const q = [data[k + 1], data[k + 2]];
                        if (last) add(last, q);
                        last = q;
                        k += 3;
                    } else if (op === 4) {
                        if (start && last) add(last, start);
                        last = start;
                        k += 1;
                    } else break;
                }
            }
            // Filete: un trazo de un solo segmento horizontal.
            if (strokes.has(paint) && pts.length === 2 && stroke && !isLight(stroke)) {
                const [a, b] = pts.map(P);
                const len = Math.abs(b[0] - a[0]);
                if (Math.abs(a[1] - b[1]) < 0.01 && len >= 30) {
                    pushRule({ x: Math.min(a[0], b[0]), y: a[1], w: len, color: stroke, width: Math.max(0.25, lineWidth * scale) });
                }
            }
            // Rectángulo relleno alineado con los ejes: mover + 3 líneas (+ cerrar).
            if (!fills.has(paint) || !fill || pts.length < 4 || pts.length > 5) continue;
            const xs = pts.map((q) => q[0]),
                ys = pts.map((q) => q[1]);
            const x0 = Math.min(...xs),
                x1 = Math.max(...xs),
                y0 = Math.min(...ys),
                y1 = Math.max(...ys);
            if (!pts.every((q) => (q[0] === x0 || q[0] === x1) && (q[1] === y0 || q[1] === y1))) continue;
            const [ax, ay] = P([x0, y0]),
                [bx, by] = P([x1, y1]);
            const rect = { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay), color: fill };
            if (isLight(rect.color)) continue; // el blanco no aporta nada sobre el papel
            if (Math.min(rect.w, rect.h) < 3 && Math.max(rect.w, rect.h) >= 2) {
                out.segs.push(
                    rect.h < rect.w
                        ? {
                              x1: rect.x,
                              y1: rect.y + rect.h / 2,
                              x2: rect.x + rect.w,
                              y2: rect.y + rect.h / 2,
                              color: rect.color,
                              width: Math.max(0.25, rect.h),
                          }
                        : {
                              x1: rect.x + rect.w / 2,
                              y1: rect.y,
                              x2: rect.x + rect.w / 2,
                              y2: rect.y + rect.h,
                              color: rect.color,
                              width: Math.max(0.25, rect.w),
                          },
                );
            }
            if (rect.h < 4 && rect.w >= 30)
                pushRule({ x: rect.x, y: rect.y + rect.h / 2, w: rect.w, color: rect.color, width: Math.max(0.25, rect.h) });
            // Fuera: filetes finos y el fondo de la página entera.
            else if (Math.min(rect.w, rect.h) >= 4 && rect.w * rect.h < pageArea * 0.85) out.rects.push(rect);
        }
    }
    return out;
}

/** ¿Está el filete a menos de 30 pt del bloque de cabecera/pie (líneas o imágenes)? Evita tomar por del pie el filete de una tabla en una página corta. */
function nearEdge(r: Rule, lines: Line[], images: Placement[]): boolean {
    const ys = [...lines.flatMap((l) => [l.y - l.size * 0.25, l.y + l.size * 0.9]), ...images.flatMap((i) => [i.y, i.y + i.h])];
    return ys.length > 0 && r.y >= Math.min(...ys) - 30 && r.y <= Math.max(...ys) + 30;
}

/** Color de fondo en un punto (el último rectángulo pintado que lo contiene). */
function bgAt(rects: Rect[], x: number, y: number): string | undefined {
    for (let i = rects.length - 1; i >= 0; i--) {
        const r = rects[i];
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r.color;
    }
    return undefined;
}

/** Color de cada trozo de texto (por orden), alineando sus caracteres con los glifos mostrados. */
function itemColors(strs: string[], glyphs: PageStyle['glyphs']): (string | undefined)[] {
    const res: (string | undefined)[] = [];
    let p = 0;
    for (const s of strs) {
        let color: string | undefined,
            found = false;
        for (const c of s.normalize('NFKC')) {
            if (/\s/.test(c)) continue;
            const lim = Math.min(glyphs.length, p + 400);
            let q = p;
            while (q < lim && glyphs[q].ch !== c) q++;
            if (q < lim) {
                if (!found) {
                    color = glyphs[q].color;
                    found = true;
                }
                p = q + 1;
            }
        }
        res.push(color);
    }
    return res;
}

/**
 * Zonas con tinta de un escaneo que no cubre ningún texto (sellos, firmas, logos): se recortan como imágenes en su posición.
 * Rejilla de 4 pt; una celda tiene tinta si ≥ 3 % de sus píxeles son oscuros; las celdas cercanas (≤ 16 pt) forman una zona (los trazos
 * de una firma suelen estar separados).
 */
function inkCrops(raw: RawImage, box: { x: number; y: number; w: number; h: number }, lines: Line[]): Placement[] {
    const CELL = 4,
        ppt = raw.width / box.w; // píxeles por punto
    const cols = Math.ceil(box.w / CELL),
        rows = Math.ceil(box.h / CELL);
    const ink = new Uint8Array(cols * rows),
        covered = new Uint8Array(cols * rows);
    const lum = (i: number) =>
        raw.channels === 1
            ? raw.data[i]
            : (raw.data[i * raw.channels] * 3 + raw.data[i * raw.channels + 1] * 6 + raw.data[i * raw.channels + 2]) / 10;
    const cellPx = Math.max(1, Math.round(CELL * ppt));
    for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
            let dark = 0,
                n = 0;
            const y0 = r * cellPx,
                x0 = c * cellPx;
            for (let y = y0; y < Math.min(raw.height, y0 + cellPx); y += 2)
                for (let x = x0; x < Math.min(raw.width, x0 + cellPx); x += 2) {
                    n++;
                    if (lum(y * raw.width + x) < 140) dark++;
                }
            if (n && dark / n >= 0.03) ink[r * cols + c] = 1;
        }
    // Celdas tapadas por texto (filas de la rejilla desde arriba de la imagen). Los trozos de 1-2 caracteres no tapan: suelen ser ruido del
    // reconocimiento sobre una firma o un dibujo, y partirían la zona.
    for (const l of lines)
        for (const it of l.items) {
            if (it.s.trim().length < 3) continue;
            const cx0 = Math.floor((it.x - box.x - 2) / CELL),
                cx1 = Math.ceil((it.x + it.w - box.x + 2) / CELL);
            // Alto real de las letras (de la línea base menos los descendentes a la altura de las mayúsculas): una firma suele rozar el nombre.
            const top = box.y + box.h - (it.y + it.size * 0.8 + 1),
                bot = box.y + box.h - (it.y - it.size * 0.3 - 1);
            for (let r = Math.max(0, Math.floor(top / CELL)); r <= Math.min(rows - 1, Math.ceil(bot / CELL)); r++)
                for (let c = Math.max(0, cx0); c <= Math.min(cols - 1, cx1); c++) covered[r * cols + c] = 1;
        }
    const seen = new Uint8Array(cols * rows),
        out: Placement[] = [];
    for (let i = 0; i < ink.length; i++) {
        if (!ink[i] || covered[i] || seen[i]) continue;
        const stack = [i];
        seen[i] = 1;
        let r0 = rows,
            r1 = 0,
            c0 = cols,
            c1 = 0,
            count = 0;
        while (stack.length) {
            const k = stack.pop()!,
                r = Math.floor(k / cols),
                c = k % cols;
            count++;
            r0 = Math.min(r0, r);
            r1 = Math.max(r1, r);
            c0 = Math.min(c0, c);
            c1 = Math.max(c1, c);
            for (let dr = -4; dr <= 4; dr++)
                for (let dc = -4; dc <= 4; dc++) {
                    const rr = r + dr,
                        cc = c + dc,
                        kk = rr * cols + cc;
                    if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && !seen[kk] && ink[kk] && !covered[kk]) {
                        seen[kk] = 1;
                        stack.push(kk);
                    }
                }
        }
        const wPt = (c1 - c0 + 1) * CELL,
            hPt = (r1 - r0 + 1) * CELL;
        // Fuera: motas, rayas sueltas y zonas casi del tamaño de la página (bordes del escaneo).
        if (count < 6 || wPt < 16 || hPt < 10 || wPt > box.w * 0.8) continue;
        const px0 = c0 * cellPx,
            py0 = r0 * cellPx,
            pw = Math.min(raw.width - px0, (c1 - c0 + 1) * cellPx),
            ph = Math.min(raw.height - py0, (r1 - r0 + 1) * cellPx);
        const data = new Uint8ClampedArray(pw * ph * 4);
        for (let y = 0; y < ph; y++)
            for (let x = 0; x < pw; x++) {
                const si = (py0 + y) * raw.width + px0 + x,
                    di = (y * pw + x) * 4;
                if (raw.channels === 1) {
                    data[di] = data[di + 1] = data[di + 2] = raw.data[si];
                } else {
                    data[di] = raw.data[si * raw.channels];
                    data[di + 1] = raw.data[si * raw.channels + 1];
                    data[di + 2] = raw.data[si * raw.channels + 2];
                }
                data[di + 3] = 255;
            }
        out.push({
            x: box.x + c0 * CELL,
            y: box.y + box.h - (r1 + 1) * CELL,
            w: pw / ppt,
            h: ph / ppt,
            id: `ink-${out.length}`,
            common: false,
            inline: { data, width: pw, height: ph, kind: 3 },
        });
    }
    return out;
}

export function createPdfToWord(loadLibs: LibLoader, platform: Platform): ToolRunner {
    return async (files: InputFile[], options: ToolOptions, onProgress): Promise<OutputFile[]> => {
        const file = files[0];
        const base = file.name.replace(/\.pdf$/i, '');
        const lang = String(options.ocrLang ?? 'eng');
        // 'exact': cada línea del PDF termina con un salto manual (mismo corte que el original); 'flow': el texto fluye y Word corta.
        const keepLines = options.layout === 'exact';
        const { pdfjs, docx, docOptions } = await loadLibs();
        const D = docx;
        let ocr: OcrEngine | null = null;
        let usedOcr = false;
        let skippedImages = false;
        let garbled = false;

        try {
            // ---------- 1) Extraer ----------
            let pdf;
            try {
                // fontExtraProperties: pdf.js entrega así el nombre real de cada fuente (negrita, serif…); sin él solo dice "sans-serif".
                pdf = await pdfjs.getDocument({
                    data: new Uint8Array(file.buffer),
                    verbosity: 0,
                    fontExtraProperties: true,
                    ...docOptions,
                }).promise;
            } catch (e) {
                if ((e as { name?: string })?.name === 'PasswordException') throw new Error('ENCRYPTED');
                throw e;
            }

            /** Píxeles de una imagen de la página (decodificados por pdf.js). */
            const loadRaw = async (pd: PageData, pl: Placement): Promise<RawImage | null> => {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                let obj: any = pl.inline;
                if (!obj) {
                    const store = pl.common ? pd.page.commonObjs : pd.page.objs;
                    try {
                        obj = store.get(pl.id);
                    } catch {
                        obj = await new Promise((res) => store.get(pl.id, res));
                    }
                }
                if (!obj) return null;
                // Navegador: pdf.js puede entregar la imagen como ImageBitmap o VideoFrame en lugar de píxeles.
                if (obj.bitmap && !obj.kind && platform.bitmapToRaw && obj.width && obj.height) {
                    if (obj.width * obj.height > MAX_IMAGE_PIXELS) return null;
                    return await platform.bitmapToRaw(obj.bitmap, obj.width, obj.height);
                }
                if (!obj.data || !obj.width || !obj.height) return null;
                if (obj.width * obj.height > MAX_IMAGE_PIXELS) return null;
                const kind = obj.kind; // 1 = 1 bit por píxel, 2 = RGB, 3 = RGBA
                if (kind === 3) return { data: obj.data, width: obj.width, height: obj.height, channels: 4 };
                if (kind === 2) return { data: obj.data, width: obj.width, height: obj.height, channels: 3 };
                // kind 1: bits empaquetados por filas (cada fila se rellena hasta un byte)
                const rowBytes = (obj.width + 7) >> 3;
                const gray = new Uint8Array(obj.width * obj.height);
                for (let r = 0; r < obj.height; r++)
                    for (let c = 0; c < obj.width; c++)
                        gray[r * obj.width + c] = obj.data[r * rowBytes + (c >> 3)] & (0x80 >> (c & 7)) ? 255 : 0;
                return { data: gray, width: obj.width, height: obj.height, channels: 1 };
            };

            const pages: PageData[] = [];
            for (let n = 1; n <= pdf.numPages; n++) {
                const page = await pdf.getPage(n);
                const vp = page.getViewport({ scale: 1 });
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                let ops: any = null;
                try {
                    ops = await page.getOperatorList(); // carga fuentes e imágenes
                } catch {
                    /* sin lista de operadores: se sigue con solo texto */
                }
                const tc = await page.getTextContent();
                const items: Item[] = [];
                // Coordenadas de la página tal como se ve (con /Rotate y el origen del recorte aplicados), con el origen abajo a la izquierda.
                const up: M = mul(vp.transform as M, [1, 0, 0, -1, 0, vp.height]);
                const style = ops
                    ? pageStyle(pdfjs, ops, vp.width * vp.height, up)
                    : { glyphs: [], rects: [], rules: [], segs: [], curves: 0 };
                const rawItems = tc.items as Array<{ str: string; transform: number[]; width: number; fontName: string }>;
                const colors = itemColors(
                    rawItems.map((r) => r.str ?? ''),
                    style.glyphs,
                );
                for (const [idx, raw] of rawItems.entries()) {
                    const str = xmlSafe(raw.str ?? '');
                    if (!str.trim()) continue;
                    // Texto vertical pegado al borde (sello lateral de arXiv, numeración de línea…): no es contenido del cuerpo.
                    const t = mul(raw.transform as M, up);
                    if (isMarginStamp(t, vp.width)) continue;
                    let bold = false,
                        italic = false;
                    let family: string = tc.styles?.[raw.fontName]?.fontFamily ?? 'sans-serif';
                    let face: string | undefined;
                    try {
                        const f = page.commonObjs.get(raw.fontName);
                        const c = classifyFont(f?.name);
                        bold = !!f?.bold || c.bold;
                        italic = !!f?.italic || c.italic;
                        face = wordFont(f?.name);
                        if (c.mono) family = 'monospace';
                        else if (c.serif) family = 'serif';
                    } catch {
                        /* ignorar */
                    }
                    const size = Math.hypot(t[0], t[1]) || Math.abs(t[3]);
                    // El texto casi blanco solo se conserva sobre un fondo de color (si no, quedaría invisible en la página blanca).
                    let color = colors[idx];
                    if (color && isLight(color) && !bgAt(style.rects, t[4] + raw.width / 2, t[5] + size * 0.3)) color = undefined;
                    items.push({
                        s: str,
                        x: t[4],
                        y: t[5],
                        w: raw.width,
                        size,
                        bold,
                        italic,
                        family,
                        font: raw.fontName,
                        color,
                        face,
                        bg: bgAt(style.rects, t[4] + raw.width / 2, t[5] + size * 0.3),
                    });
                }
                // Se mide sobre el texto tal cual (los glifos sin letra salen a menudo como caracteres de control, que xmlSafe quita).
                const pageGarbled = isGarbled(rawItems.map((r) => r.str ?? '').join(''));
                const gutter = detectGutter(items, vp.width) ?? undefined;
                const pd: PageData = {
                    page,
                    rects: style.rects,
                    rules: style.rules,
                    segs: style.segs,
                    curves: style.curves,
                    header: [],
                    footer: [],
                    headerImages: [],
                    footerImages: [],
                    width: vp.width,
                    height: vp.height,
                    gutter,
                    lines: gutter ? layoutColumns(items, gutter) : groupLines(items),
                    images: ops ? imagePlacements(pdfjs, ops, up).filter((p) => p.w >= MIN_IMAGE_PT && p.h >= MIN_IMAGE_PT) : [],
                    ocr: false,
                };
                const pageArea = pd.width * pd.height;
                const textChars = pd.lines.reduce((s, l) => s + l.text.length, 0);
                const big = [...pd.images].sort((a, b) => b.w * b.h - a.w * a.h)[0];
                const bigCover = big ? (big.w * big.h) / pageArea : 0;

                // OCR de una imagen que cubre la caja `box` de la página (puntos PDF): líneas con posición y tamaño estimados.
                const ocrLinesOf = async (raw: RawImage, box: { x: number; y: number; w: number; h: number }): Promise<Line[]> => {
                    ocr ??= await platform.createOcr!(lang);
                    const png = await platform.encodeImage(raw, 'png');
                    const ocrLines = await ocr.recognize(png);
                    const sx = box.w / raw.width,
                        sy = box.h / raw.height;
                    const out = finishLines(
                        ocrLines.map((ol: OcrLine) => {
                            // Mejor dato disponible: altura de fila y línea base de Tesseract; si faltan, estimar con las cajas de palabras.
                            const hs = ol.words.map((w) => w.y1 - w.y0);
                            const size = clamp((ol.rowHeight ?? median(hs) / 0.85) * sy, 5, 96);
                            const y = box.y + box.h - (ol.baseline ?? Math.max(...ol.words.map((w) => w.y1))) * sy;
                            return {
                                y,
                                size,
                                left: 0,
                                right: 0,
                                text: '',
                                items: ol.words.map((w) => ({
                                    s: xmlSafe(w.text),
                                    x: box.x + w.x0 * sx,
                                    w: (w.x1 - w.x0) * sx,
                                    y,
                                    size,
                                    bold: false,
                                    italic: false,
                                    family: 'sans-serif',
                                    font: '',
                                })),
                            };
                        }),
                    );
                    // El OCR estima el tamaño línea a línea: las que rondan el típico de la página se igualan a él (si no, un párrafo mezcla
                    // tamaños); los títulos, bastante mayores, conservan el suyo.
                    const typical = Math.round(median(out.map((l) => l.size)) * 2) / 2;
                    for (const l of out)
                        if (l.size >= typical * 0.8 && l.size <= typical * 1.25) {
                            l.size = typical;
                            for (const it of l.items) it.size = typical;
                        }
                    return out;
                };

                if (pageGarbled) {
                    // ---- Texto ilegible (fuente sin ToUnicode): se dibuja la página y se reconoce con OCR; si no se puede, se avisa ----
                    const raw =
                        platform.renderPage && platform.createOcr
                            ? await platform.renderPage(page, OCR_RENDER_SCALE).catch(() => null)
                            : null;
                    if (raw) {
                        let ocrd = await ocrLinesOf(raw, { x: 0, y: 0, w: vp.width, h: vp.height });
                        // Figura vectorial (cajas, flechas): el OCR convierte sus etiquetas en líneas sueltas y la figura no se dibuja; se descartan las
                        // líneas dentro del área de sus trazos (solo si es una parte de la página, no un marco que la rodee entera).
                        const shapes = [
                            ...style.segs.map((g2) => [g2.x1, g2.y1, g2.x2, g2.y2]),
                            ...style.rects.map((r) => [r.x, r.y, r.x + r.w, r.y + r.h]),
                        ];
                        if (shapes.length >= 8) {
                            const fx0 = Math.min(...shapes.map((q) => q[0])) - 4,
                                fy0 = Math.min(...shapes.map((q) => q[1])) - 4;
                            const fx1 = Math.max(...shapes.map((q) => q[2])) + 4,
                                fy1 = Math.max(...shapes.map((q) => q[3])) + 4;
                            if ((fx1 - fx0) * (fy1 - fy0) < vp.width * vp.height * 0.6) {
                                ocrd = ocrd.filter((l) => {
                                    const cx = (l.left + l.right) / 2,
                                        cy = l.y + l.size * 0.3;
                                    return !(cx > fx0 && cx < fx1 && cy > fy0 && cy < fy1);
                                });
                            }
                        }
                        // Palabras dentro de una imagen (logos, sellos): la imagen ya va aparte; leerla da ruido ("Ni", "J").
                        const inImage = (it: Item) =>
                            pd.images.some(
                                (im) =>
                                    it.x + it.w / 2 > im.x - 2 &&
                                    it.x + it.w / 2 < im.x + im.w + 2 &&
                                    it.y + it.size * 0.3 > im.y - 2 &&
                                    it.y + it.size * 0.3 < im.y + im.h + 2,
                            );
                        for (const l of ocrd) l.items = l.items.filter((it) => !inImage(it));
                        pd.lines = finishLines(ocrd.filter((l) => l.items.length));
                        pd.gutter = undefined;
                        pd.ocr = true;
                        usedOcr = true;
                    } else garbled = true;
                } else if (textChars < 20 && big && bigCover >= 0.5 && platform.createOcr) {
                    // ---- Página escaneada: OCR sobre la imagen principal ----
                    const raw = await loadRaw(pd, big);
                    if (raw) {
                        pd.lines = await ocrLinesOf(raw, big);
                        pd.ocr = true;
                        usedOcr = true;
                        pd.images = pd.images.filter((p) => p !== big); // la imagen es el propio escaneo
                    }
                } else if (textChars >= 20 && bigCover >= 0.85) {
                    // Escaneo con capa de texto: la imagen de fondo no se duplica, pero sellos, firmas y logos solo existen en ella; se recortan las
                    // zonas con tinta que no cubre el texto. Antes se quita el "texto" basura que el reconocimiento deja sobre firmas y dibujos.
                    pd.images = pd.images.filter((p) => p !== big);
                    for (const l of pd.lines)
                        l.items = l.items.filter((it) => {
                            const cs = [...it.s.replace(/\s/g, '')];
                            return (
                                !/[~\\]/.test(it.s) &&
                                (cs.length < 2 || cs.filter((c) => /[\p{L}\p{N}]/u.test(c)).length / cs.length >= 0.4)
                            );
                        });
                    pd.lines = finishLines(pd.lines.filter((l) => l.items.length));
                    const raw = await loadRaw(pd, big).catch(() => null);
                    if (raw) {
                        const crops = inkCrops(raw, big, pd.lines);
                        pd.images.push(...crops);
                        // Trozos cortos dentro de un recorte: ruido del reconocimiento sobre la firma o el sello.
                        const inCrop = (it: Item) =>
                            crops.some((c) => it.x + it.w / 2 > c.x && it.x + it.w / 2 < c.x + c.w && it.y > c.y && it.y < c.y + c.h);
                        for (const l of pd.lines) l.items = l.items.filter((it) => !(it.s.trim().length < 3 && inCrop(it)));
                        pd.lines = finishLines(pd.lines.filter((l) => l.items.length));
                    }
                }
                pages.push(pd);
                onProgress((n / pdf.numPages) * 0.6);
            }
            const totalChars = pages.reduce((s, p) => s + p.lines.reduce((t, l) => t + l.text.length, 0), 0);
            if (totalChars < 20) throw new Error('NO_TEXT');

            // ---------- 2) Separar cabeceras, pies y números de página repetidos (y logos repetidos): irán a la cabecera y al pie de Word ----------
            let pageOffset = 0; // desfase entre el número impreso y la posición en el PDF (portada sin numerar, etc.)
            const norm = (t: string) => t.replace(/\d+/g, '#').toLowerCase();
            // Número de página de cada línea de cabecera/pie (por texto normalizado): índice de la cifra que es el número de página.
            const pageTok = new Map<string, number>();
            if (pages.length >= 2) {
                const counts = new Map<string, number>();
                // Franja del 12 %: hay cabeceras a ~9 % del borde (p. ej. TAM). No es arriesgado: además el texto debe repetirse en ≥ 50 % de las páginas.
                const edgeY = (p: PageData, y: number) => y > p.height * 0.88 || y < p.height * 0.12;
                for (const p of pages)
                    for (const k of new Set(p.lines.filter((l) => edgeY(p, l.y)).map((l) => norm(l.text))))
                        counts.set(k, (counts.get(k) ?? 0) + 1);
                const need = Math.max(2, Math.ceil(pages.length * 0.5));
                const seen = new Map<string, { pi: number; nums: number[] }[]>();
                pages.forEach((p, pi) => {
                    const repeated = (l: Line) => edgeY(p, l.y) && (counts.get(norm(l.text)) ?? 0) >= need;
                    p.header = p.lines.filter((l) => repeated(l) && l.y > p.height / 2);
                    p.footer = p.lines.filter((l) => repeated(l) && l.y <= p.height / 2);
                    p.lines = p.lines.filter((l) => !repeated(l));
                    for (const l of [...p.header, ...p.footer]) {
                        const k = norm(l.text);
                        (seen.get(k) ?? seen.set(k, []).get(k)!).push({ pi, nums: [...l.text.matchAll(/\d+/g)].map((m) => +m[0]) });
                    }
                });
                // Una cifra es el número de página si cambia de una página a otra y siempre va a la par con la posición (mismo desfase). Una
                // fecha fija ("1/24/11") no cambia, así que no se toma por número de página aunque coincida con el de la primera página.
                for (const [k, list] of seen) {
                    if (list.length < 2) continue;
                    for (let t = 0; t < list[0].nums.length; t++) {
                        const vals = list.map((e) => e.nums[t]);
                        if (new Set(vals).size < 2) continue;
                        const offs = new Set(list.map((e) => e.nums[t] - (e.pi + 1)));
                        if (offs.size === 1) {
                            pageTok.set(k, t);
                            pageOffset = [...offs][0];
                            break;
                        }
                    }
                }
                const imgKey = (pl: Placement) => `${Math.round(pl.w)}x${Math.round(pl.h)}@${Math.round(pl.x / 8)},${Math.round(pl.y / 8)}`;
                const imgCounts = new Map<string, number>();
                for (const p of pages)
                    for (const k of new Set(p.images.filter((i) => edgeY(p, i.y + i.h / 2)).map(imgKey)))
                        imgCounts.set(k, (imgCounts.get(k) ?? 0) + 1);
                for (const p of pages) {
                    const repeated = (i: Placement) => edgeY(p, i.y + i.h / 2) && (imgCounts.get(imgKey(i)) ?? 0) >= need;
                    p.headerImages = p.images.filter((i) => repeated(i) && i.y + i.h / 2 > p.height / 2);
                    p.footerImages = p.images.filter((i) => repeated(i) && i.y + i.h / 2 <= p.height / 2);
                    p.images = p.images.filter((i) => !repeated(i));
                }
            }

            // ---------- 2b) Cabecera de la primera hoja ----------
            // Conjetura: si las demás páginas tienen un filete bajo su cabecera y la primera tiene el mismo filete (misma posición horizontal,
            // ancho y color) con texto o imágenes encima, ese bloque es la cabecera de la primera página (una portada con otro diseño).
            // En el BOE: logo + "LEGISLACIÓN CONSOLIDADA" sobre el mismo filete azul que cierra la cabecera de las demás.
            if (pages.length >= 2) {
                const sameRule = (a: Rule, b: Rule) => Math.abs(a.x - b.x) < 3 && Math.abs(a.w - b.w) < 3 && a.color === b.color;
                const headerRuleOf = (p: PageData) => {
                    const bodyTop = p.lines.length ? Math.max(...p.lines.map((l) => l.y + l.size)) : p.height * 0.9;
                    return p.rules.find((r) => r.y >= bodyTop && r.y > p.height / 2 && nearEdge(r, p.header, p.headerImages));
                };
                const later = pages
                    .slice(1)
                    .map(headerRuleOf)
                    .filter((r): r is Rule => !!r);
                const sig = later[0];
                const first = pages[0];
                if (
                    sig &&
                    later.filter((r) => sameRule(r, sig)).length >= Math.ceil((pages.length - 1) / 2) &&
                    !first.header.length &&
                    !first.headerImages.length
                ) {
                    const rule = first.rules.filter((r) => sameRule(r, sig) && r.y > first.height / 2).sort((a, b) => b.y - a.y)[0];
                    if (rule && first.height - rule.y <= first.height * 0.3) {
                        const above = first.lines.filter((l) => l.y > rule.y);
                        const imgs = first.images.filter((i) => i.y >= rule.y - 1);
                        if ((above.length || imgs.length) && above.length <= 6) {
                            first.header = above;
                            first.headerImages = imgs;
                            first.lines = first.lines.filter((l) => !above.includes(l));
                            first.images = first.images.filter((i) => !imgs.includes(i));
                        }
                    }
                }
            }

            const vocab = buildVocab(pages);

            // ---------- 3) Tamaño de cuerpo (mediana ponderada por caracteres) ----------
            const sizes: number[] = [];
            for (const p of pages)
                for (const l of p.lines) for (let i = 0; i < Math.min(l.text.length, 40); i++) sizes.push(Math.round(l.size * 2) / 2);
            const body = median(sizes) || 11;
            const fontChars = new Map<string, number>();
            for (const p of pages)
                for (const l of p.lines) for (const it of l.items) fontChars.set(it.font, (fontChars.get(it.font) ?? 0) + it.s.length);
            const bodyFont = [...fontChars.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';

            // ---------- 4) Construir el documento ----------
            const runsToDocx = (runs: Run[], black = false) =>
                runs.map(
                    (r) =>
                        new D.TextRun({
                            text: r.text,
                            break: r.br ? 1 : undefined,
                            bold: r.bold || undefined,
                            italics: r.italic || undefined,
                            font: fontName(r.family, r.face),
                            size: Math.round(r.size * 2),
                            // Los estilos de título de Word son azules: sin color propio se fuerza el negro.
                            color: r.color ?? (black ? '000000' : undefined),
                            shading: r.bg ? { type: D.ShadingType.CLEAR, color: 'auto', fill: r.bg } : undefined,
                        }),
                );
            const sections: unknown[] = [];
            const edgeState = { header: '', footer: '' }; // lo último emitido: si no cambia, Word hereda la cabecera/pie de la sección anterior
            const edgeImages = new Map<string, { data: Uint8Array; format: 'jpeg' | 'png' } | null>();
            // Cabecera/pie de la primera sección. Si la primera página no tiene (portada) y otra sí, el contenido de esa otra pasa a ser el
            // predeterminado de la sección 1 y la primera página queda vacía (`titlePage`): así también lo ven las páginas que Word continúa en ella.
            const sec0: { header?: unknown[]; footer?: unknown[]; hDefault?: unknown[]; fDefault?: unknown[] } = {};
            const hoisted = { header: false, footer: false };
            // Espacio antes observado por tipo de elemento ("Artículo N.", párrafo de cuerpo…): sirve para el primer elemento de una página
            // que continúa la anterior, cuyo hueco real no se puede medir (está partido entre dos páginas).
            const beforeStats = new Map<string, number[]>();
            // Página con recuadros (formulario, hoja de cálculo, tabla dibujada), solo en el modo "mismas líneas": 20 o más segmentos y casi sin
            // curvas (una gráfica o un dibujo no se reproduce con filetes). Se compone con marcos en posición absoluta: texto, filetes y fondos
            // donde estaban.
            // Una diapositiva (página apaisada con poco texto) es un lienzo con cuadros colocados, no un texto que fluye: también va en marcos.
            const formPage = pages.map(
                (p) => keepLines && !p.ocr && ((p.segs.length >= 20 && p.curves < 10) || (p.width > p.height && p.lines.length <= 40)),
            );
            // Una página formulario no fluye: la siguiente empieza siempre en página nueva.
            const pageFull = pages.map(
                (p, i) => !formPage[i] && p.lines.length >= 15 && Math.min(...p.lines.map((l) => l.y)) < p.height * 0.25,
            );
            let imageCount = 0;
            // Margen superior típico del documento: Word aplica el de la primera sección a todas las páginas que continúan en ella, así que
            // se usa un solo valor y cada página se baja con "espacio antes" si su contenido empieza más abajo.
            const topOf0 = (p: PageData) =>
                p.height - Math.max(...p.lines.map((l) => l.y + l.size * 0.9), ...p.images.map((i) => i.y + i.h), 0);
            const topMargins = pages.filter((p) => p.lines.length >= 5).map(topOf0);
            const commonTop = topMargins.length ? median(topMargins) : 72;
            // Márgenes laterales comunes: Word aplica a cada página los de la sección donde empieza (a menudo de otra página), así que deben
            // abarcar el área de texto más ancha de las páginas normales; si no, las líneas largas no caben y se parten.
            const bodyPagesX = pages.filter((p, i) => p.lines.length >= 5 && !formPage[i]);
            const lefts = bodyPagesX.map((p) => Math.min(...p.lines.map((l) => l.left))).sort((a, b) => a - b);
            const rights = bodyPagesX.map((p) => Math.max(...p.lines.map((l) => l.right))).sort((a, b) => a - b);
            const commonLeft = lefts.length ? lefts[Math.floor(lefts.length * 0.1)] : Infinity;
            const commonRight = rights.length ? rights[Math.min(rights.length - 1, Math.floor(rights.length * 0.9))] : -Infinity;
            // Margen inferior: el borde real del área de texto es el más bajo al que llegan las páginas llenas (muchas acaban antes porque un
            // título no se separa de su texto); se toma el percentil 10 para no depender de una página rara.
            const botMargins = pages
                .filter((p) => p.lines.length >= 15)
                .map((p) => Math.min(...p.lines.map((l) => l.y - l.size * 0.25), ...p.images.map((i) => i.y)))
                .sort((a, b) => a - b);
            // 3 pt de holgura: las métricas de línea de Word no son idénticas y una última línea que roza el borde no debe saltar de página.
            // Tope de 72 pt: con pocas páginas (una carta), "lo más bajo que llega el texto" no es el borde del área de texto.
            const commonBottom = Math.min(72, botMargins.length ? Math.max(18, botMargins[Math.floor(botMargins.length * 0.1)] - 3) : 72);

            for (let pi = 0; pi < pages.length; pi++) {
                const p = pages[pi];
                let children: unknown[] = [];
                // Bloques de la página: 1 columna (ancho completo) o 2 columnas. La columna derecha empieza con un salto de columna al principio de
                // su primer párrafo (un párrafo aparte dejaría una línea vacía arriba).
                const blocks: { cols: 1 | 2; children: unknown[] }[] = [];
                let group: 1 | 2 = 1,
                    side = 0,
                    pendingColBreak = false;
                let blockStartCur: number | null = null;
                // Holgura a la derecha en el modo "mismas líneas" (ver el párrafo normal): en viñetas se conserva la sangría de lista de Word.
                const slack = (bullet = false) =>
                    keepLines
                        ? { right: -Math.round(Math.min(18, contentWidthPt * 0.04) * 20), ...(bullet ? { left: 720, hanging: 360 } : {}) }
                        : undefined;
                const cb = (): unknown[] => (pendingColBreak ? ((pendingColBreak = false), [new D.ColumnBreak()]) : []);
                const lines = p.lines;
                const widths = lines.map((l) => l.right - l.left).sort((a, b) => a - b);
                const typicalWidth = widths.length ? widths[Math.floor(widths.length * 0.9)] : p.width;
                const xs = lines.flatMap((l) => [l.left, l.right]);
                const minX = xs.length ? Math.min(...xs) : 72,
                    maxX = xs.length ? Math.max(...xs) : p.width - 72;
                const contentWidthPt = Math.max(100, maxX - minX, p.width - 144);
                const twips = (pt: number) => Math.round(Math.max(0, pt) * 20);
                const twipsAbs = twips;
                // Márgenes de la sección: los comunes, salvo que esta página tenga texto más afuera. La sangría se sigue midiendo desde minX.
                const leftPt = clamp(Math.min(minX, commonLeft), 36, 144),
                    rightPt = clamp(p.width - Math.max(maxX, commonRight), 36, 144);
                // Dos columnas reales de Word: anchos y separación del original (la columna derecha empieza en el borde derecho de la calle).
                const gut = p.gutter;
                const colW1 = gut ? gut.l - leftPt : 0,
                    colSpace = gut ? gut.r - gut.l : 0,
                    colW2 = gut ? p.width - rightPt - gut.r : 0;
                const useCols = !!gut && !formPage[pi] && colW1 >= 72 && colW2 >= 72 && colSpace >= 4;
                const colDef = useCols
                    ? {
                          count: 2,
                          equalWidth: false,
                          space: Math.round(colSpace * 20),
                          children: [
                              new D.Column({ width: Math.round(colW1 * 20), space: Math.round(colSpace * 20) }),
                              new D.Column({ width: Math.round(colW2 * 20) }),
                          ],
                      }
                    : undefined;
                // Bordes de la "columna" de una línea: la de Word si la página va en columnas; si no, el texto de la página.
                const colOf = (l: Line): [number, number] =>
                    useCols && l.col === 1 ? [minX, gut!.l] : useCols && l.col === 2 ? [gut!.r, maxX] : [minX, maxX];
                // Borde derecho típico del texto (percentil 90 de las líneas normales: sin columnas de tabla y de cierta longitud), por columna.
                // No el máximo: una tabla o una URL más ancha haría parecer cortas todas las líneas.
                const p90Right = (ls: Line[]) => {
                    const rs = ls
                        .filter((l) => splitCells(l).length === 1 && l.right - l.left >= typicalWidth * 0.5)
                        .map((l) => l.right)
                        .sort((a, b) => a - b);
                    return rs.length ? rs[Math.min(rs.length - 1, Math.floor(rs.length * 0.9))] : undefined;
                };
                const rightAll = p90Right(lines) ?? maxX;
                const rightCol1 = useCols ? (p90Right(lines.filter((l) => l.col === 1)) ?? gut!.l) : rightAll;
                const rightCol2 = useCols ? (p90Right(lines.filter((l) => l.col === 2)) ?? maxX) : rightAll;
                const typicalRight = (l: Line) => (useCols && l.col === 1 ? rightCol1 : useCols && l.col === 2 ? rightCol2 : rightAll);
                /** Párrafo vacío de 1 pt con un borde: dibuja un filete de ancho y color dados. */
                const ruleParagraph = (r: Rule, beforeTw: number, side: 'top' | 'bottom') =>
                    new D.Paragraph({
                        children: [],
                        spacing: { before: beforeTw, after: 0, line: 20, lineRule: D.LineRuleType.EXACT },
                        indent: { left: twips(r.x - leftPt), right: twips(p.width - (r.x + r.w) - rightPt) },
                        border: {
                            [side]: { style: D.BorderStyle.SINGLE, size: Math.max(2, Math.round(r.width * 8)), color: r.color, space: 0 },
                        },
                    });
                // Filetes: sobre el cuerpo y con cabecera → de la cabecera; bajo el cuerpo y con pie → del pie; el resto (pocos) quedan en el cuerpo.
                const bodyTop = lines.length ? Math.max(...lines.map((l) => l.y + l.size)) : p.height * 0.9;
                const bodyBottom = lines.length ? Math.min(...lines.map((l) => l.y)) : p.height * 0.1;
                const headerRules = p.rules.filter((r) => r.y >= bodyTop && r.y > p.height / 2 && nearEdge(r, p.header, p.headerImages));
                const footerRules = p.rules.filter((r) => r.y <= bodyBottom && r.y < p.height / 2 && nearEdge(r, p.footer, p.footerImages));
                const restRules = p.rules.filter((r) => !headerRules.includes(r) && !footerRules.includes(r));
                // Muchos filetes sueltos son los bordes de una tabla o un formulario (Word ya dibuja los suyos): solo se llevan los separadores.
                const bodyRules = !p.gutter && restRules.length <= 4 ? restRules.filter((r) => r.w >= 30) : [];

                type Para = {
                    runs: Run[];
                    first: Line;
                    last: Line;
                    left: number;
                    center: boolean;
                    rights: number[];
                    ys: number[];
                    lefts: number[];
                    bg?: string;
                };
                // Espaciado: se reproduce el hueco real del PDF. `cur` es el borde inferior de lo último colocado; el hueco hasta el borde
                // superior del siguiente elemento (menos lo que Word ya reserva por interlínea) se pone como "espacio antes".
                let cur: number | null = null;
                const LH = 1.15; // altura de línea natural de Word respecto al cuerpo del texto
                const topOf = (l: Line, lead = 0) => l.y + l.size * 0.9 + lead;
                const bottomOf = (l: Line) => l.y - l.size * 0.25;
                const continuous = pi > 0 && pageFull[pi - 1] && !formPage[pi];
                const ownTop = lines.length || p.images.length ? topOf0(p) : commonTop;
                // Word empieza el cuerpo bajo la cabecera si esta es más alta que el margen: el desplazamiento se cuenta desde ahí.
                const headerLow = [
                    ...p.header.map((l) => l.y - l.size * 0.25),
                    ...p.headerImages.map((i) => i.y),
                    ...headerRules.map((r) => r.y - r.width),
                ];
                const bodyStart = Math.max(commonTop, headerLow.length ? p.height - Math.min(...headerLow) : 0);
                const before = (top: number, kind = 'x') => {
                    if (cur === null) {
                        if (!continuous) return twipsAbs(ownTop - bodyStart);
                        const seen = beforeStats.get(kind);
                        return seen?.length ? Math.round(median(seen)) : 120;
                    }
                    const v = Math.round(clamp(cur - top, 0, 400) * 20);
                    (beforeStats.get(kind) ?? beforeStats.set(kind, []).get(kind)!).push(v);
                    return v;
                };
                // Fondo de párrafo solo si el rectángulo abarca casi toda la línea; uno pequeño detrás de una palabra va como fondo de esa palabra
                // (si no, una etiqueta negra se convertiría en una barra negra de lado a lado que taparía el texto).
                const lineBg = (l: Line) => {
                    const cy = l.y + l.size * 0.3;
                    const r = [...p.rects]
                        .reverse()
                        .find((q) => l.left + 1 >= q.x && l.left + 1 <= q.x + q.w && cy >= q.y && cy <= q.y + q.h);
                    return r && r.w >= (l.right - l.left) * 0.8 ? r.color : undefined;
                };
                const shade = (bg?: string) => (bg ? { type: D.ShadingType.CLEAR, color: 'auto', fill: bg } : undefined);
                let para: Para | null = null;
                let heading: { level: number; runs: Run[]; first: Line; last: Line; center: boolean; bg?: string } | null = null;
                let rows: Item[][][] = [];

                const flushPara = () => {
                    if (!para) return;
                    // Justificado si casi todas las líneas (menos la última) llegan al borde derecho del texto de la página.
                    const body2 = para.rights.slice(0, -1);
                    const tol = Math.max(3, p.width * 0.01);
                    const edge = Math.max(...body2, 0); // borde derecho del propio párrafo (un resumen o cita puede ser más estrecho que la página)
                    // Con una sola línea completa (párrafo de 2 líneas), solo si acaba justo en el borde derecho del texto de la página.
                    const justified =
                        (body2.length >= 2 && body2.filter((r) => r >= edge - tol).length >= body2.length * 0.8) ||
                        (body2.length === 1 && Math.abs(body2[0] - colOf(para.first)[1]) < 1.5);
                    // Interlineado del PDF: mediana de la distancia entre líneas; si es mayor que el natural de Word, se fija como mínimo.
                    const diffs = para.ys.slice(1).map((y, i) => para!.ys[i] - y);
                    const pitch = diffs.length ? median(diffs) : 0;
                    const lead = pitch > para.first.size * LH * 1.03 ? pitch - para.first.size * LH : 0;
                    const tight = pitch > 0 && pitch < para.first.size * LH * 0.97;
                    // Sangría: la del borde izquierdo más cercano del párrafo (citas, listas, niveles de un índice) y la de la primera línea.
                    const origin = colOf(para.first)[0];
                    const single = para.lefts.length === 1 && para.first.left - origin <= 36;
                    const leftMin = single ? origin : Math.min(...para.lefts),
                        indentLeft = leftMin - origin,
                        firstLine = para.first.left - leftMin;
                    // Una sola línea corta entera en negrita ("Artículo 4.") o centrada sin puntuación final ("CAPÍTULO PRIMERO") funciona como
                    // título: no se separa del párrafo siguiente (así reparte las páginas el original).
                    const titleLike =
                        para.ys.length === 1 &&
                        para.first.text.length <= 90 &&
                        (para.runs.every((r) => r.bold || !r.text.trim()) || (para.center && !/[.,;:]$/.test(para.first.text)));
                    children.push(
                        new D.Paragraph({
                            widowControl: true,
                            keepNext: titleLike || undefined,
                            children: [...cb(), ...runsToDocx(para.runs)],
                            alignment: para.center ? D.AlignmentType.CENTER : justified ? D.AlignmentType.JUSTIFIED : undefined,
                            shading: shade(para.bg),
                            // Modo "mismas líneas": cada línea acaba en su salto, así que un poco de holgura a la derecha no cambia ningún corte y evita
                            // que una línea se parta si la fuente de Word mide algo más (Times de Adobe frente a Times New Roman). No en justificados:
                            // Word estiraría las líneas hasta la holgura.
                            indent: (() => {
                                const ind = {
                                    left: !para.center && indentLeft > 6 ? twips(indentLeft) : undefined,
                                    firstLine: !para.center && firstLine > 2 ? twips(firstLine) : undefined,
                                    right:
                                        keepLines && !justified && !para.center
                                            ? -Math.round(Math.min(18, (colOf(para.first)[1] - colOf(para.first)[0]) * 0.04) * 20)
                                            : undefined,
                                };
                                return Object.values(ind).some((v) => v !== undefined) ? ind : undefined;
                            })(),
                            spacing: {
                                before: before(
                                    topOf(para.first, lead),
                                    `p${Math.round(para.first.size)}${titleLike ? 't' : ''}${para.center ? 'c' : ''}`,
                                ),
                                after: 0,
                                // Interlineado del PDF: si es más amplio que el natural de Word, como mínimo; si es más apretado, exacto (si no, Word usaría el
                                // suyo, más amplio, y una columna o página llena se desbordaría).
                                ...(lead > 0
                                    ? { line: Math.round(pitch * 20), lineRule: D.LineRuleType.AT_LEAST }
                                    : tight
                                      ? { line: Math.round(pitch * 20), lineRule: D.LineRuleType.EXACT }
                                      : {}),
                            },
                        }),
                    );
                    cur = bottomOf(para.last);
                    para = null;
                };
                const flushHeading = () => {
                    if (!heading) return;
                    const level = [D.HeadingLevel.HEADING_1, D.HeadingLevel.HEADING_2, D.HeadingLevel.HEADING_3][heading.level - 1];
                    children.push(
                        new D.Paragraph({
                            heading: level,
                            children: [...cb(), ...runsToDocx(heading.runs, true)],
                            keepNext: true,
                            widowControl: true,
                            alignment: heading.center ? D.AlignmentType.CENTER : undefined,
                            shading: shade(heading.bg),
                            spacing: { before: before(topOf(heading.first), `h${heading.level}${heading.center ? 'c' : ''}`), after: 0 },
                        }),
                    );
                    cur = bottomOf(heading.last);
                    heading = null;
                };
                const flushRows = () => {
                    if (!rows.length) return;
                    if (rows.length === 1) {
                        // Una sola línea con huecos grandes: no es una tabla; se conserva el estilo de cada trozo (color, negrita…).
                        const runs = rows[0].flatMap((c, i) => {
                            const rs = toRuns(c);
                            return i ? [{ ...rs[0], text: '    ' + rs[0].text }, ...rs.slice(1)] : rs;
                        });
                        const f = rows[0].flat(),
                            size = Math.max(...f.map((i) => i.size)),
                            y = f[0].y;
                        children.push(
                            new D.Paragraph({
                                children: [...cb(), ...runsToDocx(runs)],
                                indent: slack(),
                                spacing: { before: before(y + size * 0.9, 'r'), after: 0 },
                            }),
                        );
                        cur = y - size * 0.25;
                    } else {
                        const cols = Math.max(...rows.map((r) => r.length));
                        const border = { style: D.BorderStyle.SINGLE, size: 4, color: 'BFBFBF' };
                        if (pendingColBreak) children.push(new D.Paragraph({ children: cb(), spacing: { before: 0, after: 0 } }));
                        children.push(
                            new D.Table({
                                width: { size: 100, type: D.WidthType.PERCENTAGE },
                                borders: {
                                    top: border,
                                    bottom: border,
                                    left: border,
                                    right: border,
                                    insideHorizontal: border,
                                    insideVertical: border,
                                },
                                rows: rows.map((r, ri) => {
                                    const ry = r.flat()[0].y,
                                        rsize = Math.max(...r.flat().map((i) => i.size));
                                    // La altura de la fila es la distancia a la siguiente: así se conserva el aire entre filas.
                                    const next = rows[ri + 1]?.flat()[0]?.y;
                                    return new D.TableRow({
                                        height:
                                            next !== undefined && ry - next > rsize * LH
                                                ? { value: Math.round((ry - next) * 20), rule: D.HeightRule.ATLEAST }
                                                : undefined,
                                        children: Array.from(
                                            { length: cols },
                                            (_, c) =>
                                                new D.TableCell({
                                                    shading: r[c]
                                                        ? shade(bgAt(p.rects, r[c][0].x + 1, r[c][0].y + r[c][0].size * 0.3))
                                                        : undefined,
                                                    children: [
                                                        new D.Paragraph({
                                                            children: r[c] ? runsToDocx(toRuns(r[c])) : [],
                                                            spacing: { before: ri === 0 ? before(ry + rsize * 0.9, 't') : 0, after: 0 },
                                                        }),
                                                    ],
                                                }),
                                        ),
                                    });
                                }),
                            }),
                        );
                        // Párrafo mínimo que Word exige detrás de una tabla.
                        children.push(
                            new D.Paragraph({ children: [], spacing: { before: 0, after: 0, line: 20, lineRule: D.LineRuleType.EXACT } }),
                        );
                        const lastRow = rows.at(-1)!.flat();
                        cur = lastRow[0].y - Math.max(...lastRow.map((i) => i.size)) * 0.25 - 1;
                    }
                    rows = [];
                };
                const flushAll = () => {
                    flushPara();
                    flushHeading();
                    flushRows();
                };

                const addImage = async (pl: Placement) => {
                    if (imageCount >= MAX_IMAGES) {
                        skippedImages = true;
                        return;
                    }
                    const raw = await loadRaw(p, pl).catch(() => null);
                    if (!raw) {
                        skippedImages = true;
                        return;
                    }
                    const hasAlpha =
                        raw.channels === 4 &&
                        (() => {
                            for (let i = 3; i < raw.data.length; i += 4) if (raw.data[i] < 250) return true;
                            return false;
                        })();
                    const format = hasAlpha || raw.width * raw.height < 200_000 ? 'png' : 'jpeg';
                    const data = await platform.encodeImage(raw, format).catch(() => null);
                    if (!data) {
                        skippedImages = true;
                        return;
                    }
                    flushAll();
                    const px = (pt: number) => Math.max(1, Math.round((pt * 96) / 72));
                    // Con texto al lado (sello junto al membrete, icono junto a un aviso): flotante en su x exacta y el texto la rodea. Si fuera en
                    // línea ocuparía su propio alto y empujaría todo hacia abajo.
                    const beside = lines.some(
                        (l) => l.y + l.size * 0.9 > pl.y + 2 && l.y < pl.y + pl.h - 2 && (l.right < pl.x - 2 || l.left > pl.x + pl.w + 2),
                    );
                    if (beside) {
                        const EMU = 12700; // por punto
                        children.push(
                            new D.Paragraph({
                                children: [
                                    ...cb(),
                                    new D.ImageRun({
                                        type: format === 'jpeg' ? 'jpg' : 'png',
                                        data,
                                        transformation: { width: px(pl.w), height: px(pl.h) },
                                        floating: {
                                            horizontalPosition: {
                                                relative: D.HorizontalPositionRelativeFrom.PAGE,
                                                offset: Math.round(pl.x * EMU),
                                            },
                                            verticalPosition: { relative: D.VerticalPositionRelativeFrom.PARAGRAPH, offset: 0 },
                                            wrap: { type: D.TextWrappingType.SQUARE, side: D.TextWrappingSide.BOTH_SIDES },
                                            margins: { left: 4 * EMU, right: 4 * EMU, top: 0, bottom: 0 },
                                        },
                                    }),
                                ],
                                spacing: { before: before(pl.y + pl.h, 'i'), after: 0, line: 20, lineRule: D.LineRuleType.EXACT },
                            }),
                        );
                        cur = pl.y + pl.h; // flota: lo siguiente se mide desde su borde superior
                        imageCount++;
                        return;
                    }
                    const wPt = Math.min(pl.w, p.gutter && pl.w <= p.width * 0.6 ? Math.max(50, p.gutter.l - minX) : contentWidthPt);
                    const hPt = pl.h * (wPt / pl.w);
                    // En línea, pero en su x: centrada si lo estaba; si no, con sangría desde el borde del texto (o de su columna).
                    const origin = useCols && imgCol(pl) === 2 ? gut!.r : minX;
                    const [oL, oR] = useCols && imgCol(pl) ? (imgCol(pl) === 1 ? [minX, gut!.l] : [gut!.r, maxX]) : [minX, maxX];
                    const centered = Math.abs(pl.x + pl.w / 2 - (oL + oR) / 2) < (oR - oL) * 0.04;
                    children.push(
                        new D.Paragraph({
                            children: [
                                ...cb(),
                                new D.ImageRun({
                                    type: format === 'jpeg' ? 'jpg' : 'png',
                                    data,
                                    transformation: { width: px(wPt), height: px(hPt) },
                                }),
                            ],
                            alignment: centered ? D.AlignmentType.CENTER : undefined,
                            indent: !centered && pl.x - origin > 6 ? { left: twips(pl.x - origin) } : undefined,
                            spacing: { before: before(pl.y + pl.h, 'i'), after: 0 },
                        }),
                    );
                    cur = pl.y + pl.h - hPt;
                    imageCount++;
                };

                // Líneas e imágenes en orden de lectura: de arriba abajo, o columna a columna si la página tiene dos.
                type Ev =
                    | { kind: 'line'; top: number; key: number; line: Line }
                    | { kind: 'image'; top: number; key: number; img: Placement }
                    | { kind: 'rule'; top: number; key: number; rule: Rule };
                const g = p.gutter;
                const imgCol = (i: Placement): 0 | 1 | 2 => (!g || i.w > p.width * 0.6 ? 0 : i.x + i.w / 2 < (g.l + g.r) / 2 ? 1 : 2);
                const imgKey = (i: Placement) => {
                    if (!g) return 0;
                    const c = imgCol(i);
                    // Va justo después de la última línea compatible que queda por encima de la imagen.
                    const above = lines.filter((l) => l.y >= i.y + i.h - 2 && (l.col === 0 || c === 0 || l.col === c));
                    return above.length ? Math.max(...above.map((l) => l.ord ?? 0)) + 0.5 : -1;
                };
                if (formPage[pi]) {
                    const PAGE = D.FrameAnchorType.PAGE;
                    // Marco anclado a la página: x desde el borde izquierdo, `top` en coordenadas PDF (desde abajo).
                    const frame = (x: number, top: number, w: number, h: number) => ({
                        type: 'absolute' as const,
                        position: { x: Math.round(x * 20), y: Math.round((p.height - top) * 20) },
                        width: Math.max(20, Math.round(w * 20)),
                        height: Math.max(20, Math.round(h * 20)),
                        anchor: { horizontal: PAGE, vertical: PAGE },
                        wrap: D.FrameWrap.NONE,
                        rule: D.HeightRule.EXACT,
                    });
                    const tight = { before: 0, after: 0, line: 20, lineRule: D.LineRuleType.EXACT };
                    // Fondos, luego filetes y casillas, y el texto encima.
                    // El interlineado exacto del párrafo vacío es la altura del rectángulo: si no, el sombreado solo cubriría una línea de 1 pt.
                    for (const r of p.rects)
                        children.push(
                            new D.Paragraph({
                                frame: frame(r.x, r.y + r.h, r.w, r.h),
                                shading: shade(r.color),
                                spacing: { before: 0, after: 0, line: Math.max(20, Math.round(r.h * 20)), lineRule: D.LineRuleType.EXACT },
                                children: [],
                            }),
                        );
                    for (const g2 of p.segs) {
                        const horiz = Math.abs(g2.y1 - g2.y2) < 0.01;
                        const border = {
                            style: D.BorderStyle.SINGLE,
                            size: Math.max(2, Math.round(g2.width * 8)),
                            color: g2.color,
                            space: 0,
                        };
                        children.push(
                            new D.Paragraph({
                                frame: horiz
                                    ? frame(g2.x1, g2.y1 + g2.width / 2, g2.x2 - g2.x1, 1)
                                    : frame(g2.x1 - g2.width / 2, g2.y2, 1, g2.y2 - g2.y1),
                                border: horiz ? { top: border } : { left: border },
                                spacing: tight,
                                children: [],
                            }),
                        );
                    }
                    for (const pl of p.images) {
                        const raw = await loadRaw(p, pl).catch(() => null);
                        const data = raw ? await platform.encodeImage(raw, raw.channels === 4 ? 'png' : 'jpeg').catch(() => null) : null;
                        if (!raw || !data) {
                            skippedImages = true;
                            continue;
                        }
                        children.push(
                            new D.Paragraph({
                                frame: frame(pl.x, pl.y + pl.h, pl.w, pl.h),
                                spacing: { before: 0, after: 0 },
                                children: [
                                    new D.ImageRun({
                                        type: raw.channels === 4 ? 'png' : 'jpg',
                                        data,
                                        transformation: {
                                            width: Math.max(1, Math.round((pl.w * 96) / 72)),
                                            height: Math.max(1, Math.round((pl.h * 96) / 72)),
                                        },
                                    }),
                                ],
                            }),
                        );
                    }
                    for (const l of lines) {
                        for (const cell of splitCells(l, 1.5)) {
                            const size = Math.max(...cell.map((i) => i.size));
                            const x = cell[0].x,
                                w = cell.at(-1)!.x + cell.at(-1)!.w - x;
                            children.push(
                                new D.Paragraph({
                                    // Un poco más ancho que el texto: las medidas de la fuente en Word no son idénticas y no debe partirse la línea.
                                    // Cada trozo a su propia línea base (una línea agrupada puede mezclar trozos a alturas algo distintas).
                                    frame: frame(x, cell[0].y + size * 0.905, w + size * 1.5, size * 1.2),
                                    spacing: { before: 0, after: 0 },
                                    children: runsToDocx(toRuns(cell)),
                                }),
                            );
                        }
                    }
                    // El salto de sección no puede quedar dentro de un marco: párrafo normal mínimo al final.
                    children.push(new D.Paragraph({ spacing: tight, children: [] }));
                }
                const events: Ev[] = formPage[pi]
                    ? []
                    : [
                          ...lines.map((l): Ev => ({ kind: 'line', top: l.y + l.size, key: l.ord ?? 0, line: l })),
                          ...p.images.map((i): Ev => ({ kind: 'image', top: i.y + i.h, key: imgKey(i), img: i })),
                          ...bodyRules.map((r): Ev => ({ kind: 'rule', top: r.y, key: 0, rule: r })),
                      ].sort((a, b) => (g ? a.key - b.key || b.top - a.top : b.top - a.top));

                for (const ev of events) {
                    if (useCols) {
                        const evSide = ev.kind === 'line' ? (ev.line.col ?? 0) : ev.kind === 'image' ? imgCol(ev.img) : 0;
                        const evGroup: 1 | 2 = evSide ? 2 : 1;
                        if (evGroup !== group) {
                            flushAll();
                            if (children.length) blocks.push({ cols: group, children });
                            children = [];
                            group = evGroup;
                            side = 0;
                            blockStartCur = cur;
                        }
                        if (evGroup === 2 && evSide === 2 && side !== 2) {
                            // Paso a la columna derecha: su primer elemento se mide desde el mismo punto que el de la izquierda.
                            flushAll();
                            pendingColBreak = true;
                            cur = blockStartCur;
                            side = 2;
                        } else if (evGroup === 2 && evSide === 1) side = 1;
                    }
                    if (ev.kind === 'image') {
                        await addImage(ev.img);
                        continue;
                    }
                    if (ev.kind === 'rule') {
                        if (rows.length) continue; // dentro de una tabla
                        flushAll();
                        children.push(ruleParagraph(ev.rule, before(ev.rule.y, 'l'), 'bottom'));
                        cur = ev.rule.y - ev.rule.width;
                        continue;
                    }
                    const line = ev.line;
                    // Entrada de índice ("Título . . . . . 12"): texto + tabulación derecha con relleno de puntos + número, en la posición del
                    // número original. Así los números quedan en columna y siguen alineados si se edita el título.
                    const toc = TOC_RE.exec(line.text);
                    if (toc && !rows.length) {
                        flushAll();
                        // Trozos separados por huecos grandes ("5.1      Request-Line"): cada uno tras una tabulación izquierda en su posición.
                        const segs = splitCells(line, 2).map((c) => ({ x: c[0].x, runs: toRuns(c) }));
                        // Se conserva solo el título: el texto hasta antes de los puntos (los puntos y el número pueden venir en el mismo trozo).
                        const joined = segs.map((sg) => sg.runs.map((r) => r.text).join('')).join(' ');
                        let keep = TOC_RE.exec(joined)?.[1].length ?? joined.length;
                        const kept: { x: number; runs: Run[] }[] = [];
                        for (const [k, sg] of segs.entries()) {
                            if (k > 0 && --keep <= 0) break;
                            const rs: Run[] = [];
                            for (const r of sg.runs) {
                                if (keep <= 0) break;
                                rs.push({ ...r, text: r.text.slice(0, keep) });
                                keep -= r.text.length;
                            }
                            if (rs.length) kept.push({ x: sg.x, runs: rs });
                            if (keep <= 0) break;
                        }
                        const lastSeg = kept.at(-1);
                        if (lastSeg)
                            lastSeg.runs[lastSeg.runs.length - 1] = {
                                ...lastSeg.runs.at(-1)!,
                                text: lastSeg.runs.at(-1)!.text.replace(/[\s.·…]+$/, ''),
                            };
                        const last = line.items.at(-1)!;
                        const numRun: Run = {
                            text: toc[2],
                            bold: last.bold,
                            italic: last.italic,
                            size: last.size,
                            family: last.family,
                            face: last.face,
                            color: last.color,
                        };
                        const tab = () => new D.TextRun({ children: [new D.Tab()] });
                        const kids: unknown[] = [...cb()];
                        kept.forEach((sg, k) => {
                            if (k) kids.push(tab());
                            kids.push(...runsToDocx(sg.runs));
                        });
                        kids.push(tab(), ...runsToDocx([numRun]));
                        const indentLeft = line.left - colOf(line)[0];
                        children.push(
                            new D.Paragraph({
                                children: kids,
                                tabStops: [
                                    ...kept.slice(1).map((sg) => ({ type: D.TabStopType.LEFT, position: twips(sg.x - leftPt) })),
                                    { type: D.TabStopType.RIGHT, position: twips(line.right - leftPt), leader: 'dot' },
                                ],
                                indent: indentLeft > 2 ? { left: twips(indentLeft) } : undefined,
                                spacing: { before: before(topOf(line), 'toc'), after: 0 },
                                widowControl: true,
                            }),
                        );
                        cur = bottomOf(line);
                        continue;
                    }
                    // Dentro de una tabla las columnas se detectan con huecos más pequeños (p. ej. una fila de correos pegados).
                    let cells = splitCells(line);
                    if (cells.length < 2 && rows.length) cells = splitCells(line, 1.2);

                    if (cells.length >= 2) {
                        flushPara();
                        flushHeading();
                        rows.push(cells);
                        continue;
                    }
                    flushRows();

                    const runs = toRuns(line.items);
                    const text = line.text;
                    // Centrada: simétrica respecto a la página y bastante más corta que una línea normal (el cuerpo y los bloques justificados también son simétricos).
                    const [cL, cR] = useCols && line.col ? colOf(line) : [0, p.width];
                    const center =
                        line.left > cL + (cR - cL) * 0.15 &&
                        Math.abs((line.left + line.right) / 2 - (cL + cR) / 2) < (cR - cL) * 0.03 &&
                        (lines.length < 4 || line.right - line.left < typicalWidth * 0.75);
                    const allBold = line.items.every((i) => i.bold);
                    const big = line.size >= body * 1.25;
                    const boldHeading =
                        allBold && text.length <= 90 && !/[.,;:]$/.test(text) && line.size >= body * 0.98 && !BULLET_RE.test(text);

                    // Título numerado en una fuente distinta de la del cuerpo (pdf.js no entrega el nombre, así que no se ve la negrita).
                    const numHeading =
                        NUM_HEAD_RE.test(text) &&
                        text.length <= 90 &&
                        !/[.,;:]$/.test(text) &&
                        line.size >= body * 0.98 &&
                        (line.size >= body * 1.1 || line.items.every((i) => i.font !== bodyFont));
                    if (big || boldHeading || numHeading) {
                        flushPara();
                        const depth = numHeading && !big ? text.match(/^\d+(\.\d+)*/)![0].split('.').length : 0;
                        const level = depth ? Math.min(3, depth + 1) : line.size >= body * 1.7 ? 1 : line.size >= body * 1.35 ? 2 : 3;
                        const wrapped =
                            heading &&
                            heading.last.right - heading.last.left >=
                                (useCols && line.col ? colOf(line)[1] - colOf(line)[0] : contentWidthPt) * 0.7;
                        if (
                            heading &&
                            wrapped &&
                            heading.level === level &&
                            heading.last.y - line.y < line.size * 1.7 &&
                            !NUM_HEAD_RE.test(text)
                        ) {
                            heading.runs.push({ ...runs[0], text: ' ' + runs[0].text }, ...runs.slice(1));
                            heading.last = line;
                        } else {
                            flushHeading();
                            heading = { level, runs, first: line, last: line, center, bg: lineBg(line) };
                        }
                        continue;
                    }
                    flushHeading();

                    if (BULLET_RE.test(text)) {
                        flushPara();
                        const stripped = runs.map((r, i) => (i === 0 ? { ...r, text: r.text.replace(BULLET_RE, '') } : r));
                        children.push(
                            new D.Paragraph({
                                children: [...cb(), ...runsToDocx(stripped)],
                                indent: slack(true),
                                bullet: { level: 0 },
                                shading: shade(lineBg(line)),
                                spacing: { before: before(topOf(line), 'b'), after: 0 },
                            }),
                        );
                        cur = bottomOf(line);
                        continue;
                    }

                    if (para) {
                        const prev = para.last;
                        const gap = prev.y - line.y;
                        const prevWidth = prev.right - prev.left;
                        // Salto intencionado: la primera palabra de esta línea habría cabido al final de la anterior (direcciones, membretes, firmas,
                        // listas de líneas cortas). En un párrafo que se parte solo, la palabra siguiente no cabía.
                        const firstWord = line.text.split(/\s+/)[0] ?? '',
                            it0 = line.items[0];
                        const firstWordW = it0 ? it0.w * Math.min(1, firstWord.length / Math.max(1, it0.s.trim().length)) : 0;
                        const roomLeft = typicalRight(prev) - prev.right;
                        // Una palabra partida con guion al final de la línea siempre sigue en el mismo párrafo.
                        const hyphenated = /\p{L}-$/u.test(prev.text);
                        const endsParagraph =
                            (prevWidth < typicalWidth * 0.7 && /[.:;!?…]$/.test(prev.text)) ||
                            (!hyphenated && firstWordW + line.size * 0.35 < roomLeft - 2);
                        const sizeChange = Math.abs(line.size - prev.size) / prev.size > 0.15;
                        const indented = line.left - para.left > line.size * 1.2;
                        // Sangría de primera línea: la línea vuelve a entrar respecto a la anterior, que ya era de continuación (no la primera).
                        const reIndented = para.lefts.length >= 2 && line.left - prev.left > line.size * 1.2;
                        if (gap > line.size * 1.75 || endsParagraph || sizeChange || indented || reIndented || (para.center && center))
                            flushPara();
                    }
                    if (para) {
                        const prevText = para.runs.at(-1)!.text;
                        const action =
                            /[a-záéíóúñãõçà-ÿ]-$/i.test(prevText) && /^[a-záéíóúñãõçà-ÿ]/i.test(runs[0].text)
                                ? hyphenAction(prevText, runs[0].text, vocab)
                                : 'space';
                        if (keepLines) {
                            // Mismo corte que el PDF: el guion se conserva y la línea siguiente empieza tras un salto manual.
                            para.runs.at(-1)!.text = prevText.replace(/\s+$/, '');
                            runs[0] = { ...runs[0], text: runs[0].text.replace(/^\s+/, ''), br: true };
                        } else if (action === 'join') para.runs.at(-1)!.text = prevText.slice(0, -1);
                        else if (action === 'space' && !/\s$/.test(prevText)) runs[0] = { ...runs[0], text: ' ' + runs[0].text };
                        para.runs.push(...runs);
                        para.last = line;
                        para.rights.push(line.right);
                        para.ys.push(line.y);
                        para.lefts.push(line.left);
                    } else {
                        para = {
                            runs,
                            first: line,
                            last: line,
                            left: line.left,
                            center,
                            rights: [line.right],
                            ys: [line.y],
                            lefts: [line.left],
                            bg: lineBg(line),
                        };
                    }
                }
                flushAll();
                if (children.length || !blocks.length)
                    blocks.push({ cols: group, children: children.length ? children : [new D.Paragraph({ children: [] })] }); // página vacía: se conserva

                // ---- Cabecera y pie de Word (texto repetido en los bordes de la página) ----
                const bodyWidthPt = p.width - leftPt - rightPt;
                // Campo PAGE bien formado: cinco ejecuciones con el mismo formato y el número como valor mostrado. Con una sola ejecución y sin
                // valor, Word y LibreOffice crean el valor con el formato por defecto (otro color y otra letra que "Página").
                const pageField = (r: Run, shown: string) => {
                    const font = fontName(r.family, r.face).replace(/[<>&"]/g, '');
                    const rpr =
                        `<w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}" w:eastAsia="${font}"/>${r.bold ? '<w:b/><w:bCs/>' : ''}${r.italic ? '<w:i/><w:iCs/>' : ''}` +
                        `${r.color ? `<w:color w:val="${r.color}"/>` : ''}<w:sz w:val="${Math.round(r.size * 2)}"/><w:szCs w:val="${Math.round(r.size * 2)}"/></w:rPr>`;
                    const run = (inner: string) =>
                        (D.ImportedXmlComponent.fromXmlString(`<w:r>${rpr}${inner}</w:r>`) as unknown as { root: unknown[] }).root[0];
                    return [
                        run('<w:fldChar w:fldCharType="begin"/>'),
                        run('<w:instrText xml:space="preserve"> PAGE </w:instrText>'),
                        run('<w:fldChar w:fldCharType="separate"/>'),
                        run(`<w:t>${shown}</w:t>`),
                        run('<w:fldChar w:fldCharType="end"/>'),
                    ];
                };
                const edgeRuns = (runs: Run[], ctr: { i: number; tok?: number }) =>
                    runs.flatMap((r) => {
                        const style = {
                            bold: r.bold || undefined,
                            italics: r.italic || undefined,
                            font: fontName(r.family, r.face),
                            size: Math.round(r.size * 2),
                            color: r.color,
                        };
                        // El número de página se pone como campo de Word para que siga bien aunque cambie la paginación; el resto del texto, entero.
                        const out: unknown[] = [];
                        let buf = '';
                        for (const part of r.text.split(/(\d+)/).filter(Boolean)) {
                            if (/^\d+$/.test(part) && ctr.i++ === ctr.tok) {
                                if (buf) out.push(new D.TextRun({ ...style, text: buf }));
                                buf = '';
                                out.push(...pageField(r, part));
                            } else buf += part;
                        }
                        if (buf) out.push(new D.TextRun({ ...style, text: buf }));
                        return out;
                    });
                const edgeLine = (l: Line, beforeTw = 0) => {
                    const ctr = { i: 0, tok: pageTok.get(norm(l.text)) };
                    const cells = splitCells(l);
                    if (cells.length >= 2 && cells.length <= 3) {
                        const kids: unknown[] = [];
                        cells.forEach((c, i) => {
                            if (i) kids.push(new D.TextRun({ children: [new D.Tab()] }));
                            kids.push(...edgeRuns(toRuns(c), ctr));
                        });
                        const mid = { type: D.TabStopType.CENTER, position: twips(bodyWidthPt / 2) };
                        const end = { type: D.TabStopType.RIGHT, position: twips(bodyWidthPt) };
                        return new D.Paragraph({
                            children: kids,
                            tabStops: cells.length === 3 ? [mid, end] : [end],
                            indent: { left: twips(l.left - minX) },
                            spacing: { before: beforeTw, after: 0 },
                        });
                    }
                    const centered = l.left > p.width * 0.15 && Math.abs((l.left + l.right) / 2 - p.width / 2) < p.width * 0.03;
                    const rightAligned = !centered && l.left > p.width * 0.5 && l.right >= maxX - p.width * 0.03;
                    return new D.Paragraph({
                        children: edgeRuns(toRuns(l.items), ctr),
                        alignment: centered ? D.AlignmentType.CENTER : rightAligned ? D.AlignmentType.RIGHT : undefined,
                        indent: !centered && !rightAligned && l.left - minX > 10 ? { left: twips(l.left - minX) } : undefined,
                        spacing: { before: beforeTw, after: 0 },
                    });
                };
                const edgeImage = async (pl: Placement) => {
                    const key = `${Math.round(pl.w)}x${Math.round(pl.h)}`;
                    if (!edgeImages.has(key)) {
                        const raw = await loadRaw(p, pl).catch(() => null);
                        const alpha = !!raw && raw.channels === 4;
                        const format: 'jpeg' | 'png' = alpha || !raw || raw.width * raw.height < 200_000 ? 'png' : 'jpeg';
                        const data = raw ? await platform.encodeImage(raw, format).catch(() => null) : null;
                        edgeImages.set(key, data ? { data, format } : null);
                    }
                    const img = edgeImages.get(key);
                    if (!img) return null;
                    const wPt = Math.min(pl.w, bodyWidthPt);
                    const mid = pl.x + pl.w / 2;
                    return new D.Paragraph({
                        alignment:
                            Math.abs(mid - p.width / 2) < p.width * 0.05
                                ? D.AlignmentType.CENTER
                                : mid > p.width * 0.6
                                  ? D.AlignmentType.RIGHT
                                  : undefined,
                        children: [
                            new D.ImageRun({
                                type: img.format === 'jpeg' ? 'jpg' : 'png',
                                data: img.data,
                                transformation: {
                                    width: Math.max(1, Math.round((wPt * 96) / 72)),
                                    height: Math.max(1, Math.round((pl.h * (wPt / pl.w) * 96) / 72)),
                                },
                            }),
                        ],
                    });
                };
                const edgeContent = async (which: 'header' | 'footer') => {
                    const ls = which === 'header' ? p.header : p.footer;
                    const imgs = which === 'header' ? p.headerImages : p.footerImages;
                    const rs = (which === 'header' ? headerRules : footerRules).sort((a, b) => b.y - a.y);
                    const key = [
                        ...rs.map((r) => `rule:${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.w)},${r.color}`),
                        ...ls.map((l) => l.text.replace(/\d+/g, '#')),
                        ...imgs.map((i) => `img:${Math.round(i.w)}x${Math.round(i.h)}@${Math.round(i.x / 8)},${Math.round(i.y / 8)}`),
                    ].join('|');
                    if (key === edgeState[which]) return undefined; // igual que la sección anterior: se hereda
                    edgeState[which] = key;
                    const kids: unknown[] = [];
                    for (const im of imgs) {
                        const para = await edgeImage(im);
                        if (para) kids.push(para);
                    }
                    if (which === 'header') {
                        // Cada línea a su distancia real de lo anterior (la imagen, si la hay, va primero).
                        let prev: number | null = imgs.length ? Math.min(...imgs.map((i) => i.y)) : null;
                        for (const l of ls) {
                            kids.push(edgeLine(l, prev === null ? 0 : twips(prev - topOf(l))));
                            prev = bottomOf(l);
                        }
                        // Filete bajo el texto de la cabecera, a su distancia real.
                        const bottoms = [...ls.map(bottomOf), ...imgs.map((i) => i.y)];
                        const textBottom = bottoms.length ? Math.min(...bottoms) : undefined;
                        for (const r of rs) kids.push(ruleParagraph(r, textBottom === undefined ? 0 : twips(textBottom - r.y), 'bottom'));
                    } else {
                        // Filete sobre el texto del pie; el texto va a su distancia real debajo.
                        for (const r of rs) kids.push(ruleParagraph(r, 0, 'top'));
                        const topText = ls.length ? Math.max(...ls.map((l) => topOf(l))) : undefined;
                        ls.forEach((l, i) =>
                            kids.push(edgeLine(l, i === 0 && rs.length && topText !== undefined ? twips(rs.at(-1)!.y - topText) : 0)),
                        );
                    }
                    if (!kids.length) kids.push(new D.Paragraph({ children: [] })); // la página no tiene: se vacía lo heredado
                    return kids;
                };
                const mkPart = (which: 'header' | 'footer', kids: unknown[]) =>
                    which === 'header' ? new D.Header({ children: kids }) : new D.Footer({ children: kids });
                const empty = () => [new D.Paragraph({ children: [] })];
                const edge = async (which: 'header' | 'footer') => {
                    const kids = await edgeContent(which);
                    if (pi === 0) {
                        if (kids) sec0[which] = kids;
                        return kids;
                    }
                    if (!kids || hoisted[which] || edgeState[which] === '') return kids;
                    // Primera vez que una página posterior define una cabecera/pie distinta de la de la primera: esa pasa a ser la predeterminada
                    // de la sección 1 y la primera página conserva la suya (`titlePage`), también en las páginas que Word continúa en esa sección.
                    hoisted[which] = true;
                    sec0[which === 'header' ? 'hDefault' : 'fDefault'] = kids;
                    const s0 = sections[0] as { properties: Record<string, unknown>; headers?: unknown; footers?: unknown };
                    s0.properties.titlePage = true;
                    for (const w of ['header', 'footer'] as const) {
                        const def = w === 'header' ? (sec0.hDefault ?? sec0.header) : (sec0.fDefault ?? sec0.footer);
                        if (!def) continue;
                        s0[w === 'header' ? 'headers' : 'footers'] = { default: mkPart(w, def), first: mkPart(w, sec0[w] ?? empty()) };
                    }
                    return undefined; // las demás secciones lo heredan
                };
                const headerKids = await edge('header');
                const footerKids = await edge('footer');
                const hl = p.header,
                    fl = p.footer;
                const headerTops = [...hl.map((l) => l.y + l.size * 0.85), ...p.headerImages.map((i) => i.y + i.h)];
                const headerDist = headerTops.length ? p.height - Math.max(...headerTops) : 36;
                const footerDist = fl.length ? Math.min(...fl.map((l) => l.y)) - Math.max(...fl.map((l) => l.size)) * 0.25 : 36;
                const edgeMargin = (pt: number) => Math.round(clamp(pt, 12, 144) * 20);

                // Arriba/abajo: borde del contenido (texto o imagen), no su línea base, y sin el mínimo de 36 pt de los laterales.
                const bots = [...lines.map((l) => l.y - l.size * 0.25), ...p.images.map((i) => i.y)];
                const botY = bots.length ? Math.min(...bots) : 72;
                const tw = (pt: number) => Math.round(clamp(pt, 36, 144) * 20);
                const twV = (pt: number) => Math.round(clamp(pt, 18, 144) * 20);
                const pageProps = {
                    // Apaisada: la librería espera las medidas en vertical e intercambia ancho y alto al marcarla como horizontal.
                    size:
                        p.width > p.height
                            ? {
                                  width: Math.round(p.height * 20),
                                  height: Math.round(p.width * 20),
                                  orientation: D.PageOrientation.LANDSCAPE,
                              }
                            : { width: Math.round(p.width * 20), height: Math.round(p.height * 20) },
                    margin: {
                        left: Math.round(leftPt * 20),
                        right: Math.round(rightPt * 20),
                        top: twV(commonTop),
                        bottom: twV(Math.min(botY, commonBottom)),
                        header: edgeMargin(headerDist),
                        footer: edgeMargin(footerDist),
                    },
                };
                blocks.forEach((bk, k) =>
                    sections.push({
                        properties: {
                            // Si la página anterior llegaba hasta abajo, el texto sigue sin salto forzado: si Word reparte el texto en más
                            // líneas que el PDF, no queda una página casi vacía por cada página original. Los bloques siguientes de la página, seguidos.
                            type:
                                k > 0 || (pi > 0 && pageFull[pi - 1] && !formPage[pi]) ? D.SectionType.CONTINUOUS : D.SectionType.NEXT_PAGE,
                            page:
                                k === 0 && pi === 0 && pageOffset !== 0
                                    ? { ...pageProps, pageNumbers: { start: 1 + pageOffset } }
                                    : pageProps,
                            ...(bk.cols === 2 && colDef ? { column: colDef } : {}),
                        },
                        ...(k === 0 && headerKids ? { headers: { default: new D.Header({ children: headerKids }) } } : {}),
                        ...(k === 0 && footerKids ? { footers: { default: new D.Footer({ children: footerKids }) } } : {}),
                        children: bk.children,
                    }),
                );
                onProgress(0.6 + ((pi + 1) / pages.length) * 0.4);
            }

            const doc = new D.Document({
                creator: 'Foldyo',
                title: base,
                styles: { default: { document: { run: { font: 'Arial', size: Math.round(body * 2) } } } },
                sections,
            });
            const buffer: ArrayBuffer = await D.Packer.toArrayBuffer(doc);
            const notice = garbled ? 'text-garbled' : usedOcr ? 'ocr-used' : skippedImages ? 'images-skipped' : undefined;
            try {
                await pdf.loadingTask.destroy();
            } catch {
                /* ignorar */
            }
            return [{ name: `${base}.docx`, type: DOCX_MIME, buffer, notice }];
        } finally {
            if (ocr) await (ocr as OcrEngine).terminate().catch(() => undefined);
        }
    };
}
