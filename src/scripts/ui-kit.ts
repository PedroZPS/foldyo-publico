// Piezas de interfaz compartidas por la herramienta, las cuadrículas de páginas y el visor.
// Arriba, texto y marcado sin DOM (se pueden probar en Node); abajo, lo que crea elementos.

/** Sustituye {nombre} por su valor: fmt('Página {n}', { n: 3 }). */
export const fmt = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));

export const prettySize = (bytes: number) =>
    bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const svg = (d: string) =>
    `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

export const ICONS = {
    zoom: svg('<circle cx="11" cy="11" r="6.5"></circle><path d="m20 20-4.2-4.2M11 8.5v5M8.5 11h5"></path>'),
    remove: svg('<path d="M6 6l12 12M18 6 6 18"></path>'),
    before: svg('<path d="m15 6-6 6 6 6"></path>'),
    after: svg('<path d="m9 6 6 6-6 6"></path>'),
    rotateRight: svg('<path d="M20 11a8 8 0 1 0-2.3 5.7"></path><path d="M20 4v7h-7"></path>'),
    rotateLeft: svg('<path d="M4 11a8 8 0 1 1 2.3 5.7"></path><path d="M4 4v7h7"></path>'),
    trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"></path>'),
    restore: svg('<path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.6"></path><path d="M4 4v4.6h4.6"></path>'),
    file: '<svg aria-hidden="true" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"></path><path d="M14 3v5h5"></path></svg>',
};

/** Acciones sobre una miniatura: siempre visibles en táctil; con ratón, al pasar por encima o con foco. */
export const HOVER_ONLY =
    'transition [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100';

// Clases literales: Tailwind solo genera las que ve escritas
const SPINNER_SIZE = { sm: 'h-5 w-5', md: 'h-6 w-6' };

/** Marcado de la ruedita de carga de una miniatura. */
export const spinner = (size: keyof typeof SPINNER_SIZE = 'sm') =>
    `<span class="${SPINNER_SIZE[size]} animate-spin rounded-full border-2 border-line-strong border-t-brand-600 motion-reduce:animate-none"></span>`;

/**
 * Botón redondo de icono sobre una tarjeta (`.card-btn`). `target` completa la etiqueta accesible
 * ("Quitar: contrato.pdf"); el `title` es solo la acción.
 */
export function cardButton(
    label: string,
    icon: string,
    target: string,
    onClick: () => void,
    opts: { disabled?: boolean; extra?: string } = {},
) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = opts.extra ? `card-btn ${opts.extra}` : 'card-btn';
    b.innerHTML = icon;
    b.title = label;
    b.setAttribute('aria-label', `${label}: ${target}`);
    b.disabled = !!opts.disabled;
    b.addEventListener('click', onClick);
    return b;
}
