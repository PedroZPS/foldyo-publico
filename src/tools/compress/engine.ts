import type { InputFile, OutputFile, ToolOptions, ToolRunner } from '../../core/types';
import { toArrayBuffer } from '../../core/bytes.ts';
import { LEVELS, MIN_FILE_GAIN, levelOf, targetOf } from './levels.ts';
import { runPass } from './pass.ts';
import { searchTarget } from './target-size.ts';
import type { Codecs, ImageCodec, JpxCodec, RawCodec } from './types.ts';

// API pública del motor: lo demás (tests, bench, worker) importa desde aquí.
export { LEVELS } from './levels.ts';
export type { Level } from './levels.ts';
export { looksLikePhoto, unpredict } from './pixels.ts';
export type { CodecResult, ImageCodec, JpxCodec, RawCodec, RawImage } from './types.ts';

export function createCompressRunner(jpeg: ImageCodec, raw?: RawCodec, jpx?: JpxCodec): ToolRunner {
    const codecs: Codecs = { jpeg, raw, jpx };

    return async (files: InputFile[], options: ToolOptions, onProgress): Promise<OutputFile[]> => {
        const file = files[0];
        const size = file.buffer.byteLength;
        const base = file.name.replace(/\.pdf$/i, '');
        const original = (notice: string): OutputFile => ({ name: `${base}.pdf`, type: 'application/pdf', buffer: file.buffer, notice });
        const compressed = (saved: Uint8Array, notice?: string): OutputFile => ({
            name: `${base}-compressed.pdf`,
            type: 'application/pdf',
            buffer: toArrayBuffer(saved),
            ...(notice ? { notice } : {}),
        });

        const targetBytes = targetOf(options);
        if (targetBytes === null) {
            const level = levelOf(options);
            const r = await runPass(file.buffer, codecs, LEVELS[level], onProgress);
            if (!r.found) return [original('no-images')];
            if (!r.saved || r.saved.length >= size * MIN_FILE_GAIN) return [original('already-optimized')];
            return [compressed(r.saved)];
        }

        if (size <= targetBytes) return [original('already-optimized')];
        const r = await searchTarget(size, targetBytes, (params) => runPass(file.buffer, codecs, params, () => {}), onProgress);
        if (r.kind !== 'ok') return [original(r.kind)];
        return [compressed(r.saved, r.reached ? undefined : 'target-not-reached')];
    };
}
