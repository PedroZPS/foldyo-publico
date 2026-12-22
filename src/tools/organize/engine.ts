import { PDFDocument, degrees } from 'pdf-lib';
import type { InputFile, OutputFile, ToolRunner } from '../../core/types';
import { toArrayBuffer } from '../../core/bytes.ts';

/** Una página del resultado: de qué archivo (índice), qué página (base 0) y cuánto girarla además (múltiplo de 90). */
export type PlanPage = [file: number, page: number, rotate: number];

/** La interfaz manda el plan como JSON en `options.plan` (las opciones solo admiten valores simples). */
export function readPlan(raw: unknown): PlanPage[] {
    if (typeof raw !== 'string' || !raw) throw new Error('INVALID_PLAN');
    const plan = JSON.parse(raw) as unknown;
    if (!Array.isArray(plan)) throw new Error('INVALID_PLAN');
    for (const p of plan) {
        if (!Array.isArray(p) || p.length !== 3 || !p.every(Number.isInteger) || p[2] % 90 !== 0) throw new Error('INVALID_PLAN');
    }
    if (plan.length === 0) throw new Error('NO_PAGES');
    return plan as PlanPage[];
}

const turn = (current: number, extra: number) => degrees((((current + extra) % 360) + 360) % 360);

/**
 * Arma un PDF con las páginas del plan, en ese orden y con esos giros.
 * Si es un solo archivo y el plan conserva el orden (solo gira o quita páginas), se edita el documento
 * en su sitio: así se mantienen marcadores, metadatos y formularios, que copyPages no lleva.
 */
export async function assemble(files: InputFile[], plan: PlanPage[], onProgress: (f: number) => void): Promise<Uint8Array> {
    const docs = await Promise.all(files.map((f) => PDFDocument.load(f.buffer)));
    for (const [f, p] of plan) {
        if (!docs[f] || p < 0 || p >= docs[f].getPageCount()) throw new Error('INVALID_PLAN');
    }
    const inPlace = files.length === 1 && plan.every(([, p], i) => i === 0 || p > plan[i - 1][1]);

    if (inPlace) {
        const doc = docs[0];
        const keep = new Map(plan.map(([, p, r]) => [p, r]));
        // Primero girar y después quitar (de atrás hacia delante): así los índices del plan siguen valiendo
        const pagesBefore = doc.getPages();
        keep.forEach((r, p) => {
            if (r) pagesBefore[p].setRotation(turn(pagesBefore[p].getRotation().angle, r));
        });
        for (let i = pagesBefore.length - 1; i >= 0; i--) {
            if (!keep.has(i)) doc.removePage(i);
        }
        onProgress(0.9);
        return doc.save();
    }

    const out = await PDFDocument.create();
    for (let i = 0; i < plan.length; i++) {
        const [f, p, r] = plan[i];
        const [page] = await out.copyPages(docs[f], [p]);
        if (r) page.setRotation(turn(page.getRotation().angle, r));
        out.addPage(page);
        onProgress(((i + 1) / plan.length) * 0.9);
    }
    return out.save();
}

const baseName = (f: InputFile) => f.name.replace(/\.pdf$/i, '');

/** Girar y Eliminar páginas: un archivo, editado según el plan. */
export function createOrganizeRunner(suffix: string): ToolRunner {
    return async (files, options, onProgress) => {
        const plan = readPlan(options.plan);
        const bytes = await assemble(files, plan, onProgress);
        return [
            { name: `${baseName(files[0])}-${suffix}.pdf`, type: 'application/pdf', buffer: toArrayBuffer(bytes) },
        ] satisfies OutputFile[];
    };
}

export const rotateJs = createOrganizeRunner('rotated');
export const deletePagesJs = createOrganizeRunner('edited');
