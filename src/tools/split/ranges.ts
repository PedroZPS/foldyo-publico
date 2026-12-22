// Rangos de páginas para la interfaz de Dividir: leer lo que el usuario escribe mientras escribe,
// y añadir o quitar una página al hacer clic sin perder cómo agrupó el resto.
// El motor sigue validando con parseRanges (engine.ts), que es estricto.

/** Grupo de páginas [desde, hasta], base 1 e inclusivo. Cada grupo será un archivo. */
export type Group = [number, number];

/**
 * Lectura tolerante para ir pintando mientras se escribe: devuelve los grupos válidos y cuántas partes
 * no lo son (fuera del documento, al revés o mal escritas), para avisar antes de que el motor las rechace.
 * Una parte vacía o "8-" a medio escribir no cuenta como error.
 */
export function parseRangesLoose(input: string, total: number): { groups: Group[]; invalid: number } {
    const groups: Group[] = [];
    let invalid = 0;
    for (const part of input.split(',')) {
        if (!part.trim()) continue;
        const m = /^\s*(\d+)\s*(?:-\s*(\d*)\s*)?$/.exec(part);
        const from = m ? parseInt(m[1], 10) : 0;
        const to = m?.[2] ? parseInt(m[2], 10) : from;
        if (from >= 1 && from <= to && to <= total) groups.push([from, to]);
        else invalid++;
    }
    return { groups, invalid };
}

export function formatRanges(groups: Group[]): string {
    return groups.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(', ');
}

/** Índice del primer grupo que contiene la página, o -1. */
export function groupOf(groups: Group[], page: number): number {
    return groups.findIndex(([a, b]) => page >= a && page <= b);
}

/**
 * Quita la página de todos los grupos que la contengan (partiendo el grupo si queda en medio)
 * o, si no estaba, la añade: se pega al grupo vecino (y une los dos si los toca a ambos)
 * o forma un grupo nuevo en su posición.
 */
export function togglePage(groups: Group[], page: number): Group[] {
    if (groupOf(groups, page) >= 0) {
        return groups.flatMap(([a, b]): Group[] => {
            if (page < a || page > b) return [[a, b]];
            const out: Group[] = [];
            if (a < page) out.push([a, page - 1]);
            if (page < b) out.push([page + 1, b]);
            return out;
        });
    }
    const next = groups.map((g) => [...g] as Group);
    const before = next.findIndex(([, b]) => b === page - 1);
    const after = next.findIndex(([a]) => a === page + 1);
    if (before >= 0 && after >= 0) {
        next[before][1] = next[after][1];
        next.splice(after, 1);
    } else if (before >= 0) next[before][1] = page;
    else if (after >= 0) next[after][0] = page;
    else {
        const at = next.findIndex(([a]) => a > page);
        next.splice(at < 0 ? next.length : at, 0, [page, page]);
    }
    return next;
}
