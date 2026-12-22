import type { ToolOptions } from '../../core/types';

/**
 * `ppi`: resolución máxima con que se guarda cada imagen según el tamaño al que se dibuja en la página; `maxSide` es el tope en píxeles.
 * `drawingGain`: un dibujo o captura (pocos colores) solo se pasa a JPEG si el resultado pesa como mucho esta fracción del original;
 * en Equilibrado se exige un 25 % de ahorro para no emborronar texto por una ganancia mínima. Suave no los convierte.
 */
export const LEVELS = {
    light: { quality: 0.85, maxSide: 2400, ppi: 220, drawingGain: 0 },
    balanced: { quality: 0.7, maxSide: 1600, ppi: 140, drawingGain: 0.75 },
    strong: { quality: 0.5, maxSide: 1000, ppi: 100, drawingGain: 0.95 },
} as const;
export type Level = keyof typeof LEVELS;

/** Solo se sustituye una imagen si la nueva pesa al menos un 5 % menos. */
export const MIN_IMAGE_GAIN = 0.95;
/** Si el PDF final no pesa al menos un 2 % menos, se devuelve el original. */
export const MIN_FILE_GAIN = 0.98;

/** Rango que recorre la búsqueda del tamaño objetivo. */
export const TARGET_RANGE = { quality0: 0.85, quality1: 0.35, side0: 2400, side1: 700, ppi0: 220, ppi1: 90 };
export const TARGET_STEPS = 7;

/** Tamaño objetivo en bytes (la opción `target` va en KB); null si no se pidió. */
export function targetOf(options: ToolOptions): number | null {
    const kb = Number(options.target);
    return Number.isFinite(kb) && kb > 0 ? Math.round(kb * 1024) : null;
}

export function levelOf(options: ToolOptions): Level {
    const v = String(options.level ?? 'balanced');
    return v in LEVELS ? (v as Level) : 'balanced';
}
