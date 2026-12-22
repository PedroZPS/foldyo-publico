// Decide si se ofrece analítica según el país del visitante (solo fuera de las regiones que exigen consentimiento previo estricto).
// Regla: NO se ofrece analítica (ni banner de cookies) en el EEE, el Reino Unido, Suiza, Gibraltar ni las dependencias de la Corona, y tampoco cuando no se
// puede determinar el país (falla cerrado). Código puro, sin dependencias, para poder probarlo en Node.

/** UE-27 + territorios de ultramar/regiones integradas que Cloudflare puede devolver con su propio código. */
const EU = [
    'AT',
    'BE',
    'BG',
    'HR',
    'CY',
    'CZ',
    'DK',
    'EE',
    'FI',
    'FR',
    'DE',
    'GR',
    'HU',
    'IE',
    'IT',
    'LV',
    'LT',
    'LU',
    'MT',
    'NL',
    'PL',
    'PT',
    'RO',
    'SK',
    'SI',
    'ES',
    'SE',
    'GP',
    'MQ',
    'GF',
    'RE',
    'YT',
    'AX', // Guadalupe, Martinica, Guayana Francesa, Reunión, Mayotte, Åland
];
/** Resto del Espacio Económico Europeo. */
const EEA_EXTRA = ['IS', 'LI', 'NO'];
/** Reino Unido (UK GDPR / PECR). */
const UK = ['GB'];
/**
 * Territorios europeos con régimen propio equivalente o vinculado: Suiza (nLPD), Gibraltar y las dependencias
 * de la Corona (Jersey, Guernsey, Isla de Man). Se excluyen por prudencia y simplicidad: sin analítica ni banner.
 */
const OTHER_EUROPE = ['CH', 'GI', 'JE', 'GG', 'IM'];

export const EEA_UK = new Set<string>([...EU, ...EEA_EXTRA, ...UK, ...OTHER_EUROPE]);

/** Extrae el código de país de la respuesta de `/cdn-cgi/trace` de Cloudflare (línea `loc=XX`). */
export function parseTraceLoc(text: string): string | null {
    const m = /^loc=([A-Za-z]{2})\s*$/m.exec(text);
    return m ? m[1].toUpperCase() : null;
}

/** true solo si el país es conocido y no pertenece al EEE ni al Reino Unido. */
export function analyticsAllowedFor(loc: string | null | undefined): boolean {
    if (!loc) return false;
    const code = loc.toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return false;
    if (code === 'XX' || code === 'T1') return false; // desconocido / red Tor
    return !EEA_UK.has(code);
}
