// Cuadrícula de páginas editable, compartida por Rotar, Eliminar páginas y Unir (vista Páginas).
// Cada página guarda de qué archivo viene, su giro extra y si se quita; el resultado es el "plan"
// que entiende el motor (tools/organize/engine.ts). Las miniaturas se dibujan al entrar en pantalla.
import { makeThumb } from './pdf-preview';
import type { PlanPage } from '../tools/organize/engine';
import { cardButton, fmt, HOVER_ONLY, ICONS, spinner } from './ui-kit';

export type BoardMode = 'rotate' | 'delete' | 'arrange';

export interface BoardFile {
    id: number; // estable aunque el archivo cambie de posición
    file: File;
    pages: number;
}

interface BoardPage {
    key: string;
    fileId: number;
    page: number; // base 1
    rotate: number; // 0, 90, 180, 270
    removed: boolean;
}

// Un color por archivo (vista Páginas de Unir). Clases literales para que Tailwind las genere.
export const FILE_COLORS = ['bg-indigo-500', 'bg-emerald-600', 'bg-amber-500', 'bg-rose-500', 'bg-sky-500', 'bg-violet-500'];

export interface PageBoardOptions {
    mode: BoardMode;
    ui: Record<string, string>;
    onChange: () => void;
    onPreview: (file: File, pages: number, page: number, rotation: (page: number) => number) => void;
}

export function createPageBoard(host: HTMLElement, opts: PageBoardOptions) {
    const { mode, ui } = opts;
    let files: BoardFile[] = [];
    let pages: BoardPage[] = [];
    let dirtyOrder = false; // el usuario reordenó a mano: añadir archivos ya no regenera el orden
    let dragKey: string | null = null;
    let disabled = false;
    // En táctil no hay "pasar el ratón": en Unir se toca una página para seleccionarla y solo esa muestra sus acciones
    const touch = matchMedia('(hover: none)').matches;
    const selectMode = mode === 'arrange' && touch;
    let selectedKey: string | null = null;
    const thumbs = new Map<File, Map<number, string>>();
    const loading = new Set<string>();
    const visible = new Set<string>();
    const cells = new Map<string, HTMLLIElement>();

    const ol = document.createElement('ol');
    // Celdas de ancho fijo centradas: con pocas páginas el conjunto queda en el medio, no pegado a la izquierda
    ol.className = 'flex flex-wrap justify-center gap-x-4 gap-y-5';
    host.replaceChildren(ol);

    const fileOf = (p: BoardPage) => files.find((f) => f.id === p.fileId)!;
    const fileIndex = (p: BoardPage) => files.findIndex((f) => f.id === p.fileId);

    const io = new IntersectionObserver(
        (entries) => {
            for (const e of entries) {
                const key = (e.target as HTMLElement).dataset.key!;
                if (!e.isIntersecting) {
                    visible.delete(key);
                    continue;
                }
                visible.add(key);
                loadThumb(key);
            }
        },
        { rootMargin: '300px 0px' },
    );

    function loadThumb(key: string) {
        const p = pages.find((x) => x.key === key);
        if (!p || loading.has(key)) return;
        const f = fileOf(p);
        if (thumbs.get(f.file)?.has(p.page)) return;
        loading.add(key);
        makeThumb(f.file, 140, p.page, () => visible.has(key) && files.includes(f)).then(
            (t) => {
                loading.delete(key);
                if (!files.includes(f)) return URL.revokeObjectURL(t.url);
                if (!thumbs.has(f.file)) thumbs.set(f.file, new Map());
                thumbs.get(f.file)!.set(p.page, t.url);
                const li = cells.get(key);
                if (li) li.replaceWith(cell(p));
            },
            () => loading.delete(key), // cancelada (salió de pantalla): se reintenta al volver
        );
    }

    function pageLabel(p: BoardPage) {
        return files.length > 1
            ? `${fmt(ui.splitFileN, { n: fileIndex(p) + 1 })} · ${fmt(ui.pageN, { n: p.page })}`
            : fmt(ui.pageN, { n: p.page });
    }

    function cell(p: BoardPage): HTMLLIElement {
        const f = fileOf(p);
        const i = pages.indexOf(p);
        const li = document.createElement('li');
        li.dataset.key = p.key;
        li.className = 'page-cell group relative flex w-[calc(50%-0.5rem)] flex-col items-center gap-1.5 sm:w-36';

        // Miniatura: un cuadrado, así la página girada siempre cabe
        const main = document.createElement('button');
        main.type = 'button';
        main.disabled = disabled;
        main.className = [
            'relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-elevated p-2.5 ring-1 transition',
            p.removed ? 'ring-2 ring-red-400 dark:ring-red-500/70' : 'ring-line hover:ring-2 hover:ring-brand-500/60',
        ].join(' ');
        const label = pageLabel(p);
        if (mode === 'rotate') main.setAttribute('aria-label', `${ui.rotateRight}: ${label}`);
        else if (mode === 'delete') {
            main.setAttribute('aria-label', label);
            main.setAttribute('aria-pressed', String(p.removed));
        } else main.setAttribute('aria-label', `${ui.preview}: ${label}`);
        main.title = mode === 'rotate' ? ui.rotateRight : mode === 'delete' ? (p.removed ? ui.restorePage : ui.removePage) : ui.preview;

        const url = thumbs.get(f.file)?.get(p.page);
        if (url) {
            const img = document.createElement('img');
            img.src = url;
            img.alt = '';
            img.draggable = false;
            img.className = `max-h-full max-w-full bg-white object-contain ring-1 ring-line transition-transform duration-200 motion-reduce:transition-none ${p.removed ? 'opacity-30 grayscale' : ''}`;
            img.style.transform = p.rotate ? `rotate(${p.rotate}deg)` : '';
            main.append(img);
        } else {
            main.insertAdjacentHTML('beforeend', spinner());
        }
        if (p.removed) {
            main.insertAdjacentHTML(
                'beforeend',
                `<span class="pointer-events-none absolute inset-0 flex items-center justify-center bg-red-500/10"><span class="flex h-9 w-9 items-center justify-center rounded-full bg-red-500 text-white shadow">${ICONS.trash}</span></span>`,
            );
        }
        if (selectMode) {
            main.setAttribute('aria-label', label);
            main.setAttribute('aria-pressed', String(selectedKey === p.key));
            main.title = '';
            if (selectedKey === p.key) main.classList.add('ring-2', 'ring-brand-500');
        }
        main.addEventListener('click', () => {
            if (selectMode) {
                const prev = selectedKey;
                selectedKey = prev === p.key ? null : p.key;
                const old = prev && pages.find((x) => x.key === prev);
                if (old && old !== p) refresh(old);
                refresh(p);
            } else if (mode === 'rotate') turn(p, 90);
            else if (mode === 'delete') toggleRemoved(p);
            else preview(p);
        });
        const wrap = document.createElement('div');
        wrap.className = 'relative w-full';
        wrap.append(main);
        li.append(wrap);

        const btn = (action: string, icon: string, onClick: () => void, extra = '') =>
            cardButton(action, icon, label, onClick, { disabled, extra });

        if (selectMode) {
            // Página seleccionada: un panel con todas sus acciones encima de la miniatura
            if (selectedKey === p.key && !disabled) {
                const panel = document.createElement('div');
                panel.className =
                    'absolute inset-0 flex flex-wrap content-center items-center justify-center gap-1 rounded-xl bg-slate-900/55 p-1';
                const prev = btn(ui.moveBefore, ICONS.before, () => move(i, i - 1));
                const next = btn(ui.moveAfter, ICONS.after, () => move(i, i + 1));
                prev.disabled = i === 0;
                next.disabled = i === pages.length - 1;
                panel.append(
                    btn(ui.rotateRight, ICONS.rotateRight, () => turn(p, 90)),
                    p.removed
                        ? btn(ui.restorePage, ICONS.restore, () => toggleRemoved(p))
                        : btn(ui.removePage, ICONS.trash, () => toggleRemoved(p)),
                    btn(ui.preview, ICONS.zoom, () => preview(p)),
                    // salto de línea: las flechas van juntas en la segunda fila
                    Object.assign(document.createElement('span'), { className: 'basis-full' }),
                    prev,
                    next,
                );
                wrap.append(panel);
            }
        } else {
            const actions = document.createElement('div');
            actions.className = `absolute top-1.5 right-1.5 flex gap-1 ${HOVER_ONLY}`;
            if (mode === 'rotate') actions.append(btn(ui.rotateLeft, ICONS.rotateLeft, () => turn(p, -90)));
            if (mode === 'arrange') {
                actions.append(
                    btn(ui.rotateRight, ICONS.rotateRight, () => turn(p, 90)),
                    p.removed
                        ? btn(ui.restorePage, ICONS.restore, () => toggleRemoved(p))
                        : btn(ui.removePage, ICONS.trash, () => toggleRemoved(p)),
                );
            }
            if (mode !== 'arrange') actions.append(btn(ui.preview, ICONS.zoom, () => preview(p)));
            wrap.append(actions);

            if (mode === 'arrange' && pages.length > 1) {
                const arrows = document.createElement('div');
                arrows.className = `absolute right-1.5 bottom-1.5 left-1.5 flex justify-between ${HOVER_ONLY}`;
                arrows.append(
                    btn(ui.moveBefore, ICONS.before, () => move(i, i - 1), 'disabled:invisible'),
                    btn(ui.moveAfter, ICONS.after, () => move(i, i + 1), 'disabled:invisible'),
                );
                const [prev, next] = arrows.querySelectorAll('button');
                prev.disabled ||= i === 0;
                next.disabled ||= i === pages.length - 1;
                wrap.append(arrows);
            }
        }

        // Pie: número de página (y de qué archivo viene, con su color, si hay varios)
        const foot = document.createElement('span');
        foot.className = `flex max-w-full items-center gap-1.5 text-xs tabular-nums ${p.removed ? 'font-semibold text-red-600 dark:text-red-400' : 'text-ink-3'}`;
        if (files.length > 1) {
            const dot = document.createElement('span');
            dot.className = `h-2.5 w-2.5 shrink-0 rounded-full ${FILE_COLORS[fileIndex(p) % FILE_COLORS.length]}`;
            dot.title = f.file.name;
            foot.append(dot);
        }
        foot.append(String(p.page));
        li.append(foot);

        if (mode === 'arrange' && !disabled) {
            li.draggable = true;
            main.classList.add('cursor-grab');
            li.addEventListener('dragstart', (e) => {
                dragKey = p.key;
                li.dataset.dragging = 'true';
                e.dataTransfer!.effectAllowed = 'move';
                e.dataTransfer!.setData('text/plain', p.key);
            });
            li.addEventListener('dragend', () => {
                dragKey = null;
                delete li.dataset.dragging;
                ol.querySelectorAll<HTMLElement>('[data-drag-over]').forEach((el) => delete el.dataset.dragOver);
            });
            li.addEventListener('dragover', (e) => {
                if (!dragKey || dragKey === p.key) return;
                e.preventDefault();
                e.stopPropagation();
                li.dataset.dragOver = 'true';
            });
            li.addEventListener('dragleave', () => delete li.dataset.dragOver);
            li.addEventListener('drop', (e) => {
                if (!dragKey) return;
                e.preventDefault();
                e.stopPropagation();
                const from = pages.findIndex((x) => x.key === dragKey);
                move(from, pages.indexOf(p));
            });
        }

        cells.set(p.key, li);
        io.observe(li);
        return li;
    }

    function render(focusKey?: string, focusSel = 'button') {
        io.disconnect();
        cells.clear();
        ol.replaceChildren(...pages.map(cell));
        if (focusKey) cells.get(focusKey)?.querySelector<HTMLElement>(focusSel)?.focus();
    }

    /** Redibuja una sola página y devuelve el foco al mismo botón (para no perder el sitio con el teclado). */
    function refresh(p: BoardPage) {
        const old = cells.get(p.key);
        if (!old) return;
        const active = document.activeElement as HTMLElement | null;
        const idx = active && old.contains(active) ? [...old.querySelectorAll('button')].indexOf(active as HTMLButtonElement) : -1;
        io.unobserve(old);
        const li = cell(p);
        old.replaceWith(li);
        if (idx >= 0) li.querySelectorAll('button')[idx]?.focus();
        opts.onChange();
    }

    function turn(p: BoardPage, d: number) {
        p.rotate = (((p.rotate + d) % 360) + 360) % 360;
        refresh(p);
    }
    function toggleRemoved(p: BoardPage) {
        p.removed = !p.removed;
        refresh(p);
    }
    function move(from: number, to: number) {
        if (from < 0 || to < 0 || to >= pages.length || from === to) return;
        const [m] = pages.splice(from, 1);
        pages.splice(to, 0, m);
        dirtyOrder = true;
        const active = document.activeElement as HTMLElement | null;
        const sel = active?.getAttribute('aria-label')?.startsWith(ui.moveBefore)
            ? `button[aria-label^="${ui.moveBefore}"]`
            : `button[aria-label^="${ui.moveAfter}"]`;
        // Si el botón llegó al extremo y quedó desactivado, el foco vuelve a la miniatura
        render(m.key, sel);
        if (document.activeElement === document.body) cells.get(m.key)?.querySelector<HTMLElement>('button')?.focus();
        opts.onChange();
    }
    function preview(p: BoardPage) {
        const f = fileOf(p);
        const rot = (n: number) => pages.find((x) => x.fileId === f.id && x.page === n)?.rotate ?? 0;
        opts.onPreview(f.file, f.pages, p.page, rot);
    }

    const pagesFor = (f: BoardFile): BoardPage[] =>
        Array.from({ length: f.pages }, (_, i) => ({ key: `${f.id}:${i + 1}`, fileId: f.id, page: i + 1, rotate: 0, removed: false }));

    return {
        /** Cambian los archivos (añadir, quitar, reordenar en la vista Archivos). Conserva giros y páginas quitadas. */
        setFiles(next: BoardFile[]) {
            const gone = files.filter((f) => !next.some((n) => n.id === f.id));
            gone.forEach((f) => {
                thumbs.get(f.file)?.forEach((u) => URL.revokeObjectURL(u));
                thumbs.delete(f.file);
            });
            const known = new Map(pages.map((p) => [p.key, p]));
            files = next;
            if (dirtyOrder) {
                pages = pages.filter((p) => next.some((f) => f.id === p.fileId));
                next.filter((f) => !pages.some((p) => p.fileId === f.id)).forEach((f) => pages.push(...pagesFor(f)));
            } else {
                pages = next.flatMap((f) => pagesFor(f).map((p) => known.get(p.key) ?? p));
            }
            render();
        },
        rotateAll(d: number) {
            pages.forEach((p) => (p.rotate = (((p.rotate + d) % 360) + 360) % 360));
            render();
            opts.onChange();
        },
        reset() {
            dirtyOrder = false;
            pages = files.flatMap(pagesFor);
            render();
            opts.onChange();
        },
        setDisabled(v: boolean) {
            if (v === disabled) return;
            disabled = v;
            render();
        },
        stats() {
            const kept = pages.filter((p) => !p.removed);
            return {
                total: pages.length,
                kept: kept.length,
                removed: pages.length - kept.length,
                rotated: kept.filter((p) => p.rotate).length,
                changed: dirtyOrder || pages.some((p) => p.removed || p.rotate),
            };
        },
        plan(): PlanPage[] {
            return pages.filter((p) => !p.removed).map((p) => [fileIndex(p), p.page - 1, p.rotate]);
        },
        destroy() {
            io.disconnect();
            thumbs.forEach((m) => m.forEach((u) => URL.revokeObjectURL(u)));
            thumbs.clear();
            files = [];
            host.replaceChildren();
        },
    };
}
