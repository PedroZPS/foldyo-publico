export const LOCALES = ['en', 'es', 'pt', 'id'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

export const LOCALE_LABEL: Record<Locale, string> = {
    en: 'English',
    es: 'Español',
    pt: 'Português',
    id: 'Bahasa Indonesia',
};

/** Valor para <html lang> y hreflang. */
export const HTML_LANG: Record<Locale, string> = {
    en: 'en',
    es: 'es',
    pt: 'pt-BR',
    id: 'id',
};

export function isLocale(x: string | undefined): x is Locale {
    return !!x && (LOCALES as readonly string[]).includes(x);
}
