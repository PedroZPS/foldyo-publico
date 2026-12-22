/// <reference lib="webworker" />
import type { ToolId, ToolRunner, WorkerRequest, WorkerResponse } from '../core/types';
import { mergeJs } from '../tools/merge/engine';
import { splitJs } from '../tools/split/engine';
import { rotateJs, deletePagesJs } from '../tools/organize/engine';
import { imagesToPdfJs } from '../tools/images-to-pdf/engine';
import { createCompressRunner } from '../tools/compress/engine';
import { canvasCodec, canvasEncodeDecoded, canvasRawCodec } from '../tools/compress/canvas-codec';
import { createJpxCodec } from '../tools/compress/jpx';
import { createPdfToWord, type Libs } from '../tools/pdf-to-word/engine';
import { browserPlatform } from '../tools/pdf-to-word/platform-browser';

// pdf.js y docx pesan bastante: se cargan solo cuando se usa PDF a Word (importación dinámica = trozo aparte).
async function loadWordLibs(): Promise<Libs> {
    const pdfjs = await import('pdfjs-dist/build/pdf.mjs');
    const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default as string;
    pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    const docx = await import('docx');
    // En un worker no hay document.fonts: los glifos se dibujan como trazos (si no, una página dibujada para OCR saldría sin texto).
    // Las fuentes estándar no incrustadas (Times, Helvetica…) se sirven desde el propio sitio (ver scripts/copy-ocr-assets.mjs).
    return {
        pdfjs,
        docx,
        docOptions: { disableFontFace: true, useSystemFonts: false, standardFontDataUrl: `${self.location.origin}/pdfjs/standard_fonts/` },
    };
}

// JPEG2000: pdf.js (solo si el PDF trae una imagen JPEG2000) con el decodificador openjpeg en WASM, servido desde el propio sitio.
async function loadJpxPdfjs() {
    const pdfjs = await import('pdfjs-dist/build/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default as string;
    // useWorkerFetch: sin él pdf.js lee `document.baseURI` para cargar el WASM, y en un worker no existe `document`.
    return {
        pdfjs,
        docOptions: { useWorkerFetch: true, wasmUrl: `${self.location.origin}/pdfjs/wasm/`, verbosity: 0 },
    };
}

// Punto único donde se elige el motor de cada herramienta.
// Para pasar una herramienta a Rust/WASM se cambia solo la entrada correspondiente.
const RUNNERS: Record<ToolId, ToolRunner> = {
    merge: mergeJs,
    compress: createCompressRunner(canvasCodec, canvasRawCodec, createJpxCodec(loadJpxPdfjs as never, canvasEncodeDecoded)),
    'pdf-to-word': createPdfToWord(loadWordLibs, browserPlatform),
    split: splitJs,
    rotate: rotateJs,
    'delete-pages': deletePagesJs,
    'images-to-pdf': imagesToPdfJs,
};

const post = (msg: WorkerResponse, transfer: Transferable[] = []) =>
    (self as unknown as DedicatedWorkerGlobalScope).postMessage(msg, transfer);

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
    const { id, tool, files, options } = e.data;
    try {
        const run = RUNNERS[tool];
        if (!run) throw new Error('UNKNOWN_TOOL');
        const out = await run(files, options, (value) => post({ id, type: 'progress', value }));
        post(
            { id, type: 'done', files: out },
            out.map((f) => f.buffer),
        );
    } catch (err) {
        post({ id, type: 'error', message: err instanceof Error ? err.message : String(err) });
    }
};
