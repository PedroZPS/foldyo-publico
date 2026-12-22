// Visor ampliado: un <dialog> con la página actual, paso de página y zoom.
import { openPdf, renderPage } from './pdf-preview';
import { fmt } from './ui-kit';

const ZOOMS = [0.5, 0.75, 1, 1.5, 2, 3];
const MAX_CANVAS_CSS = 2400;

export function createViewer(dialog: HTMLDialogElement, ui: Record<string, string>) {
    const $ = <T extends HTMLElement>(sel: string) => dialog.querySelector<T>(sel)!;
    const title = $<HTMLElement>('[data-viewer-title]');
    const stage = $<HTMLElement>('[data-viewer-stage]');
    const pageLabel = $<HTMLElement>('[data-viewer-page]');
    const prevBtn = $<HTMLButtonElement>('[data-viewer-prev]');
    const nextBtn = $<HTMLButtonElement>('[data-viewer-next]');
    const zoomOutBtn = $<HTMLButtonElement>('[data-viewer-zoom-out]');
    const zoomInBtn = $<HTMLButtonElement>('[data-viewer-zoom-in]');
    const zoomLabel = $<HTMLElement>('[data-viewer-zoom]');
    const nav = $<HTMLElement>('[data-viewer-nav]');

    let file: File | null = null;
    let page = 1;
    let total = 1;
    let zoom = 2; // índice en ZOOMS → 100 % = la página entera a la vista
    let token = 0;
    let imageUrl = '';
    let rotationOf: (page: number) => number = () => 0;

    function controls() {
        pageLabel.textContent = fmt(ui.pageOf, { n: page, total });
        prevBtn.disabled = page <= 1;
        nextBtn.disabled = page >= total;
        zoomOutBtn.disabled = zoom === 0;
        zoomInBtn.disabled = zoom === ZOOMS.length - 1;
        zoomLabel.textContent = `${Math.round(ZOOMS[zoom] * 100)} %`;
    }

    function showMessage(text: string) {
        const p = document.createElement('p');
        p.className = 'm-auto p-6 text-center text-sm text-slate-500 dark:text-slate-400';
        p.textContent = text;
        stage.replaceChildren(p);
    }

    async function draw() {
        if (!file) return;
        const my = ++token;
        controls();
        // Caja visible del escenario (menos su padding) escalada por el zoom
        const z = ZOOMS[zoom];
        const boxW = Math.min(MAX_CANVAS_CSS, Math.max(160, stage.clientWidth - 32) * z);
        const boxH = Math.min(MAX_CANVAS_CSS, Math.max(160, stage.clientHeight - 32) * z);
        if (file.type.startsWith('image/')) {
            const img = document.createElement('img');
            img.src = imageUrl;
            img.alt = file.name;
            img.className = 'm-auto block h-auto max-w-none bg-white shadow-md';
            img.style.maxWidth = img.style.maxHeight = 'none';
            img.addEventListener(
                'load',
                () => {
                    const fit = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
                    img.style.width = `${Math.round(img.naturalWidth * fit)}px`;
                },
                { once: true },
            );
            stage.replaceChildren(img);
            return;
        }
        stage.setAttribute('aria-busy', 'true');
        try {
            const doc = await openPdf(file);
            if (my !== token) return;
            total = doc.numPages;
            controls();
            const canvas = await renderPage(doc, page, boxW, boxH, rotationOf(page));
            if (my !== token) return;
            canvas.className = 'm-auto block h-auto max-w-none bg-white shadow-md';
            canvas.setAttribute('role', 'img');
            canvas.setAttribute('aria-label', `${file.name} · ${fmt(ui.pageOf, { n: page, total })}`);
            stage.replaceChildren(canvas);
        } catch {
            if (my === token) showMessage(ui.previewUnavailable);
        } finally {
            if (my === token) stage.removeAttribute('aria-busy');
        }
    }

    const go = (d: number) => {
        const next = Math.min(total, Math.max(1, page + d));
        if (next === page) return;
        page = next;
        stage.scrollTo(0, 0);
        draw();
    };
    const zoomBy = (d: number) => {
        const next = Math.min(ZOOMS.length - 1, Math.max(0, zoom + d));
        if (next === zoom) return;
        zoom = next;
        draw();
    };

    prevBtn.addEventListener('click', () => go(-1));
    nextBtn.addEventListener('click', () => go(1));
    zoomOutBtn.addEventListener('click', () => zoomBy(-1));
    zoomInBtn.addEventListener('click', () => zoomBy(1));
    dialog.querySelector('[data-viewer-close]')!.addEventListener('click', () => dialog.close());
    // Clic en el fondo (fuera de la caja) cierra
    dialog.addEventListener('click', (e) => {
        if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener('keydown', (e) => {
        if ((e.target as HTMLElement).closest('button') && (e.key === 'Enter' || e.key === ' ')) return;
        if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1);
        else if (e.key === 'ArrowRight' || e.key === 'PageDown') go(1);
        else if (e.key === '+' || e.key === '=') zoomBy(1);
        else if (e.key === '-') zoomBy(-1);
        else return;
        e.preventDefault();
    });
    dialog.addEventListener('close', () => {
        token++;
        stage.replaceChildren();
        if (imageUrl) URL.revokeObjectURL(imageUrl);
        imageUrl = '';
        file = null;
    });

    return {
        /** `rotation` da el giro extra de cada página (lo que el usuario giró en la cuadrícula). */
        open(f: File, pages = 1, startPage = 1, rotation: (page: number) => number = () => 0) {
            file = f;
            rotationOf = rotation;
            total = Math.max(1, pages);
            page = Math.min(total, Math.max(1, startPage));
            zoom = 2;
            title.textContent = f.name;
            title.title = f.name;
            const isImage = f.type.startsWith('image/');
            nav.hidden = isImage;
            if (isImage) imageUrl = URL.createObjectURL(f);
            stage.replaceChildren();
            dialog.showModal();
            draw();
        },
    };
}
