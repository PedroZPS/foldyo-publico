// Comprime PDF reales en Firefox (el motor del navegador, no el proxy sharp del banco) y valida lo que sale con poppler.
// Detecta lo que el banco no puede ver: el codificador del navegador siempre devuelve JPEG en color, y eso ya rompió máscaras de transparencia.
//
//   pnpm build && node scripts/check-firefox.mjs                  corpus público por defecto, niveles light/balanced/strong
//   node scripts/check-firefox.mjs --pdf a.pdf --pdf b.pdf        otros archivos
//   node scripts/check-firefox.mjs --keep dir                     guarda cada PDF resultante
//   FIREFOX=/ruta/a/firefox para otro Firefox
// Hace falta poppler (pdftoppm, pdfinfo, pdftotext). Sale con 1 si algún resultado no pasa las comprobaciones.
// Nada sale de tu equipo: la web se sirve en local y los PDF se leen del disco.
import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join } from 'node:path';

const root = new URL('../dist/', import.meta.url).pathname;
const repo = new URL('../', import.meta.url).pathname;
const args = process.argv.slice(2);
const all = (name) => args.flatMap((a, i) => (a === name ? [args[i + 1]] : []));
const keepDir = all('--keep')[0];
const LEVELS = ['light', 'balanced', 'strong'];

const defaults = [
    'revision/corpus/nist-sp.pdf',
    'revision/corpus/pdfjs-tracemonkey.pdf',
    'revision/corpus-web/libro-texto-escaneo-jpeg.pdf',
    'revision/corpus-web/libro-escaneo-jpx.pdf',
].map((p) => repo + p);
const pdfs = (all('--pdf').length ? all('--pdf') : defaults).filter((p) => existsSync(p));
const firefox = process.env.FIREFOX ?? ['/usr/bin/firefox', '/usr/bin/firefox-esr', '/snap/bin/firefox'].find(existsSync);

const fail = (msg) => {
    console.error(msg);
    process.exit(2);
};
if (!firefox) fail('No encuentro Firefox. Indica la ruta con FIREFOX=...');
if (!existsSync(root)) fail('Falta dist/: ejecuta antes "pnpm build".');
if (pdfs.length === 0) fail('No hay PDF de prueba: revision/ no se versiona; pasa uno con --pdf archivo.pdf');
for (const t of ['pdftoppm', 'pdfinfo', 'pdftotext']) if (spawnSync(t, ['-v']).error) fail(`Falta ${t} (paquete poppler-utils).`);
if (keepDir) mkdirSync(keepDir, { recursive: true });

// ---- servidor estático + los PDF de prueba en /__t/<n> ----
const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript',
    '.mjs': 'text/javascript',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.wasm': 'application/wasm',
    '.json': 'application/json',
};
const server = createServer((q, r) => {
    const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    const test = path.match(/^\/__t\/(\d+)$/);
    let file = test ? pdfs[Number(test[1])] : join(root, path);
    if (file && existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!file || !existsSync(file)) {
        r.writeHead(404);
        r.end();
        return;
    }
    r.writeHead(200, { 'content-type': test ? 'application/pdf' : (MIME[extname(file)] ?? 'application/octet-stream') });
    r.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

// ---- Firefox por WebDriver BiDi ----
const port = 9400 + Math.floor(Math.random() * 500);
const ff = spawn(
    firefox,
    ['--headless', '--no-remote', '--profile', mkdtempSync(join(tmpdir(), 'foldyo-ff-')), `--remote-debugging-port=${port}`, 'about:blank'],
    { stdio: 'ignore' },
);
const cleanup = () => {
    try {
        ff.kill();
    } catch {}
    server.close();
};
process.on('exit', cleanup);
let ws;
for (let i = 0; i < 80 && !ws; i++) {
    try {
        const w = new WebSocket(`ws://127.0.0.1:${port}/session`);
        await new Promise((ok, no) => {
            w.onopen = ok;
            w.onerror = no;
        });
        ws = w;
    } catch {
        await new Promise((r) => setTimeout(r, 250));
    }
}
if (!ws) fail('No pude conectar con Firefox.');
let nextId = 1;
const pending = new Map();
ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    const p = m.id && pending.get(m.id);
    if (p) {
        pending.delete(m.id);
        m.type === 'error' ? p.no(new Error(`${m.error}: ${m.message}`)) : p.ok(m.result);
    }
};
const send = (method, params = {}) =>
    new Promise((ok, no) => {
        const id = nextId++;
        pending.set(id, { ok, no });
        ws.send(JSON.stringify({ id, method, params }));
    });
await send('session.new', { capabilities: {} });
const context = (await send('browsingContext.getTree', {})).contexts[0].context;
const evaluate = async (expression) => {
    const r = await send('script.evaluate', { expression, target: { context }, awaitPromise: true, resultOwnership: 'none' });
    if (r.type === 'exception') throw new Error(r.exceptionDetails.text);
    return r.result.value;
};

// Comprime el PDF número `i` con el nivel dado, con la interfaz real; devuelve { delta, notice, b64 }.
const compressInBrowser = (i, level) =>
    evaluate(`(async () => {
  const buf = await (await fetch('/__t/${i}')).arrayBuffer();
  const input = document.querySelector('[data-input]'), dt = new DataTransfer();
  dt.items.add(new File([buf], 'prueba.pdf', { type: 'application/pdf' }));
  input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 400));
  const sel = document.querySelector('[data-options] select'); sel.value = '${level}'; sel.dispatchEvent(new Event('change', { bubbles: true }));
  document.querySelector('[data-run]').click();
  for (let n = 0; n < 480; n++) {
    await new Promise((r) => setTimeout(r, 250));
    const err = document.querySelector('[data-error]'); if (err && !err.hidden) return JSON.stringify({ error: err.textContent.trim() });
    const res = document.querySelector('[data-result]');
    if (res && !res.hidden) {
      const a = document.querySelector('[data-result-links] a'); const u = new Uint8Array(await (await fetch(a.href)).arrayBuffer()); let bin = '';
      for (let k = 0; k < u.length; k += 32768) bin += String.fromCharCode(...u.subarray(k, k + 32768));
      const notice = document.querySelector('[data-notice]');
      return JSON.stringify({ delta: document.querySelector('[data-size-delta]')?.textContent.trim() ?? '', notice: notice && !notice.hidden ? notice.textContent.trim().slice(0, 60) : '', b64: btoa(bin) });
    }
  }
  return JSON.stringify({ error: 'tiempo agotado' });
})()`).then(JSON.parse);

// ---- validación con poppler ----
const run = (cmd, a) => spawnSync(cmd, a, { encoding: 'utf8', maxBuffer: 1 << 28 });
const textHash = (f) =>
    createHash('md5')
        .update(run('pdftotext', [f, '-']).stdout ?? '')
        .digest('hex');
const pages = (f) => Number(/Pages:\s+(\d+)/.exec(run('pdfinfo', [f]).stdout ?? '')?.[1] ?? 0);
function imageErrors(f) {
    const dir = mkdtempSync(join(tmpdir(), 'foldyo-render-'));
    const r = run('pdftoppm', ['-r', '20', '-png', f, join(dir, 'p')]);
    return (r.stderr ?? '').split('\n').filter((l) => /error/i.test(l));
}

const work = mkdtempSync(join(tmpdir(), 'foldyo-out-'));
let failures = 0;
console.log(`Firefox real · ${pdfs.length} PDF × ${LEVELS.length} niveles\n`);
for (let i = 0; i < pdfs.length; i++) {
    const src = pdfs[i],
        name = basename(src, '.pdf');
    const want = { pages: pages(src), text: textHash(src), errors: imageErrors(src).length };
    for (const level of LEVELS) {
        await send('browsingContext.navigate', { context, url: `${base}/es/comprimir-pdf/`, wait: 'complete' });
        await new Promise((r) => setTimeout(r, 300));
        const row = `${name.slice(0, 32).padEnd(33)} ${level.padEnd(9)}`;
        let r;
        try {
            r = await compressInBrowser(i, level);
        } catch (e) {
            r = { error: e.message };
        }
        if (r.error) {
            failures++;
            console.log(`${row} FALLA: ${r.error}`);
            continue;
        }
        if (!r.b64) {
            console.log(`${row} ${r.notice || r.delta || 'sin cambios'}`);
            continue;
        }
        const out = join(work, `${name}-${level}.pdf`);
        writeFileSync(out, Buffer.from(r.b64, 'base64'));
        if (keepDir) writeFileSync(join(keepDir, `${name}-${level}.pdf`), Buffer.from(r.b64, 'base64'));
        const problems = [];
        const errs = imageErrors(out);
        if (errs.length > want.errors) problems.push(`${errs.length - want.errors} errores de imagen (${errs[0].trim()})`);
        if (pages(out) !== want.pages) problems.push(`páginas ${pages(out)} ≠ ${want.pages}`);
        if (textHash(out) !== want.text) problems.push('el texto cambió');
        if (problems.length) failures++;
        console.log(
            `${row} ${(r.delta || r.notice || 'sin cambios (se devuelve el original)').padEnd(34)} ${problems.length ? 'FALLA: ' + problems.join('; ') : 'ok'}`,
        );
    }
}
console.log(failures ? `\n${failures} resultado(s) con problemas.` : '\nTodos los resultados son válidos.');
cleanup();
process.exit(failures ? 1 : 0);
