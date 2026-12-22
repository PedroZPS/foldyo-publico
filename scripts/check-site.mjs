// Verifica el sitio construido (dist/). Uso: pnpm check   (después de pnpm build)
// Falla (exit 1) ante errores de SEO/enlaces. Con --strict también falla si los textos legales son borrador.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const strict = process.argv.includes('--strict');
const errors = [];
const warnings = [];
const err = (page, msg) => errors.push(`${page}: ${msg}`);

function walk(dir) {
    return readdirSync(dir).flatMap((n) => {
        const p = join(dir, n);
        return statSync(p).isDirectory() ? walk(p) : [p];
    });
}
const htmlFiles = walk(DIST).filter((f) => f.endsWith('.html'));
const pageUrl = (f) =>
    '/' +
    relative(DIST, f)
        .replace(/index\.html$/, '')
        .replace(/\.html$/, '');
const attr = (tag, name) => (tag.match(new RegExp(`${name}="([^"]*)"`)) || [])[1];

const pages = new Map();
for (const f of htmlFiles) pages.set(pageUrl(f), readFileSync(f, 'utf8'));

const SITE = 'https://foldyo.com';
const indexable = [];
const gaMissing = new Set();

for (const [url, html] of pages) {
    const robots = (html.match(/<meta name="robots" content="([^"]*)"/) || [])[1] || '';
    const noindex = /noindex/.test(robots);
    const isRoot = url === '/';
    const is404 = url === '/404';
    if (!noindex) indexable.push(url);

    const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
    const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1];
    if (!title) err(url, 'sin <title>');
    else if (title.length > 70) warnings.push(`${url}: título largo (${title.length})`);
    if (!isRoot && !desc) err(url, 'sin meta description');
    else if (desc && (desc.length < 70 || desc.length > 175)) warnings.push(`${url}: description de ${desc.length} caracteres`);

    const h1s = (html.match(/<h1[ >]/g) || []).length;
    if (!isRoot && h1s !== 1) err(url, `h1 = ${h1s} (debe ser 1)`);
    if (!/<html lang="[^"]+"/.test(html)) err(url, 'sin lang en <html>');

    if (!noindex && !isRoot && !is404) {
        const canon = (html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1];
        if (canon !== SITE + url) err(url, `canonical incorrecto (${canon})`);
        // hreflang: 4 idiomas + x-default, y recíproco
        const alts = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)];
        if (alts.length !== 5) err(url, `hreflang = ${alts.length} (esperado 5)`);
        for (const [, , href] of alts) {
            const path = href.replace(SITE, '');
            const other = pages.get(path);
            if (!other) err(url, `hreflang apunta a página inexistente ${path}`);
            else if (!other.includes(`hreflang="${(html.match(/<html lang="([^"]+)"/) || [])[1]}" href="${SITE + url}"`))
                err(url, `hreflang no recíproco con ${path}`);
        }
    }

    // Banner de consentimiento en todas las páginas con layout (no en la redirección raíz)
    if (!isRoot) {
        const b = html.match(/<div[^>]*data-consent-banner[^>]*>/);
        if (!b) err(url, 'falta el banner de consentimiento');
        else if (!/data-ga-id="[^"]+"/.test(b[0])) gaMissing.add(url);
    }

    // JSON-LD válido
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
        try {
            JSON.parse(m[1]);
        } catch {
            err(url, 'JSON-LD inválido');
        }
    }

    // Enlaces internos
    for (const m of html.matchAll(/<a [^>]*href="([^"#?]+)[^"]*"/g)) {
        const href = m[1];
        if (/^(https?:|mailto:|tel:)/.test(href) || href.startsWith('#')) continue;
        const target = href.endsWith('/') ? href : href;
        const ok = pages.has(target) || pages.has(target + '/') || existsSync(join(DIST, target));
        if (!ok) err(url, `enlace roto → ${href}`);
    }
    // Imágenes con alt
    for (const m of html.matchAll(/<img [^>]*>/g)) if (!/ alt=/.test(m[0])) err(url, 'img sin alt');
    // Recursos externos (el sitio promete no contactar terceros)
    for (const m of html.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/g)) {
        const u = m[1];
        if (!u.startsWith(SITE) && !/schema\.org|w3\.org/.test(u)) warnings.push(`${url}: recurso externo ${u}`);
    }
}

// Sitemap: debe listar exactamente las páginas indexables (sin raíz ni noindex)
const smFiles = readdirSync(DIST).filter((n) => /^sitemap-\d+\.xml$/.test(n));
const sitemapLocs = smFiles.flatMap((n) => [...readFileSync(join(DIST, n), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
const expected = indexable.filter((u) => u !== '/' && u !== '/404').map((u) => SITE + u);
for (const e of expected) if (!sitemapLocs.includes(e)) err('sitemap', `falta ${e}`);
for (const s of sitemapLocs) if (!expected.includes(s)) err('sitemap', `no debería estar: ${s}`);

for (const f of ['robots.txt', 'og.png', 'favicon.svg', '_headers']) if (!existsSync(join(DIST, f))) err('dist', `falta ${f}`);

// Estado legal
const legalDraft = [...pages.values()].some((h) => h.includes('role="note"') && /BORRADOR|DRAFT|RASCUNHO|DRAF/.test(h));
if (legalDraft) {
    const msg = 'Textos legales en BORRADOR (SITE.legalReviewed=false o datos PENDIENTE). No publicar con anuncios hasta revisarlos.';
    (strict ? errors : warnings).push(`legal: ${msg}`);
}

if (gaMissing.size) {
    const msg = `PUBLIC_GA_ID no está definido en el build (${gaMissing.size} páginas): el banner aparece pero Google Analytics no se cargaría, y la política de privacidad dice que sí se usa.`;
    (strict ? errors : warnings).push(`analytics: ${msg}`);
}

console.log(`${pages.size} páginas revisadas, ${indexable.length} indexables, ${sitemapLocs.length} en el sitemap.`);
warnings.forEach((w) => console.log('AVISO ', w));
errors.forEach((e) => console.log('ERROR ', e));
console.log(errors.length ? `\n${errors.length} error(es)` : '\nsin errores');
process.exit(errors.length ? 1 : 0);
