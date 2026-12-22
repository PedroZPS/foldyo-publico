// Cuadrícula de páginas de Dividir: cada página con su miniatura, coloreada según el archivo
// en el que acabará. Las miniaturas se dibujan solo al entrar en pantalla.
import { makeThumb } from './pdf-preview';
import { groupOf, type Group } from '../tools/split/ranges';
import { cardButton, fmt, HOVER_ONLY, ICONS, spinner } from './ui-kit';

// Clases literales (Tailwind solo genera las que ve escritas). Un color por archivo de salida, en ciclo.
const RING = ['ring-indigo-500', 'ring-emerald-500', 'ring-amber-500', 'ring-rose-500', 'ring-sky-500', 'ring-violet-500'];
const CHIP = ['bg-indigo-500', 'bg-emerald-600', 'bg-amber-500', 'bg-rose-500', 'bg-sky-500', 'bg-violet-500'];

export interface PageGridOptions {
    file: File;
    pages: number;
    ui: Record<string, string>;
    /** Clic en una página: la interfaz decide (añadirla o quitarla de los rangos). */
    onToggle: (page: number) => void;
    onPreview: (page: number) => void;
}

export function createPageGrid(host: HTMLElement, opts: PageGridOptions) {
    const { file, pages, ui } = opts;
    const urls = new Map<number, string>();
    const cells: { li: HTMLLIElement; box: HTMLElement; btn: HTMLButtonElement; chip: HTMLElement }[] = [];
    let alive = true;
    const visible = new Set<number>();

    const ol = document.createElement('ol');
    ol.className = 'flex flex-wrap justify-center gap-x-4 gap-y-5';

    const io = new IntersectionObserver(
        (entries) => {
            for (const e of entries) {
                const n = Number((e.target as HTMLElement).dataset.page);
                if (!e.isIntersecting) {
                    visible.delete(n);
                    continue;
                }
                visible.add(n);
                if (urls.has(n) || (e.target as HTMLElement).dataset.loading) continue;
                (e.target as HTMLElement).dataset.loading = '1';
                makeThumb(file, 120, n, () => alive && visible.has(n)).then(
                    (t) => {
                        if (!alive) return URL.revokeObjectURL(t.url);
                        urls.set(n, t.url);
                        const img = document.createElement('img');
                        img.src = t.url;
                        img.alt = '';
                        img.draggable = false;
                        img.className = 'max-h-full max-w-full bg-white object-contain ring-1 ring-line';
                        cells[n - 1].box.replaceChildren(img);
                    },
                    () => delete (e.target as HTMLElement).dataset.loading, // cancelada: se reintenta al volver a verse
                );
            }
        },
        { rootMargin: '300px 0px' },
    );

    for (let n = 1; n <= pages; n++) {
        const li = document.createElement('li');
        li.dataset.page = String(n);
        li.className = 'group relative flex w-[calc(50%-0.5rem)] flex-col items-center gap-1.5 sm:w-36';

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'relative flex aspect-square w-full items-center justify-center rounded-xl bg-elevated p-2.5 transition';
        btn.setAttribute('aria-label', fmt(ui.pageN, { n }));
        const box = document.createElement('span');
        box.className = 'flex h-full w-full items-center justify-center';
        box.innerHTML = spinner();
        const chip = document.createElement('span');
        chip.className =
            'pointer-events-none absolute top-1.5 left-1.5 hidden h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-semibold text-white shadow';
        btn.append(box, chip);
        const wrap = document.createElement('div');
        wrap.className = 'relative w-full';
        btn.addEventListener('click', () => opts.onToggle(n));

        const zoom = cardButton(ui.preview, ICONS.zoom, fmt(ui.pageN, { n }), () => opts.onPreview(n), {
            extra: `absolute top-1.5 right-1.5 ${HOVER_ONLY}`,
        });

        const label = document.createElement('span');
        label.className = 'text-xs text-ink-3 tabular-nums';
        label.textContent = String(n);

        wrap.append(btn, zoom);
        li.append(wrap, label);
        ol.append(li);
        cells.push({ li, box, btn, chip });
        io.observe(li);
    }
    host.replaceChildren(ol);

    return {
        /** Pinta cada página según el modo: 'all' = una por archivo; 'ranges' = color del grupo, o atenuada si no entra. */
        update(mode: 'all' | 'ranges', groups: Group[]) {
            cells.forEach(({ btn, chip }, i) => {
                const n = i + 1;
                const g = mode === 'all' ? i : groupOf(groups, n);
                const inOutput = g >= 0;
                btn.classList.remove(...RING, 'ring-2', 'ring-1', 'ring-line-strong', 'opacity-40');
                chip.classList.remove(...CHIP, 'flex');
                chip.classList.add('hidden');
                if (inOutput) {
                    btn.classList.add('ring-2', RING[g % RING.length]);
                    chip.classList.replace('hidden', 'flex');
                    chip.classList.add(CHIP[g % CHIP.length]);
                    chip.textContent = String(g + 1);
                    chip.title = fmt(ui.splitFileN, { n: g + 1 });
                } else {
                    btn.classList.add('ring-1', 'ring-line-strong', 'opacity-40');
                }
                if (mode === 'ranges') btn.setAttribute('aria-pressed', String(inOutput));
                else btn.removeAttribute('aria-pressed');
            });
        },
        destroy() {
            alive = false;
            io.disconnect();
            urls.forEach((u) => URL.revokeObjectURL(u));
            urls.clear();
            host.replaceChildren();
        },
    };
}
