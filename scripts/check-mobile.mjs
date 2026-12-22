// Revisión en móvil sin dependencias: sirve dist/, abre Chrome sin interfaz con pantalla de móvil (protocolo CDP,
// con el fetch y WebSocket de Node) y mide cada página en varios anchos.
//
//   pnpm build && node scripts/check-mobile.mjs            informe + salida 1 si hay desbordamiento horizontal
//   node scripts/check-mobile.mjs --shots dir              además guarda una captura por página y ancho
//   node scripts/check-mobile.mjs --only es/comprimir-pdf  solo las páginas cuya ruta contenga ese texto
//   node scripts/check-mobile.mjs --widths 1280,1440       otros anchos (por defecto 360, 390 y 768)
//   CHROME=/ruta/a/chrome para otro Chrome o Chromium
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

const root = new URL('../dist/', import.meta.url).pathname;
const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const shotsDir = opt('--shots');
const only = opt('--only');
const WIDTHS = (opt('--widths') ?? '360,390,768').split(',').map(Number).filter(Boolean);
const MIN_TARGET = 44; // px recomendados para tocar con el dedo (solo se exige por debajo de 640 px, donde manda el dedo)
const MIN_FONT = 12;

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
    '.xml': 'application/xml',
    '.txt': 'text/plain',
};
const server = createServer((req, res) => {
    let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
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

// ---- páginas: todas las del sitemap ----
const sitemap = readFileSync(join(root, 'sitemap-0.xml'), 'utf8');
let paths = [...sitemap.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
if (only) paths = paths.filter((p) => p.includes(only));

// ---- Chrome por CDP ----
const port = 9300 + Math.floor(Math.random() * 500);
const profile = mkdtempSync(join(tmpdir(), 'foldyo-mobile-'));
const chrome = spawn(
    chromePath,
    ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', 'about:blank'],
    { stdio: 'ignore' },
);
const cleanup = () => {
    try {
        chrome.kill();
    } catch {}
    server.close();
};
process.on('exit', cleanup);

async function until(fn, ms = 10000) {
    const t = Date.now();
    for (;;) {
        try {
            const v = await fn();
            if (v) return v;
        } catch {}
        if (Date.now() - t > ms) throw new Error('tiempo agotado esperando a Chrome');
        await new Promise((r) => setTimeout(r, 150));
    }
}
const target = await until(async () => {
    const r = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
    return r.ok ? r.json() : null;
});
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
    } else if (m.method) for (const w of waiters) if (w.method === m.method) w.ok(m.params);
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

// ---- medición dentro de la página ----
const MEASURE = `(() => {
  const vw = document.documentElement.clientWidth;
  const visible = (el) => { const closed = el.closest('details:not([open])'); if (closed && !(el.tagName === 'SUMMARY' && el.parentElement === closed)) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !el.closest('[hidden]') && !el.closest('.sr-only'); };
  const scrolls = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') return true; } return false; };
  const label = (el) => (el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '') + ' "' + (el.textContent || '').trim().slice(0, 28) + '"');
  const over = [...document.body.querySelectorAll('*')].filter((el) => visible(el) && el.getBoundingClientRect().right > vw + 1 && !scrolls(el)).map(label);
  const inText = (el) => !!el.closest('p, li, dd, summary + div, [data-notice]') && el.tagName === 'A' && getComputedStyle(el).display === 'inline';
  const small = [...document.querySelectorAll('a[href], button, summary, select, input:not([type=hidden]), textarea')]
    .filter((el) => visible(el) && !inText(el)).filter((el) => { const r = el.getBoundingClientRect(); return vw < 640 && (r.height < ${MIN_TARGET} - 0.6 || r.width < ${MIN_TARGET} - 0.6); })
    .map((el) => { const r = el.getBoundingClientRect(); return label(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height); });
  const tiny = [...document.body.querySelectorAll('*')].filter((el) => visible(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < ${MIN_FONT})
    .map((el) => label(el) + ' ' + getComputedStyle(el).fontSize);
  return { overflowX: document.documentElement.scrollWidth > vw + 1, scrollWidth: document.documentElement.scrollWidth, vw, over: over.slice(0, 6), small, tiny };
})()`;

if (shotsDir) mkdirSync(shotsDir, { recursive: true });
let overflowPages = 0,
    rows = [];
for (const path of paths)
    for (const width of WIDTHS) {
        await send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 2, mobile: true });
        const loaded = once('Page.loadEventFired');
        await send('Page.navigate', { url: base + path });
        await loaded;
        await new Promise((r) => setTimeout(r, 250)); // scripts de la herramienta y fuentes
        const { result } = await send('Runtime.evaluate', { expression: MEASURE, returnByValue: true });
        const m = result.value;
        if (m.overflowX) overflowPages++;
        rows.push({ path, width, ...m });
        if (shotsDir) {
            const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
            writeFileSync(
                join(shotsDir, `${path.replace(/\W+/g, '_').replace(/^_|_$/g, '')}-${width}.png`),
                Buffer.from(shot.data, 'base64'),
            );
        }
    }

// ---- informe ----
console.log(`Chrome móvil: ${paths.length} páginas × ${WIDTHS.join(', ')} px\n`);
for (const r of rows) {
    const flags = [
        r.overflowX ? `DESBORDA (${r.scrollWidth}>${r.vw})` : '',
        r.small.length ? `${r.small.length} objetivos <${MIN_TARGET}px` : '',
        r.tiny.length ? `${r.tiny.length} textos <${MIN_FONT}px` : '',
    ].filter(Boolean);
    if (flags.length) console.log(`${r.path.padEnd(40)} ${String(r.width).padStart(4)}  ${flags.join(' · ')}`);
}
const bad = rows.filter((r) => r.overflowX);
for (const r of bad) console.log(`\nDesbordan en ${r.path} a ${r.width}px:\n  ${r.over.join('\n  ')}`);
const sample = rows.find((r) => r.width === 390 && r.small.length);
if (sample) console.log(`\nEjemplo de objetivos pequeños (${sample.path}, 390px):\n  ${sample.small.slice(0, 8).join('\n  ')}`);
const sampleT = rows.find((r) => r.width === 390 && r.tiny.length);
if (sampleT) console.log(`\nEjemplo de textos pequeños (${sampleT.path}, 390px):\n  ${sampleT.tiny.slice(0, 6).join('\n  ')}`);
console.log(
    `\n${overflowPages === 0 ? 'Sin desbordamiento horizontal.' : `${overflowPages} combinaciones con desbordamiento horizontal.`}`,
);
cleanup();
process.exit(overflowPages ? 1 : 0);
