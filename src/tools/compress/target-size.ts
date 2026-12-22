import { MIN_FILE_GAIN, TARGET_RANGE, TARGET_STEPS } from './levels.ts';
import type { Pass } from './pass.ts';
import type { PassParams } from './recompress.ts';

/** Resultado de buscar un tamaño objetivo. */
export type TargetResult = { kind: 'no-images' } | { kind: 'already-optimized' } | { kind: 'ok'; saved: Uint8Array; reached: boolean };

/** Parámetros del paso para t ∈ [0,1] (0 = mejor calidad, 1 = máxima compresión). */
function paramsAt(t: number): PassParams {
    const { quality0, quality1, side0, side1, ppi0, ppi1 } = TARGET_RANGE;
    const at = (a: number, b: number) => a + (b - a) * t;
    return { quality: at(quality0, quality1), maxSide: Math.round(at(side0, side1)), ppi: Math.round(at(ppi0, ppi1)), drawingGain: 0.95 };
}

/**
 * Tamaño objetivo: bisección de t, como mucho TARGET_STEPS pasos. Primero se prueba la máxima compresión
 * (si no llega, no hay nada más que hacer) y luego la mejor calidad, que a menudo ya basta.
 */
export async function searchTarget(
    originalBytes: number,
    targetBytes: number,
    runPass: (params: PassParams) => Promise<Pass>,
    onProgress: (fraction: number) => void,
): Promise<TargetResult> {
    let done = 0;
    const run = async (t: number) => {
        const r = await runPass(paramsAt(t));
        onProgress(Math.min(1, ++done / TARGET_STEPS));
        return r;
    };

    const smallest = await run(1);
    if (!smallest.found) return { kind: 'no-images' };
    if (!smallest.saved) return { kind: 'already-optimized' };
    if (smallest.saved.length > targetBytes) {
        if (smallest.saved.length >= originalBytes * MIN_FILE_GAIN) return { kind: 'already-optimized' };
        return { kind: 'ok', saved: smallest.saved, reached: false };
    }

    let best = smallest.saved,
        lo = 0,
        hi = 1;
    for (let i = 1; i < TARGET_STEPS && hi - lo > 0.05; i++) {
        const t = i === 1 ? 0 : (lo + hi) / 2;
        const r = await run(t);
        if (r.saved && r.saved.length <= targetBytes) {
            best = r.saved;
            hi = t;
            if (t === 0) break;
        } else lo = t;
    }
    return { kind: 'ok', saved: best, reached: true };
}
