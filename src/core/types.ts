// Contrato entre la UI, el worker y los motores (ver docs/ARCHITECTURE.md).

export type ToolId = 'merge' | 'compress' | 'pdf-to-word' | 'split' | 'rotate' | 'delete-pages' | 'images-to-pdf';
export type Category = 'organize' | 'convert' | 'optimize' | 'secure';

export interface InputFile {
    name: string;
    type: string;
    buffer: ArrayBuffer;
}

export interface OutputFile {
    name: string;
    type: string;
    buffer: ArrayBuffer;
    /** Aviso opcional que la interfaz traduce (p. ej. 'already-optimized', 'no-images'). */
    notice?: string;
}

export type ToolOptions = Record<string, string | number | boolean>;

export type ProgressFn = (fraction: number) => void;

/** Cada herramienta implementa esta función pura. El motor (js/wasm/server) es intercambiable. */
export type ToolRunner = (files: InputFile[], options: ToolOptions, onProgress: ProgressFn) => Promise<OutputFile[]>;

export interface ToolDefinition {
    id: ToolId;
    category: Category;
    accept: string; // atributo accept del input de archivos
    multiple: boolean;
    limits: { maxFileMB: number; maxTotalMB: number };
    /** Opciones configurables por el usuario antes de ejecutar. */
    options?: ToolOptionDef[];
    /** Mostrar "antes → después" (tamaño) en el resultado. */
    showSizeComparison?: boolean;
    /** En la cabecera de escritorio va dentro del desplegable «Más» en lugar de a la vista. */
    inMoreMenu?: boolean;
}

export interface ToolOptionDef {
    key: string;
    type: 'select' | 'text';
    default: string;
    choices?: string[]; // para 'select'
    /** Solo se muestra si otra opción tiene este valor. */
    showWhen?: { key: string; equals: string };
}

// Mensajes entre el hilo principal y el worker
export type WorkerRequest = {
    id: number;
    tool: ToolId;
    files: InputFile[];
    options: ToolOptions;
};

export type WorkerResponse =
    | { id: number; type: 'progress'; value: number }
    | { id: number; type: 'done'; files: OutputFile[] }
    | { id: number; type: 'error'; message: string };
