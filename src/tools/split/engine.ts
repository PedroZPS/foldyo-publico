import { PDFDocument } from 'pdf-lib';
import type { OutputFile, ToolRunner } from '../../core/types';
import { toArrayBuffer } from '../../core/bytes.ts';

/** "1-3, 5, 8-10" -> [[0,1,2],[4],[7,8,9]] (índices base 0). Lanza Error si es inválido. */
export function parseRanges(input: string, pageCount: number): number[][] {
    const groups: number[][] = [];
    const parts = input
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    if (parts.length === 0) throw new Error('INVALID_RANGE');
    for (const part of parts) {
        const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(part);
        if (!m) throw new Error('INVALID_RANGE');
        const from = parseInt(m[1], 10);
        const to = m[2] ? parseInt(m[2], 10) : from;
        if (from < 1 || to < from || to > pageCount) throw new Error('INVALID_RANGE');
        const g: number[] = [];
        for (let p = from; p <= to; p++) g.push(p - 1);
        groups.push(g);
    }
    return groups;
}

export const splitJs: ToolRunner = async (files, options, onProgress) => {
    const file = files[0];
    const src = await PDFDocument.load(file.buffer);
    const total = src.getPageCount();
    const base = file.name.replace(/\.pdf$/i, '');

    const groups: number[][] =
        options.mode === 'ranges' ? parseRanges(String(options.ranges ?? ''), total) : src.getPageIndices().map((i) => [i]);

    const outputs: OutputFile[] = [];
    for (let i = 0; i < groups.length; i++) {
        const doc = await PDFDocument.create();
        const pages = await doc.copyPages(src, groups[i]);
        pages.forEach((p) => doc.addPage(p));
        const bytes = await doc.save();
        const g = groups[i];
        const label = g.length === 1 ? `${g[0] + 1}` : `${g[0] + 1}-${g[g.length - 1] + 1}`;
        outputs.push({
            name: `${base}-${label}.pdf`,
            type: 'application/pdf',
            buffer: toArrayBuffer(bytes),
        });
        onProgress((i + 1) / groups.length);
    }
    return outputs;
};
