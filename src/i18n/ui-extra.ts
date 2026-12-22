import type { Locale } from './locales';

export interface UiExtra {
    faqTitle: string;
    useCasesTitle: string;
    whyTitle: string;
    why: { t: string; d: string }[];
    noscript: string;
    legalDraft: string;
    lastUpdated: string;
    footerTools: string;
    footerLegal: string;
    notFoundTitle: string;
    notFoundText: string;
    backHome: string;
    skipToContent: string;
    consentTitle: string;
    consentBody: string;
    consentAccept: string;
    consentReject: string;
    cookieSettings: string;
    levelLabel: string;
    levelLight: string;
    levelBalanced: string;
    levelStrong: string;
    noticeAlreadyOptimized: string;
    noticeNoImages: string;
    noticeTargetNotReached: string;
    targetLabel: string;
    targetNone: string;
    sizeBeforeAfter: string; // {before} {after} {pct}
    errNoText: string;
    ocrLangLabel: string;
    ocrLangHint: string;
    layoutLabel: string;
    layoutFlow: string;
    layoutExact: string;
    layoutHint: string;
    noticeOcrUsed: string;
    noticeImagesSkipped: string;
    noticeTextGarbled: string;
    errBrowserUnsupported: string;
    preview: string;
    previewUnavailable: string;
    close: string;
    prevPage: string;
    nextPage: string;
    pageOf: string; // {n} {total}
    pagesOne: string;
    pagesMany: string; // {n}
    zoomIn: string;
    zoomOut: string;
    moveBefore: string;
    moveAfter: string;
    reorderHint: string;
    changeFile: string;
    splitClickHint: string;
    pageN: string; // {n}
    splitFileN: string; // {n}
    splitWillCreate: string; // {n}
    splitWillCreateOne: string;
    splitNoneSelected: string;
    splitInvalid: string; // {total}
    mergeTotal: string; // {n}
    viewLabel: string;
    viewFiles: string;
    viewPages: string;
    addShort: string;
    filesCountOne: string;
    filesCountMany: string;
    rotateAllLeft: string;
    rotateAllRight: string;
    rotateLeft: string;
    rotateRight: string;
    resetChanges: string;
    removePage: string;
    restorePage: string;
    splitSegAll: string;
    splitSegPick: string;
    hintMerge: string;
    hintMergePages: string;
    hintImages: string;
    hintRotate: string;
    hintDelete: string;
    rotateSummary: string;
    rotateSummaryOne: string;
    rotateNone: string;
    deleteSummary: string;
    deleteNone: string;
    deleteAll: string;
    pagesViewUnavailable: string;
    errNoPages: string;
    hintMergePagesTouch: string;
    moreTools: string;
}

export const UI_EXTRA: Record<Locale, UiExtra> = {
    en: {
        faqTitle: 'Frequently asked questions',
        useCasesTitle: 'What you can use it for',
        whyTitle: 'Why Foldyo',
        why: [
            { t: 'Fast', d: 'No upload or download wait: results appear as soon as your device finishes.' },
            { t: 'No sign-up', d: 'No account, no email, no watermark, no limits on how often you use it.' },
            {
                t: 'Private by design',
                d: 'Files are processed in your browser and never uploaded. Ideal for contracts, client documents or personal data.',
            },
            { t: 'Works on any device', d: 'Use it on your phone, tablet or computer, in any modern browser.' },
        ],
        noscript: 'Foldyo needs JavaScript to process your files in your browser. Please enable it and reload the page.',
        legalDraft: 'DRAFT – this text has not been reviewed by a lawyer and the operator details are incomplete. Not for publication.',
        lastUpdated: 'Last updated',
        footerTools: 'Tools',
        footerLegal: 'Legal',
        notFoundTitle: 'Page not found',
        notFoundText: 'We could not find that page. Try one of our tools instead.',
        backHome: 'Go to the home page',
        skipToContent: 'Skip to content',
        consentTitle: 'Cookies and analytics',
        consentBody:
            'We would like to use Google Analytics (a third-party service provided by Google) to count visits and see how the tools are used, so we can improve them. This is optional: the tools work exactly the same if you decline, and your files are never uploaded. You can change your choice at any time with “Cookie settings” at the bottom of every page.',
        consentAccept: 'Accept analytics',
        consentReject: 'Decline',
        cookieSettings: 'Cookie settings',
        levelLabel: 'Compression level',
        levelLight: 'Light (best quality)',
        levelBalanced: 'Balanced',
        levelStrong: 'Strong (smallest file)',
        noticeAlreadyOptimized: 'This PDF is already optimized: we could not make it smaller, so here is the original, unchanged.',
        noticeNoImages:
            'This PDF has no images that can be compressed (text, vector drawings, black-and-white or indexed-color images are not changed), so here is the original, unchanged.',
        noticeTargetNotReached:
            'We could not reach the size you asked for without removing more detail than is reasonable: this is the smallest file we can make. Try a larger size or another file.',
        targetLabel: 'Target size',
        targetNone: 'No limit (use the level above)',
        sizeBeforeAfter: '{before} → {after} ({pct} smaller)',
        errNoText:
            'We found no text in this PDF, even after trying text recognition. The scan may be too blurry or low-resolution, or the selected language may not match the document.',
        ocrLangLabel: 'Document language',
        ocrLangHint:
            'Used to recognize text in scanned pages and in pages whose text cannot be read. Pages with normal selectable text do not need it.',
        layoutLabel: 'Layout',
        layoutFlow: 'Editable text (paragraphs flow)',
        layoutExact: 'Same lines as the original',
        layoutHint:
            'Same lines keeps each line break of the PDF, so it looks identical, but editing a paragraph will not reflow its lines.',
        noticeOcrUsed:
            'Some pages were scanned images or had unreadable text, so we used text recognition (OCR). Review the result carefully: recognition can make mistakes, especially with blurry scans or unusual fonts.',
        noticeImagesSkipped: 'Some images could not be included in the Word document.',
        noticeTextGarbled:
            'Some pages of this PDF have no readable text: their font does not say which letter each symbol is, so that text comes out as symbols (the same happens if you copy it from the PDF). Recovering it needs text recognition (OCR), which could not be run in this browser.',
        errBrowserUnsupported: 'Your browser cannot do this yet. Please try an up-to-date version of Chrome, Firefox, Edge or Safari.',
        preview: 'Preview',
        previewUnavailable: 'No preview',
        close: 'Close',
        prevPage: 'Previous page',
        nextPage: 'Next page',
        pageOf: 'Page {n} of {total}',
        pagesOne: '1 page',
        pagesMany: '{n} pages',
        zoomIn: 'Zoom in',
        zoomOut: 'Zoom out',
        moveBefore: 'Move left',
        moveAfter: 'Move right',
        reorderHint: 'Drag the files or use the arrows to change the order.',
        changeFile: 'Change file',
        splitClickHint: 'Click pages to choose which ones to extract. Each run of consecutive pages becomes one file.',
        pageN: 'Page {n}',
        splitFileN: 'File {n}',
        splitWillCreate: '{n} files will be created',
        splitWillCreateOne: '1 file will be created',
        splitNoneSelected: 'Choose at least one page',
        splitInvalid: 'Some ranges are not valid. This PDF has {total} pages.',
        mergeTotal: '{n} pages in total',
        viewLabel: 'View',
        viewFiles: 'Files',
        viewPages: 'Pages',
        addShort: 'Add',
        filesCountOne: '1 file',
        filesCountMany: '{n} files',
        rotateAllLeft: 'Rotate all left',
        rotateAllRight: 'Rotate all right',
        rotateLeft: 'Rotate left',
        rotateRight: 'Rotate right',
        resetChanges: 'Undo changes',
        removePage: 'Remove page',
        restorePage: 'Keep page',
        splitSegAll: 'All pages',
        splitSegPick: 'Pick pages',
        hintMerge: 'Drag the files or use the arrows to change the order. In “Pages” you can reorder, rotate or remove single pages.',
        hintMergePages: 'Drag the pages to reorder them, and use their buttons to rotate or remove them.',
        hintImages: 'Drag the images or use the arrows to change the order. Each image becomes one page.',
        hintRotate: 'Click a page to turn it 90° clockwise, or rotate all pages at once.',
        hintDelete: 'Click the pages you want to remove. Click again to keep them.',
        rotateSummary: '{n} pages rotated',
        rotateSummaryOne: '1 page rotated',
        rotateNone: 'You have not rotated any page yet',
        deleteSummary: '{n} of {total} pages will be removed',
        deleteNone: 'Choose the pages you want to remove',
        deleteAll: 'At least one page must remain',
        pagesViewUnavailable: 'The Pages view is not available because a file cannot be previewed.',
        errNoPages: 'No pages left to save.',
        hintMergePagesTouch: 'Tap a page to move, rotate or remove it.',
        moreTools: 'More',
    },
    es: {
        faqTitle: 'Preguntas frecuentes',
        useCasesTitle: 'Para qué puedes usarlo',
        whyTitle: 'Por qué Foldyo',
        why: [
            { t: 'Rápido', d: 'Sin esperas de subida ni de bajada: el resultado aparece en cuanto tu dispositivo termina.' },
            { t: 'Sin registro', d: 'Sin cuenta, sin correo, sin marca de agua y sin límite de usos.' },
            {
                t: 'Privado por diseño',
                d: 'Los archivos se procesan en tu navegador y nunca se suben. Ideal para contratos, documentos de clientes o datos personales.',
            },
            { t: 'Funciona en cualquier dispositivo', d: 'Úsalo en tu celular, tableta u ordenador, con cualquier navegador moderno.' },
        ],
        noscript: 'Foldyo necesita JavaScript para procesar tus archivos en tu navegador. Actívalo y recarga la página.',
        legalDraft: 'BORRADOR – este texto no ha sido revisado por un abogado y los datos del titular están incompletos. No publicar.',
        lastUpdated: 'Última actualización',
        footerTools: 'Herramientas',
        footerLegal: 'Legal',
        notFoundTitle: 'Página no encontrada',
        notFoundText: 'No encontramos esa página. Prueba con alguna de nuestras herramientas.',
        backHome: 'Ir al inicio',
        skipToContent: 'Saltar al contenido',
        consentTitle: 'Cookies y analítica',
        consentBody:
            'Nos gustaría usar Google Analytics (un servicio de terceros de Google) para contar visitas y ver cómo se usan las herramientas, y así mejorarlas. Es opcional: las herramientas funcionan exactamente igual si lo rechazas, y tus archivos nunca se suben. Puedes cambiar tu elección en cualquier momento con “Configuración de cookies”, al final de cada página.',
        consentAccept: 'Aceptar analítica',
        consentReject: 'Rechazar',
        cookieSettings: 'Configuración de cookies',
        levelLabel: 'Nivel de compresión',
        levelLight: 'Suave (mejor calidad)',
        levelBalanced: 'Equilibrado',
        levelStrong: 'Fuerte (archivo más pequeño)',
        noticeAlreadyOptimized:
            'Este PDF ya está optimizado: no pudimos hacerlo más pequeño, así que aquí tienes el original, sin cambios.',
        noticeNoImages:
            'Este PDF no tiene imágenes que se puedan comprimir (el texto, los dibujos vectoriales y las imágenes en blanco y negro o de color indexado no se modifican), así que aquí tienes el original, sin cambios.',
        noticeTargetNotReached:
            'No pudimos llegar al tamaño pedido sin quitar más detalle del razonable: este es el archivo más pequeño que podemos hacer. Prueba con un tamaño mayor u otro archivo.',
        targetLabel: 'Tamaño máximo',
        targetNone: 'Sin límite (usar el nivel de arriba)',
        sizeBeforeAfter: '{before} → {after} ({pct} menos)',
        errNoText:
            'No encontramos texto en este PDF, ni siquiera tras intentar el reconocimiento de texto. El escaneo puede estar borroso o tener poca resolución, o el idioma elegido puede no coincidir con el del documento.',
        ocrLangLabel: 'Idioma del documento',
        ocrLangHint:
            'Se usa para reconocer el texto de las páginas escaneadas y de las páginas cuyo texto no se puede leer. Las páginas con texto seleccionable normal no lo necesitan.',
        layoutLabel: 'Diseño',
        layoutFlow: 'Texto editable (los párrafos fluyen)',
        layoutExact: 'Mismas líneas que el original',
        layoutHint:
            'Con las mismas líneas se conserva cada salto de línea del PDF y se ve idéntico, pero al editar un párrafo sus líneas no se recolocan.',
        noticeOcrUsed:
            'Algunas páginas eran imágenes escaneadas o tenían texto ilegible, así que usamos el reconocimiento de texto (OCR). Revisa bien el resultado: el reconocimiento puede cometer errores, sobre todo con escaneos borrosos o tipografías poco comunes.',
        noticeImagesSkipped: 'Algunas imágenes no pudieron incluirse en el documento de Word.',
        noticeTextGarbled:
            'Algunas páginas de este PDF no tienen texto legible: su fuente no indica qué letra es cada símbolo, así que ese texto sale como símbolos (lo mismo pasa si lo copias desde el PDF). Recuperarlo requiere reconocimiento de texto (OCR), que no se pudo ejecutar en este navegador.',
        errBrowserUnsupported:
            'Tu navegador aún no puede hacer esto. Prueba con una versión actualizada de Chrome, Firefox, Edge o Safari.',
        preview: 'Vista previa',
        previewUnavailable: 'Sin vista previa',
        close: 'Cerrar',
        prevPage: 'Página anterior',
        nextPage: 'Página siguiente',
        pageOf: 'Página {n} de {total}',
        pagesOne: '1 página',
        pagesMany: '{n} páginas',
        zoomIn: 'Acercar',
        zoomOut: 'Alejar',
        moveBefore: 'Mover a la izquierda',
        moveAfter: 'Mover a la derecha',
        reorderHint: 'Arrastra los archivos o usa las flechas para cambiar el orden.',
        changeFile: 'Cambiar archivo',
        splitClickHint: 'Haz clic en las páginas para elegir cuáles extraer. Cada grupo de páginas seguidas será un archivo.',
        pageN: 'Página {n}',
        splitFileN: 'Archivo {n}',
        splitWillCreate: 'Se crearán {n} archivos',
        splitWillCreateOne: 'Se creará 1 archivo',
        splitNoneSelected: 'Elige al menos una página',
        splitInvalid: 'Hay rangos que no son válidos. Este PDF tiene {total} páginas.',
        mergeTotal: '{n} páginas en total',
        viewLabel: 'Vista',
        viewFiles: 'Archivos',
        viewPages: 'Páginas',
        addShort: 'Añadir',
        filesCountOne: '1 archivo',
        filesCountMany: '{n} archivos',
        rotateAllLeft: 'Girar todas a la izquierda',
        rotateAllRight: 'Girar todas a la derecha',
        rotateLeft: 'Girar a la izquierda',
        rotateRight: 'Girar a la derecha',
        resetChanges: 'Deshacer cambios',
        removePage: 'Quitar página',
        restorePage: 'Conservar página',
        splitSegAll: 'Todas las páginas',
        splitSegPick: 'Elegir páginas',
        hintMerge:
            'Arrastra los archivos o usa las flechas para cambiar el orden. En “Páginas” puedes ordenar, girar o quitar páginas sueltas.',
        hintMergePages: 'Arrastra las páginas para ordenarlas y usa sus botones para girarlas o quitarlas.',
        hintImages: 'Arrastra las imágenes o usa las flechas para cambiar el orden. Cada imagen será una página.',
        hintRotate: 'Haz clic en una página para girarla 90° a la derecha, o gira todas a la vez.',
        hintDelete: 'Haz clic en las páginas que quieres quitar. Vuelve a hacer clic para conservarlas.',
        rotateSummary: '{n} páginas giradas',
        rotateSummaryOne: '1 página girada',
        rotateNone: 'Aún no has girado ninguna página',
        deleteSummary: 'Se quitarán {n} de {total} páginas',
        deleteNone: 'Elige las páginas que quieres quitar',
        deleteAll: 'Debe quedar al menos una página',
        pagesViewUnavailable: 'La vista Páginas no está disponible porque algún archivo no se puede previsualizar.',
        errNoPages: 'No queda ninguna página que guardar.',
        hintMergePagesTouch: 'Toca una página para moverla, girarla o quitarla.',
        moreTools: 'Más',
    },
    pt: {
        faqTitle: 'Perguntas frequentes',
        useCasesTitle: 'Para que você pode usar',
        whyTitle: 'Por que o Foldyo',
        why: [
            { t: 'Rápido', d: 'Sem espera de envio nem de download: o resultado aparece assim que seu dispositivo termina.' },
            { t: 'Sem cadastro', d: 'Sem conta, sem e-mail, sem marca d’água e sem limite de usos.' },
            {
                t: 'Privado por design',
                d: 'Os arquivos são processados no navegador e nunca são enviados. Ideal para contratos, documentos de clientes ou dados pessoais.',
            },
            { t: 'Funciona em qualquer dispositivo', d: 'Use no celular, tablet ou computador, em qualquer navegador moderno.' },
        ],
        noscript: 'O Foldyo precisa de JavaScript para processar seus arquivos no navegador. Ative-o e recarregue a página.',
        legalDraft: 'RASCUNHO – este texto não foi revisado por um advogado e os dados do responsável estão incompletos. Não publicar.',
        lastUpdated: 'Última atualização',
        footerTools: 'Ferramentas',
        footerLegal: 'Legal',
        notFoundTitle: 'Página não encontrada',
        notFoundText: 'Não encontramos essa página. Experimente uma das nossas ferramentas.',
        backHome: 'Ir para a página inicial',
        skipToContent: 'Ir para o conteúdo',
        consentTitle: 'Cookies e análise',
        consentBody:
            'Gostaríamos de usar o Google Analytics (um serviço de terceiros do Google) para contar visitas e ver como as ferramentas são usadas, e assim melhorá-las. É opcional: as ferramentas funcionam exatamente igual se você recusar, e seus arquivos nunca são enviados. Você pode mudar sua escolha a qualquer momento em “Configurações de cookies”, no final de cada página.',
        consentAccept: 'Aceitar análise',
        consentReject: 'Recusar',
        cookieSettings: 'Configurações de cookies',
        levelLabel: 'Nível de compressão',
        levelLight: 'Suave (melhor qualidade)',
        levelBalanced: 'Equilibrado',
        levelStrong: 'Forte (menor arquivo)',
        noticeAlreadyOptimized: 'Este PDF já está otimizado: não conseguimos deixá-lo menor, então aqui está o original, sem alterações.',
        noticeNoImages:
            'Este PDF não tem imagens que possam ser comprimidas (texto, desenhos vetoriais e imagens em preto e branco ou de cores indexadas não são alterados), então aqui está o original, sem alterações.',
        noticeTargetNotReached:
            'Não conseguimos chegar ao tamanho pedido sem remover mais detalhe do que o razoável: este é o menor arquivo que podemos gerar. Tente um tamanho maior ou outro arquivo.',
        targetLabel: 'Tamanho máximo',
        targetNone: 'Sem limite (usar o nível acima)',
        sizeBeforeAfter: '{before} → {after} ({pct} menor)',
        errNoText:
            'Não encontramos texto neste PDF, nem mesmo após tentar o reconhecimento de texto. A digitalização pode estar borrada ou com baixa resolução, ou o idioma escolhido pode não corresponder ao do documento.',
        ocrLangLabel: 'Idioma do documento',
        ocrLangHint:
            'Usado para reconhecer o texto das páginas digitalizadas e das páginas cujo texto não pode ser lido. Páginas com texto selecionável normal não precisam dele.',
        layoutLabel: 'Layout',
        layoutFlow: 'Texto editável (os parágrafos fluem)',
        layoutExact: 'Mesmas linhas do original',
        layoutHint:
            'Com as mesmas linhas, cada quebra de linha do PDF é mantida e o resultado fica idêntico, mas ao editar um parágrafo as linhas não se reorganizam.',
        noticeOcrUsed:
            'Algumas páginas eram imagens digitalizadas ou tinham texto ilegível, então usamos o reconhecimento de texto (OCR). Revise bem o resultado: o reconhecimento pode cometer erros, principalmente com digitalizações borradas ou fontes incomuns.',
        noticeImagesSkipped: 'Algumas imagens não puderam ser incluídas no documento do Word.',
        noticeTextGarbled:
            'Algumas páginas deste PDF não têm texto legível: a fonte não indica qual letra é cada símbolo, então esse texto sai como símbolos (o mesmo acontece se você copiá-lo do PDF). Recuperá-lo exige reconhecimento de texto (OCR), que não pôde ser executado neste navegador.',
        errBrowserUnsupported:
            'Seu navegador ainda não consegue fazer isso. Tente uma versão atualizada do Chrome, Firefox, Edge ou Safari.',
        preview: 'Pré-visualização',
        previewUnavailable: 'Sem pré-visualização',
        close: 'Fechar',
        prevPage: 'Página anterior',
        nextPage: 'Próxima página',
        pageOf: 'Página {n} de {total}',
        pagesOne: '1 página',
        pagesMany: '{n} páginas',
        zoomIn: 'Aumentar zoom',
        zoomOut: 'Diminuir zoom',
        moveBefore: 'Mover para a esquerda',
        moveAfter: 'Mover para a direita',
        reorderHint: 'Arraste os arquivos ou use as setas para mudar a ordem.',
        changeFile: 'Trocar arquivo',
        splitClickHint: 'Clique nas páginas para escolher quais extrair. Cada grupo de páginas seguidas vira um arquivo.',
        pageN: 'Página {n}',
        splitFileN: 'Arquivo {n}',
        splitWillCreate: 'Serão criados {n} arquivos',
        splitWillCreateOne: 'Será criado 1 arquivo',
        splitNoneSelected: 'Escolha pelo menos uma página',
        splitInvalid: 'Há intervalos inválidos. Este PDF tem {total} páginas.',
        mergeTotal: '{n} páginas no total',
        viewLabel: 'Visualização',
        viewFiles: 'Arquivos',
        viewPages: 'Páginas',
        addShort: 'Adicionar',
        filesCountOne: '1 arquivo',
        filesCountMany: '{n} arquivos',
        rotateAllLeft: 'Girar todas para a esquerda',
        rotateAllRight: 'Girar todas para a direita',
        rotateLeft: 'Girar para a esquerda',
        rotateRight: 'Girar para a direita',
        resetChanges: 'Desfazer alterações',
        removePage: 'Remover página',
        restorePage: 'Manter página',
        splitSegAll: 'Todas as páginas',
        splitSegPick: 'Escolher páginas',
        hintMerge:
            'Arraste os arquivos ou use as setas para mudar a ordem. Em “Páginas” você pode ordenar, girar ou remover páginas soltas.',
        hintMergePages: 'Arraste as páginas para ordená-las e use os botões delas para girar ou remover.',
        hintImages: 'Arraste as imagens ou use as setas para mudar a ordem. Cada imagem vira uma página.',
        hintRotate: 'Clique numa página para girá-la 90° para a direita, ou gire todas de uma vez.',
        hintDelete: 'Clique nas páginas que quer remover. Clique de novo para mantê-las.',
        rotateSummary: '{n} páginas giradas',
        rotateSummaryOne: '1 página girada',
        rotateNone: 'Você ainda não girou nenhuma página',
        deleteSummary: 'Serão removidas {n} de {total} páginas',
        deleteNone: 'Escolha as páginas que quer remover',
        deleteAll: 'Pelo menos uma página deve ficar',
        pagesViewUnavailable: 'A visualização Páginas não está disponível porque algum arquivo não pode ser pré-visualizado.',
        errNoPages: 'Não sobrou nenhuma página para salvar.',
        hintMergePagesTouch: 'Toque numa página para movê-la, girá-la ou removê-la.',
        moreTools: 'Mais',
    },
    id: {
        faqTitle: 'Pertanyaan yang sering diajukan',
        useCasesTitle: 'Untuk apa digunakan',
        whyTitle: 'Mengapa Foldyo',
        why: [
            { t: 'Cepat', d: 'Tanpa menunggu unggah atau unduh: hasil muncul begitu perangkat Anda selesai.' },
            { t: 'Tanpa daftar', d: 'Tanpa akun, tanpa email, tanpa watermark, dan tanpa batas pemakaian.' },
            {
                t: 'Privat sejak awal',
                d: 'File diproses di browser dan tidak pernah diunggah. Cocok untuk kontrak, dokumen klien, atau data pribadi.',
            },
            { t: 'Bisa di perangkat apa pun', d: 'Gunakan di ponsel, tablet, atau komputer dengan browser modern apa pun.' },
        ],
        noscript: 'Foldyo memerlukan JavaScript untuk memproses file di browser Anda. Aktifkan lalu muat ulang halaman.',
        legalDraft: 'DRAF – teks ini belum ditinjau oleh pengacara dan data operator belum lengkap. Jangan dipublikasikan.',
        lastUpdated: 'Terakhir diperbarui',
        footerTools: 'Alat',
        footerLegal: 'Legal',
        notFoundTitle: 'Halaman tidak ditemukan',
        notFoundText: 'Kami tidak menemukan halaman itu. Coba salah satu alat kami.',
        backHome: 'Ke beranda',
        skipToContent: 'Langsung ke konten',
        consentTitle: 'Cookie dan analitik',
        consentBody:
            'Kami ingin menggunakan Google Analytics (layanan pihak ketiga dari Google) untuk menghitung kunjungan dan melihat cara alat digunakan, agar dapat kami tingkatkan. Ini opsional: alat-alatnya bekerja persis sama jika Anda menolak, dan file Anda tidak pernah diunggah. Anda dapat mengubah pilihan kapan saja melalui “Pengaturan cookie” di bagian bawah setiap halaman.',
        consentAccept: 'Terima analitik',
        consentReject: 'Tolak',
        cookieSettings: 'Pengaturan cookie',
        levelLabel: 'Tingkat kompresi',
        levelLight: 'Ringan (kualitas terbaik)',
        levelBalanced: 'Seimbang',
        levelStrong: 'Kuat (file terkecil)',
        noticeAlreadyOptimized: 'PDF ini sudah optimal: kami tidak bisa memperkecilnya, jadi ini file aslinya tanpa perubahan.',
        noticeNoImages:
            'PDF ini tidak memiliki gambar yang bisa dikompres (teks, gambar vektor, serta gambar hitam putih atau warna terindeks tidak diubah), jadi ini file aslinya tanpa perubahan.',
        noticeTargetNotReached:
            'Kami tidak bisa mencapai ukuran yang diminta tanpa membuang detail berlebihan: ini file terkecil yang bisa kami buat. Coba ukuran yang lebih besar atau file lain.',
        targetLabel: 'Ukuran maksimal',
        targetNone: 'Tanpa batas (pakai tingkat di atas)',
        sizeBeforeAfter: '{before} → {after} (lebih kecil {pct})',
        errNoText:
            'Kami tidak menemukan teks di PDF ini, bahkan setelah mencoba pengenalan teks. Hasil pindai mungkin buram atau beresolusi rendah, atau bahasa yang dipilih mungkin tidak sesuai dengan dokumen.',
        ocrLangLabel: 'Bahasa dokumen',
        ocrLangHint:
            'Digunakan untuk mengenali teks pada halaman hasil pindai dan halaman yang teksnya tidak terbaca. Halaman dengan teks normal yang bisa dipilih tidak memerlukannya.',
        layoutLabel: 'Tata letak',
        layoutFlow: 'Teks yang bisa diedit (paragraf mengalir)',
        layoutExact: 'Baris sama seperti aslinya',
        layoutHint:
            'Dengan baris yang sama, setiap pergantian baris PDF dipertahankan sehingga terlihat identik, tetapi saat paragraf diedit barisnya tidak menyesuaikan.',
        noticeOcrUsed:
            'Beberapa halaman berupa gambar hasil pindai atau teksnya tidak terbaca, jadi kami menggunakan pengenalan teks (OCR). Periksa hasilnya dengan teliti: pengenalan bisa salah, terutama pada hasil pindai buram atau huruf yang tidak umum.',
        noticeImagesSkipped: 'Beberapa gambar tidak dapat disertakan dalam dokumen Word.',
        noticeTextGarbled:
            'Beberapa halaman PDF ini tidak memiliki teks yang terbaca: fontnya tidak menunjukkan huruf apa setiap simbol, sehingga teks tersebut muncul sebagai simbol (hal yang sama terjadi jika Anda menyalinnya dari PDF). Untuk memulihkannya diperlukan pengenalan teks (OCR), yang tidak dapat dijalankan di browser ini.',
        errBrowserUnsupported: 'Browser Anda belum bisa melakukan ini. Coba versi terbaru Chrome, Firefox, Edge, atau Safari.',
        preview: 'Pratinjau',
        previewUnavailable: 'Pratinjau tidak tersedia',
        close: 'Tutup',
        prevPage: 'Halaman sebelumnya',
        nextPage: 'Halaman berikutnya',
        pageOf: 'Halaman {n} dari {total}',
        pagesOne: '1 halaman',
        pagesMany: '{n} halaman',
        zoomIn: 'Perbesar',
        zoomOut: 'Perkecil',
        moveBefore: 'Geser ke kiri',
        moveAfter: 'Geser ke kanan',
        reorderHint: 'Seret file atau gunakan tanda panah untuk mengubah urutan.',
        changeFile: 'Ganti file',
        splitClickHint: 'Klik halaman untuk memilih yang ingin diambil. Setiap kelompok halaman berurutan menjadi satu file.',
        pageN: 'Halaman {n}',
        splitFileN: 'File {n}',
        splitWillCreate: '{n} file akan dibuat',
        splitWillCreateOne: '1 file akan dibuat',
        splitNoneSelected: 'Pilih setidaknya satu halaman',
        splitInvalid: 'Ada rentang yang tidak valid. PDF ini memiliki {total} halaman.',
        mergeTotal: 'Total {n} halaman',
        viewLabel: 'Tampilan',
        viewFiles: 'File',
        viewPages: 'Halaman',
        addShort: 'Tambah',
        filesCountOne: '1 file',
        filesCountMany: '{n} file',
        rotateAllLeft: 'Putar semua ke kiri',
        rotateAllRight: 'Putar semua ke kanan',
        rotateLeft: 'Putar ke kiri',
        rotateRight: 'Putar ke kanan',
        resetChanges: 'Batalkan perubahan',
        removePage: 'Hapus halaman',
        restorePage: 'Pertahankan halaman',
        splitSegAll: 'Semua halaman',
        splitSegPick: 'Pilih halaman',
        hintMerge:
            'Seret file atau gunakan tanda panah untuk mengubah urutan. Di “Halaman” Anda bisa mengurutkan, memutar, atau menghapus halaman satu per satu.',
        hintMergePages: 'Seret halaman untuk mengurutkannya, dan gunakan tombolnya untuk memutar atau menghapus.',
        hintImages: 'Seret gambar atau gunakan tanda panah untuk mengubah urutan. Setiap gambar menjadi satu halaman.',
        hintRotate: 'Klik halaman untuk memutarnya 90° searah jarum jam, atau putar semua halaman sekaligus.',
        hintDelete: 'Klik halaman yang ingin dihapus. Klik lagi untuk mempertahankannya.',
        rotateSummary: '{n} halaman diputar',
        rotateSummaryOne: '1 halaman diputar',
        rotateNone: 'Belum ada halaman yang diputar',
        deleteSummary: '{n} dari {total} halaman akan dihapus',
        deleteNone: 'Pilih halaman yang ingin dihapus',
        deleteAll: 'Minimal satu halaman harus tersisa',
        pagesViewUnavailable: 'Tampilan Halaman tidak tersedia karena ada file yang tidak bisa dipratinjau.',
        errNoPages: 'Tidak ada halaman yang tersisa untuk disimpan.',
        hintMergePagesTouch: 'Ketuk halaman untuk memindahkan, memutar, atau menghapusnya.',
        moreTools: 'Lainnya',
    },
};
