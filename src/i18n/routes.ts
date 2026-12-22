import type { ToolId } from '../core/types';
import { LOCALES, type Locale } from './locales';
import { LEGAL, type LegalKind } from './legal';
import { TOOL_TEXT } from './tools';

export const homePath = (l: Locale) => `/${l}/`;
export const toolPath = (l: Locale, id: ToolId) => `/${l}/${TOOL_TEXT[l][id].slug}/`;
export const legalPath = (l: Locale, kind: LegalKind) => `/${l}/${LEGAL[l][kind].slug}/`;

/** Versiones alternativas (hreflang) de una página, una por idioma. */
export const homeAlternates = () => LOCALES.map((l) => ({ locale: l, href: homePath(l) }));
export const toolAlternates = (id: ToolId) => LOCALES.map((l) => ({ locale: l, href: toolPath(l, id) }));
export const legalAlternates = (kind: LegalKind) => LOCALES.map((l) => ({ locale: l, href: legalPath(l, kind) }));
