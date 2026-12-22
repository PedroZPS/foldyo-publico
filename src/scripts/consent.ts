// Gestión de consentimiento para la analítica (Google Analytics 4).
// Reglas:
//  - Visitantes del EEE y del Reino Unido (o de país desconocido): no hay analítica, ni banner, ni nada guardado.
//  - Resto: antes de aceptar NO se carga nada de Google ni se crean cookies de analítica.
//  - Aceptar y rechazar tienen la misma prominencia; la retirada es tan fácil como la aceptación (enlace en el pie).
//  - Sin aceptación, las herramientas funcionan igual (no hay "cookie wall").
//  - La elección se guarda en localStorage (clave foldyo_consent), sin datos personales.

import { analyticsAllowedFor, parseTraceLoc } from './region';

const KEY = 'foldyo_consent';
const VERSION = 1;

declare global {
    interface Window {
        dataLayer: unknown[];
        gtag?: (...args: unknown[]) => void;
        foldyoTrack?: (name: string, params?: Record<string, string | number>) => void;
        [k: `ga-disable-${string}`]: boolean | undefined;
    }
}

type Stored = { v: number; analytics: boolean; t: string };

function readChoice(): Stored | null {
    try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return null;
        const o = JSON.parse(raw) as Stored;
        return o.v === VERSION && typeof o.analytics === 'boolean' ? o : null;
    } catch {
        return null;
    }
}
function saveChoice(analytics: boolean) {
    try {
        localStorage.setItem(KEY, JSON.stringify({ v: VERSION, analytics, t: new Date().toISOString() } satisfies Stored));
    } catch {
        /* almacenamiento bloqueado: la elección vale solo para esta página */
    }
}

/** País del visitante según Cloudflare (`/cdn-cgi/trace`, mismo origen). En desarrollo: ?geo=XX (por defecto PE). */
async function detectCountry(): Promise<string | null> {
    if (import.meta.env.DEV) return new URLSearchParams(location.search).get('geo')?.toUpperCase() ?? 'PE';
    try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 3000);
        const res = await fetch('/cdn-cgi/trace', { cache: 'no-store', signal: ctrl.signal });
        clearTimeout(timer);
        if (!res.ok) return null;
        return parseTraceLoc(await res.text());
    } catch {
        return null;
    }
}

function deleteAnalyticsCookies(gaId: string) {
    const names = ['_ga', gaId ? `_ga_${gaId.replace(/^G-/, '')}` : ''].filter(Boolean);
    const host = location.hostname;
    const parts = host.split('.');
    const domains = new Set<string>(['', host, `.${host}`]);
    for (let i = 1; i < parts.length - 1; i++) domains.add(`.${parts.slice(i).join('.')}`);
    // También cualquier cookie _ga_* que exista
    document.cookie.split(';').forEach((c) => {
        const n = c.split('=')[0].trim();
        if (n.startsWith('_ga_') && !names.includes(n)) names.push(n);
    });
    names.forEach((n) =>
        domains.forEach((d) => {
            document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? `; domain=${d}` : ''}`;
        }),
    );
}

async function init() {
    const banner = document.querySelector<HTMLElement>('[data-consent-banner]');
    if (!banner) return;
    const gaId = banner.dataset.gaId || '';
    const consentOnly = document.querySelectorAll<HTMLElement>('[data-consent-only]');

    // Opción A: sin analítica en el EEE/Reino Unido ni cuando no se conoce el país (falla cerrado).
    const allowed = analyticsAllowedFor(await detectCountry());
    if (!allowed) {
        deleteAnalyticsCookies(gaId); // por si quedaron de una visita anterior desde otro país
        banner.remove();
        consentOnly.forEach((el) => el.remove());
        return;
    }
    consentOnly.forEach((el) => (el.hidden = false));

    const accept = banner.querySelector<HTMLButtonElement>('[data-consent-accept]')!;
    const reject = banner.querySelector<HTMLButtonElement>('[data-consent-reject]')!;
    let loaded = false;

    const show = () => {
        banner.hidden = false;
        accept.focus({ preventScroll: true });
    };
    const hide = () => {
        banner.hidden = true;
    };

    function loadAnalytics() {
        if (loaded || !gaId) return;
        loaded = true;
        window[`ga-disable-${gaId}`] = false;
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () {
            // eslint-disable-next-line prefer-rest-params
            window.dataLayer.push(arguments);
        };
        // Consent Mode v2: por defecto todo denegado; solo se concede analytics_storage tras aceptar.
        window.gtag('consent', 'default', {
            analytics_storage: 'denied',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied',
        });
        window.gtag('consent', 'update', { analytics_storage: 'granted' });
        window.gtag('js', new Date());
        window.gtag('config', gaId, {
            allow_google_signals: false,
            allow_ad_personalization_signals: false,
        });
        const s = document.createElement('script');
        s.async = true;
        s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
        document.head.appendChild(s);
    }

    function disableAnalytics() {
        if (gaId) window[`ga-disable-${gaId}`] = true;
        window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
        deleteAnalyticsCookies(gaId);
    }

    // Eventos de uso (nunca nombres ni contenido de archivos).
    window.foldyoTrack = (name, params) => {
        if (loaded && window.gtag && readChoice()?.analytics) window.gtag('event', name, params ?? {});
    };

    accept.addEventListener('click', () => {
        saveChoice(true);
        hide();
        loadAnalytics();
    });
    reject.addEventListener('click', () => {
        saveChoice(false);
        hide();
        disableAnalytics();
    });
    document.querySelectorAll('[data-open-consent]').forEach((el) => el.addEventListener('click', show));

    const choice = readChoice();
    if (!choice) show();
    else if (choice.analytics) loadAnalytics();
}

void init();
export {};
