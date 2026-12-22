// Vista previa de PDF en el hilo principal: miniaturas de las tarjetas y el visor ampliado.
// pdf.js se importa la primera vez que hace falta (la portada y la página vacía no lo cargan);
// el análisis del PDF ocurre en el worker propio de pdf.js, aquí solo se dibuja a escala pequeña.

type PdfjsModule = typeof import('pdfjs-dist');
type PdfDoc = Awaited<ReturnType<PdfjsModule['getDocument']>['promise']>;

let pdfjsPromise: Promise<PdfjsModule> | null = null;

function loadPdfjs(): Promise<PdfjsModule> {
    pdfjsPromise ??= (async () => {
        const pdfjs = await import('pdfjs-dist/build/pdf.mjs');
        pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default as string;
        return pdfjs;
    })();
    return pdfjsPromise;
}

/** Documento abierto para un archivo; se reutiliza entre miniatura y visor. */
const docs = new WeakMap<File, Promise<PdfDoc>>();

export function openPdf(file: File): Promise<PdfDoc> {
    let p = docs.get(file);
    if (!p) {
        p = (async () => {
            const pdfjs = await loadPdfjs();
            const data = new Uint8Array(await file.arrayBuffer());
            return pdfjs.getDocument({
                data,
                verbosity: 0,
                standardFontDataUrl: `${location.origin}/pdfjs/standard_fonts/`,
                wasmUrl: `${location.origin}/pdfjs/wasm/`,
            }).promise;
        })();
        docs.set(file, p);
    }
    return p;
}

export function closePdf(file: File) {
    const p = docs.get(file);
    docs.delete(file);
    p?.then((d) => d.loadingTask.destroy()).catch(() => {});
}

/**
 * Dibuja una página en un canvas nuevo que cabe en `cssWidth` × `cssHeight` píxeles CSS
 * (sin alto: solo se ajusta al ancho). Nítido en pantallas HiDPI; el tamaño CSS queda en `style.width`.
 */
export async function renderPage(
    doc: PdfDoc,
    pageNo: number,
    cssWidth: number,
    cssHeight = Infinity,
    extraRotation = 0,
): Promise<HTMLCanvasElement> {
    const page = await doc.getPage(pageNo);
    const rotation = (((page.rotate + extraRotation) % 360) + 360) % 360;
    const base = page.getViewport({ scale: 1, rotation });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const fit = Math.min(cssWidth / base.width, cssHeight / base.height);
    const viewport = page.getViewport({ scale: fit * dpr, rotation });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    canvas.style.width = `${Math.round(base.width * fit)}px`;
    await page.render({ canvas, viewport }).promise;
    page.cleanup();
    return canvas;
}

export interface Thumb {
    url: string;
    pages: number;
}

// Una miniatura a la vez: con muchos archivos no se satura la memoria ni el worker de pdf.js.
let queue: Promise<unknown> = Promise.resolve();

/** Miniatura de una página (la primera por defecto) como URL blob: (o de la propia imagen). Lanza error si el PDF no se puede abrir. */
// `wanted` se consulta justo antes de dibujar: si el archivo ya se quitó o la página salió de pantalla, se salta.
export function makeThumb(file: File, cssWidth = 180, pageNo = 1, wanted: () => boolean = () => true): Promise<Thumb> {
    if (file.type.startsWith('image/')) return Promise.resolve({ url: URL.createObjectURL(file), pages: 1 });
    const job = queue.then(async () => {
        if (!wanted()) throw new Error('CANCELLED');
        const doc = await openPdf(file);
        const canvas = await renderPage(doc, pageNo, cssWidth);
        const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
        canvas.width = canvas.height = 0;
        if (!blob) throw new Error('THUMB_FAILED');
        return { url: URL.createObjectURL(blob), pages: doc.numPages };
    });
    queue = job.catch(() => {});
    return job;
}
