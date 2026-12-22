/** Operaciones sobre píxeles ya decodificados. */

/** Una imagen Flate se considera foto si, en una muestra, tiene muchos colores distintos (los dibujos y capturas tienen pocos). */
const PHOTO_MIN_COLORS = 1500;
const PHOTO_MIN_TONES = 40;

/** Deshace los predictores PNG (10-15). TIFF (2) y otros: null. */
export function unpredict(data: Uint8Array, predictor: number, width: number, height: number, ch: number): Uint8Array | null {
    if (predictor <= 1) return data.length === width * height * ch ? data : null;
    if (predictor < 10) return null;
    const row = width * ch;
    if (data.length !== (row + 1) * height) return null;
    const out = new Uint8Array(row * height);
    for (let y = 0; y < height; y++) {
        const type = data[y * (row + 1)];
        const src = y * (row + 1) + 1,
            dst = y * row,
            prev = dst - row;
        for (let x = 0; x < row; x++) {
            const a = x >= ch ? out[dst + x - ch] : 0;
            const b = y > 0 ? out[prev + x] : 0;
            const c = y > 0 && x >= ch ? out[prev + x - ch] : 0;
            let v = data[src + x];
            if (type === 1) v += a;
            else if (type === 2) v += b;
            else if (type === 3) v += (a + b) >> 1;
            else if (type === 4) {
                const p = a + b - c,
                    pa = Math.abs(p - a),
                    pb = Math.abs(p - b),
                    pc = Math.abs(p - c);
                v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
            } else if (type !== 0) return null;
            out[dst + x] = v & 255;
        }
    }
    return out;
}

/** ¿Parece una fotografía o un escaneo (muchos tonos, ninguno domina)? Muestrea hasta ~20 000 píxeles. Los dibujos y capturas (pocos colores) no. */
export function looksLikePhoto(px: Uint8Array, ch: number): boolean {
    const total = px.length / ch;
    const step = Math.max(1, Math.floor(total / 20000));
    const count = new Map<number, number>();
    let n = 0;
    for (let i = 0; i < total; i += step, n++) {
        const o = i * ch;
        // Se descartan los 2 bits bajos: el ruido de una foto no cuenta como colores nuevos.
        const key = ch === 3 ? ((px[o] >> 2) << 12) | ((px[o + 1] >> 2) << 6) | (px[o + 2] >> 2) : px[o] >> 2;
        count.set(key, (count.get(key) ?? 0) + 1);
    }
    const top4 = [...count.values()]
        .sort((a, b) => b - a)
        .slice(0, 4)
        .reduce((a, b) => a + b, 0);
    return count.size >= (ch === 3 ? PHOTO_MIN_COLORS : PHOTO_MIN_TONES) && top4 / n < 0.9;
}
