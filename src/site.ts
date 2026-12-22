/**
 * Datos del sitio y del titular. Los valores PENDIENTE deben completarse antes de publicar.
 * Mientras `legalReviewed` sea false, las páginas legales se muestran con aviso de borrador y `noindex`.
 */
export const SITE = {
    name: 'Foldyo',
    url: 'https://foldyo.com',
    /** Nombre o razón social de quien opera el sitio (persona natural o empresa). */
    operator: 'Pedro Zenon Peña Segura',
    /** Domicilio postal del titular (exigido p. ej. por el art. 18 de la Ley 29733 de Perú y por la normativa de servicios de la sociedad de la información en la UE/UK). */
    address: 'Lima, Perú',
    /** Correo real de contacto (debe existir y ser leído): reenvío de Cloudflare Email Routing al buzón del titular, una vez comprado el dominio. */
    email: 'contacto@foldyo.com',
    /**
     * Ley aplicable y jurisdicción, en cada idioma (se inserta en "Estas condiciones se rigen por {jurisdiction}." y sus traducciones).
     * El titular opera desde Perú: ley peruana y tribunales de Lima, sin perjuicio de los derechos irrenunciables del consumidor (lo dice el texto).
     */
    jurisdiction: {
        es: 'las leyes de la República del Perú, y cualquier controversia se somete a los jueces y tribunales de Lima',
        en: 'the laws of the Republic of Peru, and any dispute is submitted to the courts of Lima',
        pt: 'as leis da República do Peru, e qualquer controvérsia é submetida aos juízes e tribunais de Lima',
        id: 'hukum Republik Peru, dan setiap sengketa diajukan ke pengadilan di Lima',
    } as Record<'es' | 'en' | 'pt' | 'id', string>,
    /** ID de medición de Google Analytics 4 (G-XXXXXXXXXX), desde la variable PUBLIC_GA_ID (ver .env.example). */
    gaId: ((import.meta as any).env?.PUBLIC_GA_ID ?? '').trim() as string,
    /** Fecha de la última revisión de los textos legales (ISO). */
    legalUpdated: '2026-10-11',
    /** true: el titular revisó los textos (2026-10-11; decidió no contratar abogado) y no quedan datos PENDIENTE. Al cambiar los textos, actualizar legalUpdated. */
    legalReviewed: true,
};

export const hasPlaceholders = () =>
    [SITE.operator, SITE.address, SITE.email, ...Object.values(SITE.jurisdiction)].some((v) => v.includes('PENDIENTE'));
