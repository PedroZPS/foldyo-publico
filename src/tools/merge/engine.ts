import { PDFDocument } from 'pdf-lib';
import type { ToolRunner } from '../../core/types';
import { toArrayBuffer } from '../../core/bytes.ts';
import { assemble, readPlan } from '../organize/engine.ts';

export const mergeJs: ToolRunner = async (files, options, onProgress) => {
    // Modo páginas: la interfaz manda el orden, giro y páginas quitadas de cada archivo
    if (options.plan) {
        const bytes = await assemble(files, readPlan(options.plan), onProgress);
        return [{ name: 'foldyo-merged.pdf', type: 'application/pdf', buffer: toArrayBuffer(bytes) }];
    }
    const out = await PDFDocument.create();
    for (let i = 0; i < files.length; i++) {
        const src = await PDFDocument.load(files[i].buffer, { ignoreEncryption: false });
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
        onProgress((i + 1) / files.length);
    }
    const bytes = await out.save();
    return [{ name: 'foldyo-merged.pdf', type: 'application/pdf', buffer: toArrayBuffer(bytes) }];
};
