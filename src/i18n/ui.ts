import type { Locale } from './locales';

// NOTA: traducciones iniciales. Deben revisarse con hablantes nativos antes de lanzar.
export interface UiStrings {
    tagline: string;
    homeTitle: string;
    homeDescription: string;
    homeHeading: string;
    homeSub: string;
    privacyBadge: string;
    privacyLong: string;
    noSignup: string;
    howItWorks: string;
    otherTools: string;
    language: string;
    // runner
    dropTitle: string;
    dropTitleOne: string;
    optionsHint: string;
    dropOr: string;
    selectFiles: string;
    selectFile: string;
    addMore: string;
    remove: string;
    moveUp: string;
    moveDown: string;
    process: string;
    processing: string;
    done: string;
    download: string;
    downloadZip: string;
    startOver: string;
    filesSelected: string; // {n}
    // errors
    errTooBig: string; // {name} {mb}
    errTotalTooBig: string; // {mb}
    errWrongType: string; // {name}
    errInvalidRange: string;
    errNeedTwo: string;
    errEncrypted: string;
    errGeneric: string;
    // split options
    splitModeLabel: string;
    splitModeAll: string;
    splitModeRanges: string;
    splitRangesLabel: string;
    splitRangesHint: string;
    footer: string;
}

export const UI: Record<Locale, UiStrings> = {
    en: {
        tagline: 'Free PDF tools that never upload your files',
        homeTitle: 'Foldyo – Free PDF tools in your browser, no upload',
        homeDescription:
            'Merge, split, compress and convert PDFs for free, with no sign-up or watermarks. Everything runs in your browser: your files never leave your device.',
        homeHeading: 'Free, fast and private PDF tools',
        homeSub: 'Merge, split, compress and convert PDFs right in your browser. No sign-up and no waiting for uploads.',
        privacyBadge: 'Your files never leave your device',
        privacyLong:
            'Foldyo processes your files inside your browser. They are not uploaded to any server, so your documents stay private.',
        noSignup: 'Free · No sign-up · No watermark',
        howItWorks: 'How it works',
        otherTools: 'More tools',
        language: 'Language',
        dropTitle: 'Drop your files here',
        dropTitleOne: 'Drop your file here',
        optionsHint: 'You will be able to adjust the options after choosing your file.',
        dropOr: 'or',
        selectFiles: 'Select files',
        selectFile: 'Select file',
        addMore: 'Add more files',
        remove: 'Remove',
        moveUp: 'Move up',
        moveDown: 'Move down',
        process: 'Start',
        processing: 'Working…',
        done: 'Done! Your file is ready.',
        download: 'Download',
        downloadZip: 'Download all (ZIP)',
        startOver: 'Start over',
        filesSelected: '{n} file(s) selected',
        errTooBig: '"{name}" is too large (limit {mb} MB).',
        errTotalTooBig: 'The files together exceed {mb} MB.',
        errWrongType: '"{name}" is not a supported file type.',
        errInvalidRange: 'Invalid page range. Use a format like 1-3, 5, 8-10.',
        errNeedTwo: 'Add at least two PDF files to merge.',
        errEncrypted: 'This file is password-protected and cannot be processed.',
        errGeneric: 'Something went wrong while processing the file. Please try another file.',
        splitModeLabel: 'Split mode',
        splitModeAll: 'One file per page',
        splitModeRanges: 'Custom page ranges',
        splitRangesLabel: 'Pages',
        splitRangesHint: 'Example: 1-3, 5, 8-10 (each range becomes a separate file)',
        footer: 'Foldyo · Your files are processed in your browser',
    },
    es: {
        tagline: 'Herramientas PDF gratis que no suben tus archivos',
        homeTitle: 'Foldyo – Herramientas PDF gratis en tu navegador, sin subir archivos',
        homeDescription:
            'Une, divide, comprime y convierte PDF gratis, sin registro ni marcas de agua. Todo se procesa en tu navegador: tus archivos no salen de tu dispositivo.',
        homeHeading: 'Herramientas PDF gratis, rápidas y privadas',
        homeSub: 'Une, divide, comprime y convierte PDF directamente en tu navegador. Sin registro y sin esperar a que se suba nada.',
        privacyBadge: 'Tus archivos no salen de tu dispositivo',
        privacyLong:
            'Foldyo procesa tus archivos dentro de tu navegador. No se suben a ningún servidor, así que tus documentos siguen siendo privados.',
        noSignup: 'Gratis · Sin registro · Sin marca de agua',
        howItWorks: 'Cómo funciona',
        otherTools: 'Más herramientas',
        language: 'Idioma',
        dropTitle: 'Suelta tus archivos aquí',
        dropTitleOne: 'Suelta tu archivo aquí',
        optionsHint: 'Podrás ajustar las opciones después de elegir el archivo.',
        dropOr: 'o',
        selectFiles: 'Seleccionar archivos',
        selectFile: 'Seleccionar archivo',
        addMore: 'Añadir más archivos',
        remove: 'Quitar',
        moveUp: 'Subir',
        moveDown: 'Bajar',
        process: 'Empezar',
        processing: 'Procesando…',
        done: '¡Listo! Tu archivo está preparado.',
        download: 'Descargar',
        downloadZip: 'Descargar todo (ZIP)',
        startOver: 'Empezar de nuevo',
        filesSelected: '{n} archivo(s) seleccionado(s)',
        errTooBig: '"{name}" es demasiado grande (límite {mb} MB).',
        errTotalTooBig: 'Los archivos juntos superan {mb} MB.',
        errWrongType: '"{name}" no es un tipo de archivo compatible.',
        errInvalidRange: 'Rango de páginas no válido. Usa un formato como 1-3, 5, 8-10.',
        errNeedTwo: 'Añade al menos dos archivos PDF para unir.',
        errEncrypted: 'Este archivo tiene contraseña y no se puede procesar.',
        errGeneric: 'Algo salió mal al procesar el archivo. Prueba con otro archivo.',
        splitModeLabel: 'Modo de división',
        splitModeAll: 'Un archivo por página',
        splitModeRanges: 'Rangos de páginas personalizados',
        splitRangesLabel: 'Páginas',
        splitRangesHint: 'Ejemplo: 1-3, 5, 8-10 (cada rango será un archivo distinto)',
        footer: 'Foldyo · Tus archivos se procesan en tu navegador',
    },
    pt: {
        tagline: 'Ferramentas de PDF grátis que não enviam seus arquivos',
        homeTitle: 'Foldyo – Ferramentas de PDF grátis no navegador, sem enviar arquivos',
        homeDescription:
            'Junte, divida, comprima e converta PDFs de graça, sem cadastro nem marca d’água. Tudo é processado no navegador: seus arquivos não saem do seu dispositivo.',
        homeHeading: 'Ferramentas de PDF grátis, rápidas e privadas',
        homeSub: 'Junte, divida, comprima e converta PDFs direto no navegador. Sem cadastro e sem esperar o envio de nada.',
        privacyBadge: 'Seus arquivos não saem do seu dispositivo',
        privacyLong:
            'O Foldyo processa seus arquivos dentro do navegador. Eles não são enviados a nenhum servidor, então seus documentos continuam privados.',
        noSignup: 'Grátis · Sem cadastro · Sem marca d’água',
        howItWorks: 'Como funciona',
        otherTools: 'Mais ferramentas',
        language: 'Idioma',
        dropTitle: 'Solte seus arquivos aqui',
        dropTitleOne: 'Solte seu arquivo aqui',
        optionsHint: 'Você poderá ajustar as opções depois de escolher o arquivo.',
        dropOr: 'ou',
        selectFiles: 'Selecionar arquivos',
        selectFile: 'Selecionar arquivo',
        addMore: 'Adicionar mais arquivos',
        remove: 'Remover',
        moveUp: 'Subir',
        moveDown: 'Descer',
        process: 'Começar',
        processing: 'Processando…',
        done: 'Pronto! Seu arquivo está preparado.',
        download: 'Baixar',
        downloadZip: 'Baixar tudo (ZIP)',
        startOver: 'Recomeçar',
        filesSelected: '{n} arquivo(s) selecionado(s)',
        errTooBig: '"{name}" é grande demais (limite de {mb} MB).',
        errTotalTooBig: 'Os arquivos juntos passam de {mb} MB.',
        errWrongType: '"{name}" não é um tipo de arquivo compatível.',
        errInvalidRange: 'Intervalo de páginas inválido. Use um formato como 1-3, 5, 8-10.',
        errNeedTwo: 'Adicione pelo menos dois arquivos PDF para juntar.',
        errEncrypted: 'Este arquivo tem senha e não pode ser processado.',
        errGeneric: 'Algo deu errado ao processar o arquivo. Tente outro arquivo.',
        splitModeLabel: 'Modo de divisão',
        splitModeAll: 'Um arquivo por página',
        splitModeRanges: 'Intervalos de páginas personalizados',
        splitRangesLabel: 'Páginas',
        splitRangesHint: 'Exemplo: 1-3, 5, 8-10 (cada intervalo vira um arquivo separado)',
        footer: 'Foldyo · Seus arquivos são processados no seu navegador',
    },
    id: {
        tagline: 'Alat PDF gratis yang tidak mengunggah file Anda',
        homeTitle: 'Foldyo – Alat PDF gratis di browser, tanpa unggah file',
        homeDescription:
            'Gabung, pisahkan, kompres, dan ubah PDF gratis, tanpa daftar dan tanpa watermark. Semua diproses di browser: file tidak keluar dari perangkat.',
        homeHeading: 'Alat PDF gratis, cepat, dan privat',
        homeSub: 'Gabung, pisahkan, kompres, dan ubah PDF langsung di browser. Tanpa daftar dan tanpa menunggu unggahan.',
        privacyBadge: 'File Anda tidak keluar dari perangkat',
        privacyLong:
            'Foldyo memproses file di dalam browser Anda. File tidak diunggah ke server mana pun, sehingga dokumen Anda tetap privat.',
        noSignup: 'Gratis · Tanpa daftar · Tanpa watermark',
        howItWorks: 'Cara kerja',
        otherTools: 'Alat lainnya',
        language: 'Bahasa',
        dropTitle: 'Letakkan file Anda di sini',
        dropTitleOne: 'Letakkan file Anda di sini',
        optionsHint: 'Anda dapat mengatur opsi setelah memilih file.',
        dropOr: 'atau',
        selectFiles: 'Pilih file',
        selectFile: 'Pilih file',
        addMore: 'Tambah file lagi',
        remove: 'Hapus',
        moveUp: 'Naikkan',
        moveDown: 'Turunkan',
        process: 'Mulai',
        processing: 'Memproses…',
        done: 'Selesai! File Anda siap.',
        download: 'Unduh',
        downloadZip: 'Unduh semua (ZIP)',
        startOver: 'Mulai ulang',
        filesSelected: '{n} file dipilih',
        errTooBig: '"{name}" terlalu besar (batas {mb} MB).',
        errTotalTooBig: 'Total ukuran file melebihi {mb} MB.',
        errWrongType: '"{name}" bukan jenis file yang didukung.',
        errInvalidRange: 'Rentang halaman tidak valid. Gunakan format seperti 1-3, 5, 8-10.',
        errNeedTwo: 'Tambahkan minimal dua file PDF untuk digabung.',
        errEncrypted: 'File ini dilindungi kata sandi dan tidak dapat diproses.',
        errGeneric: 'Terjadi kesalahan saat memproses file. Coba file lain.',
        splitModeLabel: 'Mode pemisahan',
        splitModeAll: 'Satu file per halaman',
        splitModeRanges: 'Rentang halaman kustom',
        splitRangesLabel: 'Halaman',
        splitRangesHint: 'Contoh: 1-3, 5, 8-10 (setiap rentang menjadi file terpisah)',
        footer: 'Foldyo · File Anda diproses di browser Anda',
    },
};
