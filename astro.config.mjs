import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import { SITE } from './src/site.ts';
import { LEGAL } from './src/i18n/legal.ts';

// Única fuente de verdad: src/site.ts (legalReviewed) y src/i18n/legal.ts (slugs legales por idioma).
const legalReviewed = SITE.legalReviewed;
const legalSlugs = Object.values(LEGAL).flatMap((docs) => Object.values(docs).map((d) => d.slug));

export default defineConfig({
    site: 'https://foldyo.com',
    trailingSlash: 'always',
    integrations: [
        sitemap({
            // La raíz solo redirige según el idioma del navegador; no debe indexarse.
            // Las páginas legales en borrador llevan noindex: no se listan hasta que SITE.legalReviewed sea true.
            filter: (page) => {
                const path = new URL(page).pathname;
                if (path === '/') return false;
                const isLegal = legalSlugs.some((s) => path.includes(`/${s}/`));
                return !(isLegal && !legalReviewed);
            },
            // Sin opción `i18n`: empareja idiomas por slug idéntico y nuestros slugs están traducidos, así que
            // generaba alternativas incompletas. El hreflang completo va en el <head> (BaseLayout.astro).
        }),
    ],
    vite: {
        plugins: [tailwindcss()],
        worker: { format: 'es' },
        // Sin scripts en línea: la CSP (public/_headers) no usa 'unsafe-inline' ni hashes.
        build: { assetsInlineLimit: 0 },
    },
});
