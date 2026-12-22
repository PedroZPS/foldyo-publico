// Recorrido de las herramientas en Chrome sin interfaz (protocolo CDP, sin dependencias de navegador):
// sirve dist/, carga PDFs de prueba en cada herramienta, hace clics como una persona, pulsa el botón,
// descarga el resultado y lo comprueba en Node (páginas, giros, archivos). También vigila errores de
// JavaScript y desbordamiento horizontal.
//
//   pnpm build && pnpm check:tools        informe + salida 1 si algo falla
//   pnpm check:tools --only rotate        solo los escenarios cuyo nombre contenga ese texto
//   pnpm check:tools --shots dir          además guarda una captura por escenario
//   CHROME=/ruta/a/chrome para otro Chrome o Chromium
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { unzipSync } from 'fflate';

const root = new URL('../dist/', import.meta.url).pathname;
const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const shotsDir = opt('--shots');
const only = opt('--only');

const chromePath =
    process.env.CHROME ??
    ['/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(existsSync);
if (!chromePath) {
    console.error('No encuentro Chrome. Indica la ruta con CHROME=...');
    process.exit(2);
}
if (!existsSync(root)) {
    console.error('Falta dist/: ejecuta antes "pnpm build".');
    process.exit(2);
}
if (shotsDir) mkdirSync(shotsDir, { recursive: true });

// ---- archivos de prueba ----
async function makePdf(name, pages, color, landscape = false) {
    const d = await PDFDocument.create();
    const f = await d.embedFont(StandardFonts.Helvetica);
    for (let i = 1; i <= pages; i++) {
        const [w, h] = landscape ? [842, 595] : [595, 842];
        const p = d.addPage([w, h]);
        p.drawRectangle({ x: 40, y: h - 140, width: w - 80, height: 90, color: rgb(...color) });
        p.drawText(name, { x: 60, y: h - 105, size: 26, font: f, color: rgb(1, 1, 1) });
        p.drawText(`Página ${i} de ${pages}`, { x: 60, y: h - 200, size: 40, font: f });
        for (let k = 0; k < 18; k++)
            p.drawText('Lorem ipsum dolor sit amet, consectetur adipiscing elit.', { x: 60, y: h - 260 - k * 22, size: 12, font: f });
    }
    return Buffer.from(await d.save()).toString('base64');
}
const PDFS = {
    'contrato.pdf': await makePdf('contrato.pdf', 3, [0.2, 0.3, 0.8]),
    'factura.pdf': await makePdf('factura.pdf', 1, [0.8, 0.3, 0.2]),
    'informe.pdf': await makePdf('informe.pdf', 12, [0.1, 0.6, 0.3], true),
};

// ---- servidor estático mínimo ----
const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript',
    '.mjs': 'text/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.json': 'application/json',
    '.wasm': 'application/wasm',
    '.png': 'image/png',
};
const server = createServer((req, res) => {
    const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    let file = join(root, p);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file)) {
        res.writeHead(404);
        res.end('no');
        return;
    }
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

// ---- Chrome por CDP ----
// Chrome decide al arrancar si hay ratón (hover) o dedo: CDP no lo cambia en caliente para matchMedia('(hover: none)'),
// así que se arranca un Chrome por tipo de dispositivo (--blink-settings) y se reinicia al cambiar.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pageErrors = [];
let browser = null;
process.on('exit', () => {
    browser?.close();
    server.close();
});

async function openBrowser(touch) {
    const port = 9300 + Math.floor(Math.random() * 500);
    const input = touch
        ? 'primaryHoverType=1,availableHoverTypes=1,primaryPointerType=2,availablePointerTypes=2'
        : 'primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4';
    const chrome = spawn(
        chromePath,
        [
            '--headless=new',
            `--blink-settings=${input}`,
            `--remote-debugging-port=${port}`,
            `--user-data-dir=${mkdtempSync(join(tmpdir(), 'foldyo-tools-'))}`,
            '--no-first-run',
            '--disable-gpu',
            // pdf.js dibuja con requestAnimationFrame: sin esto las miniaturas van a cámara lenta en segundo plano
            '--disable-background-timer-throttling',
            '--disable-renderer-backgrounding',
            'about:blank',
        ],
        { stdio: 'ignore' },
    );
    let target;
    for (let i = 0; i < 80 && !target; i++) {
        try {
            const r = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
            if (r.ok) target = await r.json();
        } catch {}
        if (!target) await sleep(150);
    }
    if (!target) {
        console.error('Chrome no arrancó.');
        process.exit(2);
    }
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r, j) => {
        ws.onopen = r;
        ws.onerror = j;
    });
    let nextId = 1;
    const pending = new Map();
    const waiters = [];
    ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.id && pending.has(m.id)) {
            const { ok, fail } = pending.get(m.id);
            pending.delete(m.id);
            m.error ? fail(new Error(m.error.message)) : ok(m.result);
        } else if (m.method === 'Runtime.exceptionThrown') {
            pageErrors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
        } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
            pageErrors.push(m.params.args.map((a) => a.value ?? a.description).join(' '));
        } else if (m.method) for (const w of [...waiters]) if (w.method === m.method) w.ok(m.params);
    };
    const send = (method, params = {}) =>
        new Promise((ok, fail) => {
            const id = nextId++;
            pending.set(id, { ok, fail });
            ws.send(JSON.stringify({ id, method, params }));
        });
    const once = (method) =>
        new Promise((ok) => {
            const w = {
                method,
                ok: (p) => {
                    waiters.splice(waiters.indexOf(w), 1);
                    ok(p);
                },
            };
            waiters.push(w);
        });
    await send('Page.enable');
    await send('Runtime.enable');
    const evaluate = async (body) => {
        const r = await send('Runtime.evaluate', { expression: `(async () => { ${body} })()`, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
        return r.result.value;
    };
    const close = () => {
        try {
            ws.close();
            chrome.kill();
        } catch {}
    };
    return { touch, send, once, evaluate, close };
}

// ---- acciones dentro de la página (código que se ejecuta en Chrome) ----
const wait = (ms) => `await new Promise((r) => setTimeout(r, ${ms}));`;
const until = (cond, ms = 15000) =>
    `for (const t = Date.now(); !(${cond}); ) { if (Date.now() - t > ${ms}) throw new Error('tiempo agotado: ' + ${JSON.stringify(cond)}); ${wait(100)} }`;

function load(names) {
    return `
        const pdfs = ${JSON.stringify(Object.fromEntries(names.filter((n) => PDFS[n]).map((n) => [n, PDFS[n]])))};
        const dt = new DataTransfer();
        for (const n of ${JSON.stringify(names)}) {
            if (n.endsWith('.png')) {
                const c = new OffscreenCanvas(500, 700);
                const g = c.getContext('2d');
                g.fillStyle = '#0ea5e9'; g.fillRect(0, 0, 500, 700); g.fillStyle = '#fff'; g.font = 'bold 60px sans-serif'; g.fillText(n, 30, 120);
                dt.items.add(new File([await c.convertToBlob({ type: 'image/png' })], n, { type: 'image/png' }));
            } else dt.items.add(new File([Uint8Array.from(atob(pdfs[n]), (c) => c.charCodeAt(0))], n, { type: 'application/pdf' }));
        }
        const input = document.querySelector('[data-input]');
        input.files = dt.files;
        input.dispatchEvent(new Event('change'));
        ${until(`document.querySelectorAll('[data-list-wrap] img').length > 0`)}`;
}
const click = (sel) => `document.querySelector(${JSON.stringify(sel)}).click(); ${wait(300)}`;
/** Clic en la página n (desde 1) de la cuadrícula; `inner` elige un botón de la tarjeta. */
const page = (n, inner = ':scope > div > button') =>
    `${until(`document.querySelectorAll('[data-pages] li').length >= ${n}`)}
    document.querySelectorAll('[data-pages] li')[${n - 1}].querySelector(${JSON.stringify(inner)}).click(); ${wait(250)}`;
const RUN = `
    ${until(`!document.querySelector('[data-run]').disabled`)}
    document.querySelector('[data-run]').click();
    ${until(`!document.querySelector('[data-result]').hidden`, 60000)}
    const out = [];
    for (const a of document.querySelectorAll('[data-result-links] a')) {
        const bytes = new Uint8Array(await (await fetch(a.href)).arrayBuffer());
        let s = '';
        for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        out.push({ name: a.download, b64: btoa(s) });
    }
    return out;`;
// Qué se ve cuando algo falla: el error, el progreso y el resumen del pie
const STATE = `return [...document.querySelectorAll("[data-error], [data-progress-label], [data-summary], [data-notice]")].filter((e) => !e.hidden && e.textContent.trim()).map((e) => e.textContent.trim().replace(/\\s+/g, " ")).join(" | ") || "(nada visible)";`;
// La vista Páginas de Unir se activa cuando están todas las miniaturas
const PAGES_VIEW = `${until(`!document.querySelector('[data-view="pages"]').disabled`)} ${click('[data-view="pages"]')}`;
const OPEN_MORE = `document.querySelector('header nav details').open = true; ${wait(200)}`;

// ---- comprobaciones en Node ----
const fromB64 = (b) => new Uint8Array(Buffer.from(b, 'base64'));
async function pdfInfo(bytes) {
    const d = await PDFDocument.load(bytes);
    return { pages: d.getPageCount(), rotations: d.getPages().map((p) => p.getRotation().angle) };
}
/** Abre el resultado: un PDF suelto o los PDF de un .zip. */
async function pdfsOf(out) {
    const files = [];
    // Con varios resultados la página ofrece el .zip y además cada archivo suelto: basta con el .zip
    if (out.some((f) => f.name.endsWith('.zip'))) out = out.filter((f) => f.name.endsWith('.zip'));
    for (const f of out) {
        if (f.name.endsWith('.zip')) {
            for (const [name, bytes] of Object.entries(unzipSync(fromB64(f.b64)))) files.push({ name, ...(await pdfInfo(bytes)) });
        } else if (f.name.endsWith('.pdf')) files.push({ name: f.name, ...(await pdfInfo(fromB64(f.b64))) });
        else files.push({ name: f.name });
    }
    return files;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const DESK = { width: 1366, height: 860, mobile: false };
const TOUCH = { width: 390, height: 844, mobile: true };
const scenarios = [
    {
        // Se pulsa el botón sin esperar a todas las miniaturas: el resultado no debe desaparecer cuando lleguen
        name: 'merge-files',
        path: '/es/unir-pdf/',
        files: ['contrato.pdf', 'factura.pdf', 'informe.pdf'],
        act: RUN,
        expect: async (out) =>
            same(
                (await pdfsOf(out)).map((f) => f.pages),
                [16],
            ),
        want: 'un PDF de 16 páginas',
    },
    {
        name: 'merge-pages',
        path: '/es/unir-pdf/',
        files: ['contrato.pdf', 'factura.pdf', 'informe.pdf'],
        act: PAGES_VIEW + page(2, '[aria-label^="Girar a la derecha"]') + page(4, '[aria-label^="Quitar página"]') + RUN,
        expect: async (out) => {
            const [f] = await pdfsOf(out);
            return f.pages === 15 && f.rotations[1] === 90 && f.rotations.filter(Boolean).length === 1;
        },
        want: '15 páginas, solo la 2.ª girada 90°',
    },
    {
        name: 'merge-pages-touch',
        device: TOUCH,
        path: '/es/unir-pdf/',
        files: ['contrato.pdf', 'factura.pdf', 'informe.pdf'],
        act:
            PAGES_VIEW + page(4) + page(4, '[aria-label^="Quitar página"]') + page(2) + page(2, '[aria-label^="Mover a la derecha"]') + RUN,
        expect: async (out) =>
            same(
                (await pdfsOf(out)).map((f) => f.pages),
                [15],
            ),
        want: 'un PDF de 15 páginas',
    },
    {
        name: 'split',
        path: '/es/dividir-pdf/',
        files: ['informe.pdf'],
        act: page(2) + page(3) + page(9) + RUN,
        expect: async (out) =>
            same(
                (await pdfsOf(out)).map((f) => f.pages),
                [2, 1],
            ),
        want: 'dos PDF: páginas 2–3 y página 9',
    },
    {
        name: 'rotate',
        path: '/es/rotar-pdf/',
        files: ['contrato.pdf'],
        act: page(1) + click('[data-board-action="rotate-right"]') + RUN,
        expect: async (out) =>
            same(
                (await pdfsOf(out)).map((f) => f.rotations),
                [[180, 90, 90]],
            ),
        want: 'giros 180°, 90°, 90°',
    },
    {
        name: 'delete-pages',
        path: '/es/eliminar-paginas-pdf/',
        files: ['informe.pdf'],
        act: page(2) + page(5) + RUN,
        expect: async (out) =>
            same(
                (await pdfsOf(out)).map((f) => f.pages),
                [10],
            ),
        want: 'un PDF de 10 páginas',
    },
    {
        name: 'compress',
        path: '/es/comprimir-pdf/',
        files: ['contrato.pdf'],
        act: RUN,
        expect: async (out) =>
            same(
                (await pdfsOf(out)).map((f) => f.pages),
                [3],
            ),
        want: 'un PDF de 3 páginas',
    },
    {
        name: 'jpg-to-pdf',
        path: '/es/jpg-a-pdf/',
        files: ['foto-1.png', 'foto-2.png'],
        act: RUN,
        expect: async (out) =>
            same(
                (await pdfsOf(out)).map((f) => f.pages),
                [2],
            ),
        want: 'un PDF de 2 páginas',
    },
    {
        name: 'pdf-to-word',
        path: '/es/pdf-a-word/',
        files: ['factura.pdf'],
        act: RUN,
        expect: async (out) => out.length === 1 && out[0].name.endsWith('.docx') && 'word/document.xml' in unzipSync(fromB64(out[0].b64)),
        want: 'un .docx válido',
    },
    { name: 'header-1024', device: { width: 1024, height: 800, mobile: false }, path: '/pt/juntar-pdf/', act: OPEN_MORE },
    { name: 'header-1280', device: { width: 1280, height: 800, mobile: false }, path: '/id/gabung-pdf/', act: OPEN_MORE },
].filter((s) => !only || s.name.includes(only));

// ---- ejecución ----
let fails = 0;
for (const sc of scenarios) {
    const dev = sc.device ?? DESK;
    if (browser?.touch !== dev.mobile) {
        browser?.close();
        browser = await openBrowser(dev.mobile);
    }
    const { send, once, evaluate } = browser;
    await send('Emulation.setDeviceMetricsOverride', {
        width: dev.width,
        height: dev.height,
        deviceScaleFactor: dev.mobile ? 2 : 1,
        mobile: dev.mobile,
    });
    await send('Emulation.setTouchEmulationEnabled', { enabled: dev.mobile });
    const loaded = once('Page.loadEventFired');
    await send('Page.navigate', { url: base + sc.path });
    await loaded;
    await sleep(300);
    pageErrors.length = 0;
    const problems = [];
    try {
        if (sc.files) await evaluate(load(sc.files));
        const out = sc.act ? await evaluate(sc.act) : null;
        if (sc.expect && !(await sc.expect(out))) problems.push(`se esperaba ${sc.want}; salió ${JSON.stringify(await pdfsOf(out))}`);
        const overflow = await evaluate('return document.documentElement.scrollWidth - document.documentElement.clientWidth;');
        if (overflow > 0) problems.push(`desborda ${overflow}px en horizontal`);
    } catch (e) {
        problems.push(e.message.split('\n')[0]);
        const state = await browser.evaluate(STATE).catch(() => null);
        if (state) problems.push(`estado: ${state}`);
    }
    problems.push(...pageErrors.map((e) => `error en la página: ${e.split('\n')[0]}`));
    if (shotsDir) {
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        writeFileSync(join(shotsDir, `${sc.name}.png`), Buffer.from(shot.data, 'base64'));
    }
    if (problems.length) fails++;
    console.log(problems.length ? 'FALLA' : 'OK   ', sc.name, problems.length ? `\n      ${problems.join('\n      ')}` : '');
}
console.log(fails ? `\n${fails} escenario(s) fallaron` : `\n${scenarios.length} escenarios correctos`);
process.exit(fails ? 1 : 0);
