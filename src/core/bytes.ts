/** Copia exacta de un Uint8Array a un ArrayBuffer propio (apto para transferir al hilo principal). */
export function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}
