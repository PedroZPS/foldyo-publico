import type { InputFile, OutputFile, ToolId, ToolOptions, WorkerRequest, WorkerResponse } from './types';

let nextId = 1;

/**
 * Ejecuta una herramienta en un Web Worker (el hilo principal nunca se bloquea).
 * Hoy todas las herramientas usan el motor 'js'. Cuando exista un motor 'wasm' o 'server',
 * el router de motores se decide aquí (según tamaño de archivo y dispositivo) sin tocar la UI.
 */
export function runTool(
    tool: ToolId,
    files: InputFile[],
    options: ToolOptions,
    onProgress: (fraction: number) => void,
    signal?: AbortSignal,
): Promise<OutputFile[]> {
    return new Promise((resolve, reject) => {
        const worker = new Worker(new URL('../workers/pdf.worker.ts', import.meta.url), {
            type: 'module',
        });
        const id = nextId++;

        const cleanup = () => {
            worker.terminate();
            signal?.removeEventListener('abort', onAbort);
        };
        const onAbort = () => {
            cleanup();
            reject(new DOMException('Aborted', 'AbortError'));
        };
        signal?.addEventListener('abort', onAbort);

        worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
            const msg = e.data;
            if (msg.id !== id) return;
            if (msg.type === 'progress') onProgress(msg.value);
            else if (msg.type === 'done') {
                cleanup();
                resolve(msg.files);
            } else {
                cleanup();
                reject(new Error(msg.message));
            }
        };
        worker.onerror = (e) => {
            cleanup();
            reject(new Error(e.message || 'WORKER_ERROR'));
        };

        const req: WorkerRequest = { id, tool, files, options };
        worker.postMessage(
            req,
            files.map((f) => f.buffer),
        );
    });
}
