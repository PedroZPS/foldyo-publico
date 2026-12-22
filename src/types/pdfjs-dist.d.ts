// pdf.js publica sus tipos en la entrada principal; aquí se importa el archivo directamente (build/pdf.mjs).
declare module 'pdfjs-dist/build/pdf.mjs' {
    export * from 'pdfjs-dist';
}
