/** Recodifica un JPEG: reduce lado máximo y calidad. En el navegador usa OffscreenCanvas; en pruebas, sharp. */
export interface CodecResult {
    bytes: Uint8Array;
    width: number;
    height: number;
    /** Canales del JPEG resultante (por defecto 3: el codificador del navegador siempre devuelve color). */
    channels?: 1 | 3;
}

/** Imagen sin comprimir (8 bits por canal) que se codifica como JPEG. */
export interface RawImage {
    pixels: Uint8Array;
    width: number;
    height: number;
    channels: 1 | 3;
}

export interface EncodeOptions {
    quality: number;
    maxSide: number;
}

export type ImageCodec = (jpeg: Uint8Array, opts: EncodeOptions) => Promise<CodecResult>;
export type RawCodec = (img: RawImage, opts: EncodeOptions) => Promise<CodecResult>;
/** Recodifica un flujo JPEG2000 (decodificado con pdf.js en el navegador). */
export type JpxCodec = (jpx: Uint8Array, info: { width: number; height: number }, opts: EncodeOptions) => Promise<CodecResult>;

/** Codificadores disponibles; el de JPEG es obligatorio, los demás dependen de la plataforma. */
export interface Codecs {
    jpeg: ImageCodec;
    raw?: RawCodec;
    jpx?: JpxCodec;
}
