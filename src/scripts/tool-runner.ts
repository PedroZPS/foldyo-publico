import { zipSync } from 'fflate';
import { runTool } from '../core/engine';
import type { InputFile, OutputFile, ToolId, ToolOptions } from '../core/types';
import { closePdf, makeThumb, type Thumb } from './pdf-preview';
import { createViewer } from './pdf-viewer';
import { createPageGrid } from './split-pages';
import { createPageBoard, type BoardMode } from './page-board';
import { formatRanges, parseRangesLoose, togglePage } from '../tools/split/ranges';
import { cardButton, fmt, HOVER_ONLY, ICONS, prettySize, spinner } from './ui-kit';

interface RunnerConfig {
    tool: ToolId;
    accept: string;
    multiple: boolean;
    maxFileMB: number;
    maxTotalMB: number;
    minFiles: number;
    showSizeComparison: boolean;
    ui: Record<string, string>;
}

interface Item {
    id: number;
    file: File;
    thumb?: Thumb;
    /** El PDF no se pudo abrir para la vista previa (protegido o dañado). La herramienta decide luego. */
    thumbFailed?: boolean;
}

function acceptsFile(file: File, accept: string): boolean {
    const rules = accept.split(',').map((s) => s.trim().toLowerCase());
    const name = file.name.toLowerCase();
    return rules.some((r) =>
        r.startsWith('.') ? name.endsWith(r) : r.endsWith('/*') ? file.type.startsWith(r.slice(0, -1)) : file.type === r,
    );
}

function initRunner(root: HTMLElement) {
    const cfg: RunnerConfig = JSON.parse(root.dataset.config!);
    const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

    const drop = $<HTMLElement>('[data-drop]');
    const input = $<HTMLInputElement>('[data-input]');
    const listWrap = $<HTMLElement>('[data-list-wrap]');
    const list = $<HTMLUListElement>('[data-list]');
    const count = $<HTMLElement>('[data-count]');
    const optionsEl = root.querySelector<HTMLElement>('[data-options]');
    const runBtn = $<HTMLButtonElement>('[data-run]');
    const addBtn = $<HTMLButtonElement>('[data-add]');
    const progressWrap = $<HTMLElement>('[data-progress-wrap]');
    const bar = $<HTMLElement>('[data-progress-bar]');
    const progressLabel = $<HTMLElement>('[data-progress-label]');
    const result = $<HTMLElement>('[data-result]');
    const resultLinks = $<HTMLElement>('[data-result-links]');
    const resetBtn = $<HTMLButtonElement>('[data-reset]');
    const sizeDeltaEl = $<HTMLElement>('[data-size-delta]');
    const noticeEl = $<HTMLElement>('[data-notice]');
    const errorEl = $<HTMLElement>('[data-error]');
    const subcount = $<HTMLElement>('[data-subcount]');
    const footer = $<HTMLElement>('[data-footer]');
    const hintEl = $<HTMLElement>('[data-hint]');
    const hintText = $<HTMLElement>('[data-hint-text]');
    const boardTools = $<HTMLElement>('[data-board-tools]');
    const rotateAllEl = $<HTMLElement>('[data-rotate-all]');
    const viewSwitch = root.querySelector<HTMLElement>('[data-view-switch]');
    const viewer = createViewer($<HTMLDialogElement>('[data-viewer]'), cfg.ui);
    const summaryEl = $<HTMLElement>('[data-summary]');
    const pagesHost = $<HTMLElement>('[data-pages]');
    const isSplit = cfg.tool === 'split';
    // Herramientas que trabajan directamente sobre la cuadrícula de páginas de un solo archivo
    const pageTool: BoardMode | null = cfg.tool === 'rotate' ? 'rotate' : cfg.tool === 'delete-pages' ? 'delete' : null;

    let items: Item[] = [];
    let seq = 0;
    let busy = false;
    let urls: string[] = [];
    let dragId: number | null = null;
    // Dividir: cuadrícula de páginas del archivo actual (se crea cuando se sabe cuántas páginas tiene)
    let pageGrid: ReturnType<typeof createPageGrid> | null = null;
    let gridFor: Item | null = null;
    // Rotar, Eliminar páginas y Unir (vista Páginas): cuadrícula editable
    let board: ReturnType<typeof createPageBoard> | null = null;
    let boardSig = '';
    let view: 'files' | 'pages' = 'files';

    const showError = (msg: string) => {
        errorEl.textContent = msg;
        errorEl.hidden = !msg;
    };

    const pagesText = (n: number) => fmt(n === 1 ? cfg.ui.pagesOne : cfg.ui.pagesMany, { n });

    /** Zona de la miniatura: imagen, cargando o icono genérico si no se puede previsualizar. */
    function thumbContent(it: Item): HTMLElement {
        if (it.thumb) {
            const img = document.createElement('img');
            img.src = it.thumb.url;
            img.alt = '';
            img.draggable = false;
            img.className = 'max-h-full max-w-full bg-white object-contain ring-1 ring-line';
            return img;
        }
        const box = document.createElement('span');
        box.className = 'flex flex-col items-center gap-1 px-2 text-center text-ink-3';
        if (it.thumbFailed) {
            box.innerHTML = ICONS.file;
            const t = document.createElement('span');
            t.className = 'text-[11px] leading-tight';
            t.textContent = cfg.ui.previewUnavailable;
            box.append(t);
        } else {
            box.innerHTML = spinner('md');
        }
        return box;
    }

    function loadThumbs() {
        for (const it of items) {
            if (it.thumb || it.thumbFailed !== undefined) continue;
            it.thumbFailed = false; // en curso
            makeThumb(it.file, 180, 1, () => items.includes(it)).then(
                (t) => {
                    if (!items.includes(it)) return URL.revokeObjectURL(t.url);
                    it.thumb = t;
                    refreshCard(it);
                    // Si ya se ve el resultado (se pulsó el botón antes de que acabaran las miniaturas), no volver a la lista
                    if (result.hidden) render();
                },
                () => {
                    if (!items.includes(it)) return;
                    it.thumbFailed = true;
                    refreshCard(it);
                    if (result.hidden) render();
                },
            );
        }
    }

    function refreshCard(it: Item) {
        const li = list.querySelector<HTMLElement>(`[data-id="${it.id}"]`);
        if (li) li.replaceWith(card(it, items.indexOf(it)));
    }

    function card(it: Item, i: number): HTMLLIElement {
        const canReorder = cfg.multiple && items.length > 1 && !busy;
        const li = document.createElement('li');
        li.dataset.id = String(it.id);
        li.className = `file-card group relative flex flex-col gap-2 rounded-2xl border border-line bg-elevated p-2 transition hover:border-line-strong ${cfg.multiple ? 'w-[calc(50%-0.5rem)] sm:w-44' : 'w-64 max-w-full'}`;

        const preview = document.createElement('button');
        preview.type = 'button';
        preview.className = `flex w-full items-center justify-center overflow-hidden rounded-xl bg-subtle p-3 transition hover:bg-hover ${cfg.multiple ? 'h-44 sm:h-52' : 'h-80'}`;
        preview.setAttribute('aria-label', `${cfg.ui.preview}: ${it.file.name}`);
        preview.title = cfg.ui.preview;
        preview.append(thumbContent(it));
        preview.addEventListener('click', () => viewer.open(it.file, it.thumb?.pages ?? 1));
        const thumbWrap = document.createElement('div');
        thumbWrap.className = 'relative';
        thumbWrap.append(preview);
        li.append(thumbWrap);

        const mkBtn = (action: string, icon: string, onClick: () => void, disabled = false) =>
            cardButton(action, icon, it.file.name, onClick, { disabled: disabled || busy });

        const actions = document.createElement('div');
        actions.className = `absolute top-1.5 right-1.5 flex gap-1 ${HOVER_ONLY}`;
        actions.append(
            mkBtn(cfg.ui.preview, ICONS.zoom, () => viewer.open(it.file, it.thumb?.pages ?? 1)),
            mkBtn(cfg.ui.remove, ICONS.remove, () => remove(it.id)),
        );
        // En táctil, tocar la miniatura ya abre la vista previa: la lupa solo taparía la página
        actions.firstElementChild!.classList.add('[@media(hover:none)]:hidden');
        thumbWrap.append(actions);

        if (cfg.multiple && items.length > 1) {
            const arrows = document.createElement('div');
            arrows.className = `absolute right-1.5 bottom-1.5 left-1.5 flex justify-between ${HOVER_ONLY}`;
            arrows.append(
                mkBtn(cfg.ui.moveBefore, ICONS.before, () => move(i, -1), i === 0),
                mkBtn(cfg.ui.moveAfter, ICONS.after, () => move(i, 1), i === items.length - 1),
            );
            arrows.querySelectorAll('button').forEach((b) => b.classList.add('disabled:invisible'));
            thumbWrap.append(arrows);
            const order = document.createElement('span');
            order.className =
                'pointer-events-none absolute top-1.5 left-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-600 px-1.5 text-xs font-semibold text-white shadow';
            order.textContent = String(i + 1);
            thumbWrap.append(order);
        }

        const textBox = document.createElement('div');
        textBox.className = 'min-w-0 px-1 pb-1';
        const name = document.createElement('p');
        name.className = 'truncate text-xs font-medium text-ink';
        name.textContent = it.file.name;
        name.title = it.file.name;
        const info = document.createElement('p');
        info.className = 'truncate text-xs text-ink-3 tabular-nums';
        const isPdf = !it.file.type.startsWith('image/');
        info.textContent = [prettySize(it.file.size), isPdf && it.thumb ? pagesText(it.thumb.pages) : ''].filter(Boolean).join(' · ');
        textBox.append(name, info);
        li.append(textBox);

        // Arrastrar para reordenar (ratón). En táctil quedan los botones ‹ ›.
        if (canReorder) {
            li.draggable = true;
            li.classList.add('cursor-grab');
            li.addEventListener('dragstart', (e) => {
                dragId = it.id;
                li.dataset.dragging = 'true';
                e.dataTransfer!.effectAllowed = 'move';
                e.dataTransfer!.setData('text/plain', String(it.id));
            });
            li.addEventListener('dragend', () => {
                dragId = null;
                delete li.dataset.dragging;
                list.querySelectorAll<HTMLElement>('[data-drag-over]').forEach((el) => delete el.dataset.dragOver);
            });
            li.addEventListener('dragover', (e) => {
                if (dragId === null || dragId === it.id) return;
                e.preventDefault();
                e.stopPropagation();
                li.dataset.dragOver = 'true';
            });
            li.addEventListener('dragleave', () => delete li.dataset.dragOver);
            li.addEventListener('drop', (e) => {
                if (dragId === null) return;
                e.preventDefault();
                e.stopPropagation();
                const from = items.findIndex((x) => x.id === dragId);
                const to = items.indexOf(it);
                if (from >= 0 && to >= 0 && from !== to) {
                    const [moved] = items.splice(from, 1);
                    items.splice(to, 0, moved);
                    render();
                }
            });
        }
        return li;
    }

    const isImageTool = cfg.tool === 'images-to-pdf';
    const totalPages = () => (items.every((it) => it.thumb) ? items.reduce((t, it) => t + it.thumb!.pages, 0) : null);
    const allPreviewed = () => items.length > 0 && items.every((it) => it.thumb);

    function render() {
        const has = items.length > 0;
        drop.hidden = has;
        listWrap.hidden = !has;
        result.hidden = true;
        root.toggleAttribute('data-workspace', has);
        // El error va junto al botón dentro del área de trabajo; fuera de ella, al pie de la tarjeta
        if (has && errorEl.parentElement !== footer) footer.prepend(errorEl);
        if (!has && errorEl.parentElement !== root) root.append(errorEl);
        errorEl.classList.toggle('m-4', !has);

        // Barra superior: un archivo → su nombre; varios → cuántos y cuánto suman
        const first = items[0];
        if (!cfg.multiple && first) {
            count.textContent = first.file.name;
            count.title = first.file.name;
            subcount.textContent = [prettySize(first.file.size), first.thumb && !isImageTool ? pagesText(first.thumb.pages) : '']
                .filter(Boolean)
                .join(' · ');
        } else {
            count.textContent = fmt(items.length === 1 ? cfg.ui.filesCountOne : cfg.ui.filesCountMany, { n: items.length });
            count.title = '';
            const pagesN = isImageTool ? null : totalPages();
            subcount.textContent = [prettySize(items.reduce((t, it) => t + it.file.size, 0)), pagesN ? pagesText(pagesN) : '']
                .filter(Boolean)
                .join(' · ');
        }

        // ¿Archivos o páginas?
        if (viewSwitch) {
            const pagesBtn = viewSwitch.querySelector<HTMLButtonElement>('[data-view="pages"]')!;
            const failed = items.some((it) => it.thumbFailed === true);
            pagesBtn.disabled = busy || !allPreviewed();
            pagesBtn.title = failed ? cfg.ui.pagesViewUnavailable : '';
            if (view === 'pages' && !allPreviewed()) view = 'files';
            viewSwitch
                .querySelectorAll<HTMLButtonElement>('[data-view]')
                .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
        }
        const splitItem = isSplit && first?.thumb ? first : null;
        const boardMode: BoardMode | null =
            pageTool && first?.thumb ? pageTool : cfg.tool === 'merge' && view === 'pages' ? 'arrange' : null;
        const showPages = !!splitItem || !!boardMode;

        list.replaceChildren(...items.map((it, i) => card(it, i)));
        list.hidden = showPages;
        pagesHost.hidden = !showPages;

        if (splitItem && gridFor !== splitItem) buildPageGrid(splitItem);
        if (boardMode) syncBoard(boardMode);
        else if (board) {
            board.destroy();
            board = null;
            boardSig = '';
        }
        boardTools.hidden = !boardMode;
        rotateAllEl.hidden = boardMode !== 'rotate';

        // Consejo de uso según la herramienta y la vista
        const hint =
            boardMode === 'rotate'
                ? cfg.ui.hintRotate
                : boardMode === 'delete'
                  ? cfg.ui.hintDelete
                  : boardMode === 'arrange'
                    ? matchMedia('(hover: none)').matches
                        ? cfg.ui.hintMergePagesTouch
                        : cfg.ui.hintMergePages
                    : splitItem
                      ? cfg.ui.splitClickHint
                      : cfg.tool === 'merge' && items.length > 1
                        ? cfg.ui.hintMerge
                        : isImageTool && items.length > 1
                          ? cfg.ui.hintImages
                          : '';
        hintEl.hidden = !hint;
        hintText.textContent = hint;

        updateSummary();
    }

    function syncBoard(mode: BoardMode) {
        if (!board) {
            board = createPageBoard(pagesHost, {
                mode,
                ui: cfg.ui,
                onChange: updateSummary,
                onPreview: (file, pages, page, rotation) => viewer.open(file, pages, page, rotation),
            });
            boardSig = '';
        }
        const ready = items.filter((it) => it.thumb);
        const sig = ready.map((it) => it.id).join(',');
        if (sig !== boardSig) {
            boardSig = sig;
            board.setFiles(ready.map((it) => ({ id: it.id, file: it.file, pages: it.thumb!.pages })));
        }
    }

    function buildPageGrid(it: Item) {
        pageGrid?.destroy();
        gridFor = it;
        pageGrid = createPageGrid(pagesHost, {
            file: it.file,
            pages: it.thumb!.pages,
            ui: cfg.ui,
            onPreview: (n) => viewer.open(it.file, it.thumb!.pages, n),
            onToggle: (n) => {
                if (busy) return;
                const modeEl = optionsEl!.querySelector<HTMLInputElement>('[data-option="mode"]')!;
                const rangesEl = optionsEl!.querySelector<HTMLInputElement>('[data-option="ranges"]')!;
                // Desde "una por página", el primer clic pasa a elegir páginas empezando por esa
                if (modeEl.value !== 'ranges') {
                    modeEl.value = 'ranges';
                    rangesEl.value = String(n);
                } else {
                    rangesEl.value = formatRanges(togglePage(parseRangesLoose(rangesEl.value, it.thumb!.pages).groups, n));
                }
                syncOptionVisibility();
            },
        });
    }

    /** Resumen junto al botón: qué va a pasar al pulsarlo. Bloquea el botón si no hay nada que hacer. */
    function updateSummary() {
        let text = '';
        let warn = false;
        let blocked = false;
        if (isSplit && gridFor && pageGrid && items[0] === gridFor) {
            const total = gridFor.thumb!.pages;
            const o = readOptions();
            const mode = o.mode === 'ranges' ? 'ranges' : 'all';
            const { groups, invalid } = parseRangesLoose(String(o.ranges ?? ''), total);
            pageGrid.update(mode, groups);
            const n = mode === 'all' ? total : groups.length;
            if (mode === 'ranges' && invalid) {
                text = fmt(cfg.ui.splitInvalid, { total });
                warn = blocked = true;
            } else if (n === 0) {
                text = cfg.ui.splitNoneSelected;
                blocked = true;
            } else text = fmt(n === 1 ? cfg.ui.splitWillCreateOne : cfg.ui.splitWillCreate, { n });
        } else if (board) {
            const st = board.stats();
            if (pageTool === 'rotate') {
                if (st.rotated === 0) {
                    text = cfg.ui.rotateNone;
                    blocked = true;
                } else text = st.rotated === 1 ? cfg.ui.rotateSummaryOne : fmt(cfg.ui.rotateSummary, { n: st.rotated });
            } else if (pageTool === 'delete') {
                if (st.removed === 0) {
                    text = cfg.ui.deleteNone;
                    blocked = true;
                } else if (st.kept === 0) {
                    text = cfg.ui.deleteAll;
                    warn = blocked = true;
                } else text = fmt(cfg.ui.deleteSummary, { n: st.removed, total: st.total });
            } else if (st.kept === 0) {
                text = cfg.ui.errNoPages;
                warn = blocked = true;
            } else text = fmt(cfg.ui.mergeTotal, { n: st.kept });
        } else if (cfg.tool === 'merge' && items.length > 1) {
            const n = totalPages();
            if (n) text = fmt(cfg.ui.mergeTotal, { n });
        }
        summaryEl.hidden = !text || busy;
        summaryEl.textContent = text;
        summaryEl.classList.toggle('text-amber-700', warn);
        summaryEl.classList.toggle('dark:text-amber-300', warn);
        runBtn.disabled = busy || items.length < cfg.minFiles || blocked;
        board?.setDisabled(busy);
    }

    function release(it: Item) {
        if (items.length <= 1 && board) {
            board.destroy();
            board = null;
            boardSig = '';
        }
        if (gridFor === it) {
            pageGrid?.destroy();
            pageGrid = null;
            gridFor = null;
        }
        if (it.thumb) URL.revokeObjectURL(it.thumb.url);
        closePdf(it.file);
    }

    function move(i: number, d: number) {
        const j = i + d;
        if (j < 0 || j >= items.length) return;
        [items[i], items[j]] = [items[j], items[i]];
        render();
    }
    function remove(id: number) {
        items.filter((x) => x.id === id).forEach(release);
        items = items.filter((x) => x.id !== id);
        showError('');
        render();
    }

    function addFiles(files: FileList | File[]) {
        showError('');
        const incoming = Array.from(files);
        const next = cfg.multiple ? [...items] : [];
        for (const f of incoming) {
            if (!acceptsFile(f, cfg.accept)) {
                showError(fmt(cfg.ui.errWrongType, { name: f.name }));
                continue;
            }
            if (f.size > cfg.maxFileMB * 1024 * 1024) {
                showError(fmt(cfg.ui.errTooBig, { name: f.name, mb: cfg.maxFileMB }));
                continue;
            }
            next.push({ id: ++seq, file: f });
            if (!cfg.multiple) break;
        }
        const total = next.reduce((s, x) => s + x.file.size, 0);
        if (total > cfg.maxTotalMB * 1024 * 1024) {
            showError(fmt(cfg.ui.errTotalTooBig, { mb: cfg.maxTotalMB }));
            return;
        }
        const wasEmpty = items.length === 0;
        items.filter((x) => !next.includes(x)).forEach(release);
        items = next;
        render();
        loadThumbs();
        // Al abrirse el área de trabajo (más ancha y alta), que quede a la vista
        if (wasEmpty && items.length) {
            requestAnimationFrame(() => {
                const r = root.getBoundingClientRect();
                if (r.top < 0 || r.bottom > innerHeight)
                    root.scrollIntoView({
                        block: 'start',
                        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                    });
            });
        }
    }

    function readOptions(): ToolOptions {
        const opts: ToolOptions = {};
        optionsEl?.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-option]').forEach((el) => {
            opts[el.dataset.option!] = el.value;
        });
        return opts;
    }

    function syncOptionVisibility() {
        if (!optionsEl) return updateSummary();
        const values = readOptions();
        optionsEl.querySelectorAll<HTMLElement>('[data-show-key]').forEach((el) => {
            el.hidden = values[el.dataset.showKey!] !== el.dataset.showEquals;
        });
        // Controles segmentados: reflejan el valor de su campo oculto
        optionsEl.querySelectorAll<HTMLElement>('[data-seg-for]').forEach((seg) => {
            seg.querySelectorAll<HTMLButtonElement>('[data-value]').forEach((b) =>
                b.setAttribute('aria-pressed', String(values[seg.dataset.segFor!] === b.dataset.value)),
            );
        });
        updateSummary();
    }

    function mapError(err: unknown): string {
        const m = err instanceof Error ? err.message : String(err);
        if (m === 'INVALID_RANGE') return cfg.ui.errInvalidRange;
        if (m === 'NO_PAGES') return cfg.ui.errNoPages;
        if (m === 'NO_TEXT') return cfg.ui.errNoText;
        if (m === 'ENCRYPTED') return cfg.ui.errEncrypted;
        if (m === 'OFFSCREEN_UNAVAILABLE') return cfg.ui.errBrowserUnsupported;
        if (/encrypt/i.test(m)) return cfg.ui.errEncrypted;
        return cfg.ui.errGeneric;
    }

    function addDownload(f: OutputFile) {
        const url = URL.createObjectURL(new Blob([f.buffer], { type: f.type }));
        urls.push(url);
        const a = document.createElement('a');
        a.href = url;
        a.download = f.name;
        a.className = 'btn-primary';
        a.textContent = `${cfg.ui.download} · ${f.name}`;
        return a;
    }

    async function run() {
        if (busy) return;
        showError('');
        if (items.length < cfg.minFiles) {
            showError(cfg.ui.errNeedTwo);
            return;
        }
        busy = true;
        render();
        progressWrap.hidden = false;
        bar.style.width = '4%';
        progressLabel.textContent = cfg.ui.processing;
        try {
            const inputs: InputFile[] = await Promise.all(
                items.map(async (it) => ({
                    name: it.file.name,
                    type: it.file.type,
                    buffer: await it.file.arrayBuffer(),
                })),
            );
            const options = readOptions();
            // La cuadrícula de páginas manda el orden, los giros y las páginas quitadas
            if (board) options.plan = JSON.stringify(board.plan());
            const out = await runTool(cfg.tool, inputs, options, (v) => {
                bar.style.width = `${Math.max(4, Math.round(v * 100))}%`;
            });
            showResult(out);
            // Solo se envía (si el usuario aceptó la analítica) qué herramienta y cuántos archivos; nunca nombres ni contenido.
            window.foldyoTrack?.('tool_complete', { tool: cfg.tool, files: items.length });
        } catch (err) {
            if (!(err instanceof DOMException && err.name === 'AbortError')) showError(mapError(err));
        } finally {
            busy = false;
            progressWrap.hidden = true;
            updateSummary();
            if (result.hidden) render();
        }
    }

    function showResult(files: OutputFile[]) {
        revokeUrls();
        // Aviso opcional del motor (p. ej. "ya está optimizado") y comparación de tamaño
        const noticeKey = (
            {
                'already-optimized': 'noticeAlreadyOptimized',
                'no-images': 'noticeNoImages',
                'ocr-used': 'noticeOcrUsed',
                'images-skipped': 'noticeImagesSkipped',
                'text-garbled': 'noticeTextGarbled',
                'target-not-reached': 'noticeTargetNotReached',
            } as Record<string, string>
        )[files[0].notice ?? ''];
        noticeEl.hidden = !noticeKey;
        noticeEl.textContent = noticeKey ? cfg.ui[noticeKey] : '';
        const before = items.reduce((t, it) => t + it.file.size, 0);
        const after = files.reduce((t, f) => t + f.buffer.byteLength, 0);
        const showDelta =
            cfg.showSizeComparison && (!files[0].notice || files[0].notice === 'target-not-reached') && before > 0 && after < before;
        sizeDeltaEl.hidden = !showDelta;
        sizeDeltaEl.textContent = showDelta
            ? fmt(cfg.ui.sizeBeforeAfter, {
                  before: prettySize(before),
                  after: prettySize(after),
                  pct: `${Math.round((1 - after / before) * 100)} %`,
              })
            : '';
        resultLinks.innerHTML = '';
        if (files.length > 1) {
            const zip = zipSync(Object.fromEntries(files.map((f) => [f.name, new Uint8Array(f.buffer)])), { level: 0 });
            const zipBuf = zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength) as ArrayBuffer;
            resultLinks.append(addDownload({ name: 'foldyo-files.zip', type: 'application/zip', buffer: zipBuf }));
            const label = resultLinks.firstElementChild as HTMLAnchorElement;
            label.textContent = cfg.ui.downloadZip;
            const more = document.createElement('div');
            more.className = 'mt-3 flex max-h-48 flex-col gap-1 overflow-auto text-left text-sm';
            files.forEach((f) => {
                const a = addDownload(f);
                a.className = 'text-accent-text underline underline-offset-2';
                a.textContent = f.name;
                more.append(a);
            });
            resultLinks.append(more);
        } else {
            resultLinks.append(addDownload(files[0]));
            (resultLinks.firstElementChild as HTMLAnchorElement).textContent = `${cfg.ui.download} (${files[0].name})`;
        }
        listWrap.hidden = true;
        root.removeAttribute('data-workspace');
        drop.hidden = true;
        result.hidden = false;
    }

    function revokeUrls() {
        urls.forEach((u) => URL.revokeObjectURL(u));
        urls = [];
    }

    // --- eventos ---
    input.addEventListener('change', () => {
        if (input.files) addFiles(input.files);
        input.value = '';
    });
    root.querySelectorAll<HTMLElement>('[data-select]').forEach((b) => b.addEventListener('click', () => input.click()));
    runBtn.addEventListener('click', run);
    resetBtn.addEventListener('click', () => {
        revokeUrls();
        items.forEach(release);
        items = [];
        showError('');
        render();
    });
    optionsEl?.addEventListener('input', syncOptionVisibility);
    optionsEl?.querySelectorAll<HTMLElement>('[data-seg-for]').forEach((seg) => {
        const field = optionsEl.querySelector<HTMLInputElement>(`[data-option="${seg.dataset.segFor}"]`)!;
        seg.querySelectorAll<HTMLButtonElement>('[data-value]').forEach((b) =>
            b.addEventListener('click', () => {
                field.value = b.dataset.value!;
                syncOptionVisibility();
            }),
        );
    });
    viewSwitch?.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) =>
        b.addEventListener('click', () => {
            view = b.dataset.view as typeof view;
            render();
        }),
    );
    boardTools.addEventListener('click', (e) => {
        const action = (e.target as HTMLElement).closest<HTMLElement>('[data-board-action]')?.dataset.boardAction;
        if (!board || busy || !action) return;
        if (action === 'rotate-left') board.rotateAll(-90);
        else if (action === 'rotate-right') board.rotateAll(90);
        else if (action === 'reset') board.reset();
    });

    ['dragenter', 'dragover'].forEach((ev) =>
        root.addEventListener(ev, (e) => {
            e.preventDefault();
            drop.dataset.over = 'true';
        }),
    );
    ['dragleave', 'drop'].forEach((ev) =>
        root.addEventListener(ev, () => {
            delete drop.dataset.over;
        }),
    );
    root.addEventListener('drop', (e) => {
        e.preventDefault();
        if (dragId !== null) return;
        const dt = (e as DragEvent).dataTransfer;
        if (dt?.files?.length) addFiles(dt.files);
    });

    syncOptionVisibility();
    render();
}

document.querySelectorAll<HTMLElement>('[data-tool-runner]').forEach(initRunner);
