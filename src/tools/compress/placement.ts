import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef, decodePDFRawStream } from 'pdf-lib';
import { N } from './pdf-objects.ts';

/**
 * A qué tamaño se dibuja cada imagen en las páginas (en puntos, 1/72 de pulgada).
 * Con eso se calcula su resolución real (ppi) y se puede reducir lo que sobra para la pantalla o la impresión.
 * Solo se mide lo que se puede leer con seguridad: si algo no cuadra, no se devuelve nada y la imagen se trata sin esta ayuda.
 */
export interface Placement {
    /** El mayor ancho y el mayor alto con que se dibuja (si se usa varias veces, gana el más grande). */
    widthPt: number;
    heightPt: number;
}

type Matrix = [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

/** Producto m × n (m se aplica primero), como pide el operador `cm`. */
function mul(m: Matrix, n: Matrix): Matrix {
    return [
        m[0] * n[0] + m[1] * n[2],
        m[0] * n[1] + m[1] * n[3],
        m[2] * n[0] + m[3] * n[2],
        m[2] * n[1] + m[3] * n[3],
        m[4] * n[0] + m[5] * n[2] + n[4],
        m[4] * n[1] + m[5] * n[3] + n[5],
    ];
}

/** Por encima de esto no se analiza (un PDF vectorial enorme tardaría más de lo que ahorra). */
const MAX_CONTENT_BYTES = 40_000_000;
const MAX_FORM_DEPTH = 8;

const WS = new Set([0, 9, 10, 12, 13, 32]);
const DELIM = new Set([...'()<>[]{}/%'].map((c) => c.charCodeAt(0)));
const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)$/;
const latin1 = (b: Uint8Array) => String.fromCharCode(...b);

interface Operation {
    op: string;
    args: (number | string)[];
}

/** Lee un flujo de contenido y devuelve sus operadores con los operandos (números y nombres; el resto se ignora). */
function* operations(b: Uint8Array): Generator<Operation> {
    const n = b.length;
    let i = 0;
    let args: (number | string)[] = [];
    while (i < n) {
        const c = b[i];
        if (WS.has(c)) {
            i++;
            continue;
        }
        if (c === 0x25) {
            while (i < n && b[i] !== 10 && b[i] !== 13) i++;
            continue;
        } // % comentario
        if (c === 0x2f) {
            // /Nombre
            let j = i + 1;
            while (j < n && !WS.has(b[j]) && !DELIM.has(b[j])) j++;
            args.push(latin1(b.subarray(i + 1, j)));
            i = j;
            continue;
        }
        if (c === 0x28) {
            // (cadena) con paréntesis anidados y escapes
            let depth = 1;
            i++;
            while (i < n && depth > 0) {
                if (b[i] === 0x5c) i += 2;
                else {
                    if (b[i] === 0x28) depth++;
                    else if (b[i] === 0x29) depth--;
                    i++;
                }
            }
            continue;
        }
        if (c === 0x3c) {
            // << diccionario o <hex>
            if (b[i + 1] === 0x3c) {
                i += 2;
                continue;
            }
            while (i < n && b[i] !== 0x3e) i++;
            i++;
            continue;
        }
        if (c === 0x3e) {
            i += b[i + 1] === 0x3e ? 2 : 1;
            continue;
        }
        if (DELIM.has(c)) {
            i++;
            continue;
        } // [ ] { } ) sueltos
        let j = i;
        while (j < n && !WS.has(b[j]) && !DELIM.has(b[j])) j++;
        const tok = latin1(b.subarray(i, j));
        i = j;
        if (NUMBER.test(tok)) {
            args.push(Number(tok));
            continue;
        }
        if (tok === 'BI') {
            // imagen en línea: se salta hasta su EI
            let k = i;
            while (k < n - 1 && !(WS.has(b[k]) && b[k + 1] === 0x45 && b[k + 2] === 0x49 && (k + 3 >= n || WS.has(b[k + 3])))) k++;
            i = Math.min(n, k + 3);
            args = [];
            continue;
        }
        yield { op: tok, args };
        args = [];
    }
}

/** Mide el tamaño con que se dibuja cada imagen. Clave: referencia del objeto imagen ("12 0 R"). Vacío si no se pudo leer con seguridad. */
export function measurePlacements(doc: PDFDocument): Map<string, Placement> {
    const found = new Map<string, Placement>();
    let budget = MAX_CONTENT_BYTES;
    let ok = true;

    const streamBytes = (s: unknown): Uint8Array | null => {
        if (!(s instanceof PDFRawStream)) return null;
        try {
            const bytes = decodePDFRawStream(s).decode();
            budget -= bytes.length;
            if (budget < 0) ok = false;
            return bytes;
        } catch {
            return null; // filtro que pdf-lib no sabe leer: lo que haya dentro se trata sin medir
        }
    };

    const numbers = (arr: unknown): number[] | null => {
        if (!(arr instanceof PDFArray)) return null;
        const out: number[] = [];
        for (let i = 0; i < arr.size(); i++) {
            const v = arr.lookup(i);
            if (!(v instanceof PDFNumber)) return null;
            out.push(v.asNumber());
        }
        return out;
    };

    function walk(bytes: Uint8Array, resources: PDFDict | undefined, start: Matrix, path: Set<string>, depth: number) {
        const xobjects = resources?.lookupMaybe(N('XObject'), PDFDict);
        const stack: Matrix[] = [];
        let ctm = start;
        for (const { op, args } of operations(bytes)) {
            if (!ok) return;
            if (op === 'q') stack.push(ctm);
            else if (op === 'Q') {
                const prev = stack.pop();
                if (!prev) {
                    ok = false;
                    return;
                } // desequilibrio: algo se leyó mal, mejor no fiarse de nada
                ctm = prev;
            } else if (op === 'cm') {
                const m = args.slice(-6);
                if (m.length === 6 && m.every((x) => typeof x === 'number')) ctm = mul(m as Matrix, ctm);
            } else if (op === 'Do' && xobjects) {
                const name = args[args.length - 1];
                if (typeof name !== 'string') continue;
                const entry = xobjects.get(PDFName.of(name));
                const obj = entry instanceof PDFRef ? doc.context.lookup(entry) : entry;
                if (!(obj instanceof PDFRawStream)) continue;
                const subtype = obj.dict.get(N('Subtype'));
                if (subtype === N('Image') && entry instanceof PDFRef) {
                    const widthPt = Math.hypot(ctm[0], ctm[1]),
                        heightPt = Math.hypot(ctm[2], ctm[3]);
                    const key = entry.toString();
                    const prev = found.get(key);
                    found.set(key, { widthPt: Math.max(widthPt, prev?.widthPt ?? 0), heightPt: Math.max(heightPt, prev?.heightPt ?? 0) });
                } else if (subtype === N('Form') && entry instanceof PDFRef && depth < MAX_FORM_DEPTH && !path.has(entry.toString())) {
                    const inner = streamBytes(obj);
                    if (!inner) continue;
                    const matrix = numbers(obj.dict.lookup(N('Matrix')));
                    const innerResources = obj.dict.lookupMaybe(N('Resources'), PDFDict) ?? resources;
                    walk(
                        inner,
                        innerResources,
                        matrix && matrix.length === 6 ? mul(matrix as Matrix, ctm) : ctm,
                        new Set(path).add(entry.toString()),
                        depth + 1,
                    );
                }
            }
        }
    }

    for (const page of doc.getPages()) {
        const contents = page.node.Contents();
        const parts = contents instanceof PDFArray ? Array.from({ length: contents.size() }, (_, i) => contents.lookup(i)) : [contents];
        const chunks = parts.map(streamBytes).filter((x): x is Uint8Array => !!x);
        if (chunks.length === 0) continue;
        const bytes = new Uint8Array(chunks.reduce((s, c) => s + c.length + 1, 0));
        let o = 0;
        for (const c of chunks) {
            bytes.set(c, o);
            o += c.length;
            bytes[o++] = 10;
        }
        walk(bytes, page.node.Resources(), IDENTITY, new Set(), 0);
        if (!ok) return new Map();
    }
    return ok ? found : new Map();
}
