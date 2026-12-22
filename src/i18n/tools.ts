import type { ToolId } from '../core/types';
import type { Locale } from './locales';

export interface ToolText {
    slug: string; // segmento de URL traducido
    name: string; // nombre corto (tarjetas, menús)
    short: string; // descripción de tarjeta
    title: string; // <title> SEO
    description: string; // meta description
    h1: string;
    intro: string;
    cta: string; // texto del botón de ejecutar
    steps: [string, string, string];
}

// NOTA: textos iniciales; revisar con hablantes nativos y ampliar con contenido útil por herramienta (SEO/AdSense).
export const TOOL_TEXT: Record<Locale, Record<ToolId, ToolText>> = {
    en: {
        merge: {
            slug: 'merge-pdf',
            name: 'Merge PDF',
            short: 'Combine several PDFs into one, in the order you want.',
            title: 'Merge PDF online for free – no upload | Foldyo',
            description:
                'Combine PDF files into one document for free. Your files never leave your device: everything is processed in your browser. No sign-up, no watermark.',
            h1: 'Merge PDF files',
            intro: 'Combine several PDFs into a single document. Reorder the files and download the result.',
            cta: 'Merge PDFs',
            steps: ['Select or drop two or more PDF files.', 'Put them in the order you want.', 'Click Merge and download your PDF.'],
        },
        compress: {
            slug: 'compress-pdf',
            name: 'Compress PDF',
            short: 'Make PDFs with photos or scans smaller, right in your browser.',
            title: 'Compress PDF online for free – no upload | Foldyo',
            description:
                'Reduce PDF file size for free by recompressing its images. Your files never leave your device. No sign-up, no watermark.',
            h1: 'Compress a PDF file',
            intro: 'Make PDFs with photos or scans smaller so you can email them or upload them to a portal. Choose how strong the compression is.',
            cta: 'Compress PDF',
            steps: ['Select or drop your PDF.', 'Choose the compression level.', 'Click Compress PDF and download the smaller file.'],
        },
        'pdf-to-word': {
            slug: 'pdf-to-word',
            name: 'PDF to Word',
            short: 'Turn PDFs with text into an editable Word document (.docx).',
            title: 'PDF to Word online for free – no upload | Foldyo',
            description:
                'Convert a PDF to an editable Word (.docx) document for free. It runs in your browser and your file is never uploaded. Best with text documents.',
            h1: 'Convert PDF to Word',
            intro: 'Turn a PDF with selectable text into an editable Word document. It works best with documents made of text, headings, lists and simple tables.',
            cta: 'Convert to Word',
            steps: ['Select or drop your PDF.', 'Click Convert to Word.', 'Download the .docx file and open it in Word.'],
        },
        split: {
            slug: 'split-pdf',
            name: 'Split PDF',
            short: 'Split a PDF into single pages or custom page ranges.',
            title: 'Split PDF online for free – no upload | Foldyo',
            description:
                'Split a PDF into separate pages or page ranges for free. Files are processed in your browser and never uploaded. No sign-up, no watermark.',
            h1: 'Split a PDF file',
            intro: 'Turn one PDF into many: one file per page, or only the page ranges you choose.',
            cta: 'Split PDF',
            steps: ['Select or drop your PDF.', 'Choose one file per page or enter page ranges.', 'Click Split and download the files.'],
        },
        rotate: {
            slug: 'rotate-pdf',
            name: 'Rotate PDF',
            short: 'Turn sideways or upside-down pages the right way up.',
            title: 'Rotate PDF online for free – no upload | Foldyo',
            description:
                'Rotate all pages of a PDF or only the ones you choose, for free. Your file never leaves your device. No sign-up, no watermark.',
            h1: 'Rotate PDF pages',
            intro: 'Fix scanned pages that came out sideways or upside down. Rotate the whole document or only the pages you pick.',
            cta: 'Rotate PDF',
            steps: [
                'Select or drop your PDF.',
                'Click the pages you want to turn, or rotate them all.',
                'Click Rotate PDF and download the file.',
            ],
        },
        'delete-pages': {
            slug: 'delete-pdf-pages',
            name: 'Delete pages',
            short: 'Remove blank, duplicate or unwanted pages from a PDF.',
            title: 'Delete PDF pages online for free – no upload | Foldyo',
            description:
                'Remove pages from a PDF for free: click the ones you do not want and download the new file. Processed in your browser, never uploaded.',
            h1: 'Delete pages from a PDF',
            intro: 'Remove blank pages, duplicates or anything you do not want to send. You see every page before you delete it.',
            cta: 'Delete pages',
            steps: ['Select or drop your PDF.', 'Click the pages you want to remove.', 'Click Delete pages and download the new PDF.'],
        },
        'images-to-pdf': {
            slug: 'jpg-to-pdf',
            name: 'JPG to PDF',
            short: 'Turn JPG, PNG or WebP images into a single PDF.',
            title: 'JPG to PDF online for free – no upload | Foldyo',
            description:
                'Convert JPG, PNG and WebP images to PDF for free. Files stay on your device; nothing is uploaded. No sign-up, no watermark.',
            h1: 'Convert images to PDF',
            intro: 'Put your photos or scans into one PDF, one image per page. Works with JPG, PNG and WebP.',
            cta: 'Create PDF',
            steps: ['Select or drop your images.', 'Arrange them in the order you want.', 'Click Create PDF and download it.'],
        },
    },
    es: {
        merge: {
            slug: 'unir-pdf',
            name: 'Unir PDF',
            short: 'Combina varios PDF en uno, en el orden que quieras.',
            title: 'Unir PDF online gratis, sin subir archivos | Foldyo',
            description:
                'Une archivos PDF en un solo documento gratis. Tus archivos no salen de tu dispositivo: todo se procesa en tu navegador. Sin registro y sin marca de agua.',
            h1: 'Unir archivos PDF',
            intro: 'Combina varios PDF en un solo documento. Ordena los archivos y descarga el resultado.',
            cta: 'Unir PDF',
            steps: [
                'Selecciona o suelta dos o más archivos PDF.',
                'Ponlos en el orden que quieras.',
                'Pulsa Unir PDF y descarga tu documento.',
            ],
        },
        compress: {
            slug: 'comprimir-pdf',
            name: 'Comprimir PDF',
            short: 'Reduce el peso de PDF con fotos o escaneos, en tu navegador.',
            title: 'Comprimir PDF online gratis, sin subir archivos | Foldyo',
            description:
                'Reduce el tamaño de un PDF gratis recomprimiendo sus imágenes. Tus archivos no salen de tu dispositivo. Sin registro y sin marca de agua.',
            h1: 'Comprimir un archivo PDF',
            intro: 'Haz más pequeños los PDF con fotos o escaneos para enviarlos por correo o subirlos a un portal. Elige la intensidad de la compresión.',
            cta: 'Comprimir PDF',
            steps: [
                'Selecciona o suelta tu PDF.',
                'Elige el nivel de compresión.',
                'Pulsa Comprimir PDF y descarga el archivo más pequeño.',
            ],
        },
        'pdf-to-word': {
            slug: 'pdf-a-word',
            name: 'PDF a Word',
            short: 'Convierte PDF con texto en un documento de Word editable (.docx).',
            title: 'PDF a Word online gratis, sin subir archivos | Foldyo',
            description:
                'Convierte un PDF en un documento de Word (.docx) editable, gratis. Funciona en tu navegador y tu archivo no se sube. Mejor con documentos de texto.',
            h1: 'Convertir PDF a Word',
            intro: 'Convierte un PDF con texto seleccionable en un documento de Word editable. Funciona mejor con documentos de texto, títulos, listas y tablas sencillas.',
            cta: 'Convertir a Word',
            steps: ['Selecciona o suelta tu PDF.', 'Pulsa Convertir a Word.', 'Descarga el archivo .docx y ábrelo en Word.'],
        },
        split: {
            slug: 'dividir-pdf',
            name: 'Dividir PDF',
            short: 'Separa un PDF en páginas sueltas o en rangos de páginas.',
            title: 'Dividir PDF online gratis, sin subir archivos | Foldyo',
            description:
                'Divide un PDF en páginas o rangos de páginas gratis. Los archivos se procesan en tu navegador y no se suben. Sin registro y sin marca de agua.',
            h1: 'Dividir un archivo PDF',
            intro: 'Convierte un PDF en varios: un archivo por página o solo los rangos de páginas que elijas.',
            cta: 'Dividir PDF',
            steps: [
                'Selecciona o suelta tu PDF.',
                'Elige un archivo por página o escribe los rangos.',
                'Pulsa Dividir PDF y descarga los archivos.',
            ],
        },
        rotate: {
            slug: 'rotar-pdf',
            name: 'Rotar PDF',
            short: 'Endereza páginas que quedaron de lado o al revés.',
            title: 'Rotar PDF online gratis, sin subir archivos | Foldyo',
            description:
                'Gira todas las páginas de un PDF o solo las que elijas, gratis. Tu archivo no sale de tu dispositivo. Sin registro y sin marca de agua.',
            h1: 'Rotar páginas de un PDF',
            intro: 'Corrige páginas escaneadas que quedaron de lado o al revés. Gira el documento entero o solo las páginas que elijas.',
            cta: 'Rotar PDF',
            steps: [
                'Selecciona o suelta tu PDF.',
                'Haz clic en las páginas que quieres girar, o gíralas todas.',
                'Pulsa Rotar PDF y descarga el archivo.',
            ],
        },
        'delete-pages': {
            slug: 'eliminar-paginas-pdf',
            name: 'Eliminar páginas',
            short: 'Quita páginas en blanco, repetidas o que no quieres enviar.',
            title: 'Eliminar páginas de un PDF gratis, sin subir archivos | Foldyo',
            description:
                'Quita páginas de un PDF gratis: haz clic en las que sobran y descarga el archivo nuevo. Se procesa en tu navegador y no se sube.',
            h1: 'Eliminar páginas de un PDF',
            intro: 'Quita páginas en blanco, repetidas o que no quieres enviar. Ves cada página antes de eliminarla.',
            cta: 'Eliminar páginas',
            steps: [
                'Selecciona o suelta tu PDF.',
                'Haz clic en las páginas que quieres quitar.',
                'Pulsa Eliminar páginas y descarga el PDF nuevo.',
            ],
        },
        'images-to-pdf': {
            slug: 'jpg-a-pdf',
            name: 'JPG a PDF',
            short: 'Convierte imágenes JPG, PNG o WebP en un solo PDF.',
            title: 'JPG a PDF online gratis, sin subir archivos | Foldyo',
            description:
                'Convierte imágenes JPG, PNG y WebP a PDF gratis. Los archivos se quedan en tu dispositivo; no se sube nada. Sin registro y sin marca de agua.',
            h1: 'Convertir imágenes a PDF',
            intro: 'Reúne tus fotos o escaneos en un solo PDF, una imagen por página. Funciona con JPG, PNG y WebP.',
            cta: 'Crear PDF',
            steps: ['Selecciona o suelta tus imágenes.', 'Ordénalas como quieras.', 'Pulsa Crear PDF y descárgalo.'],
        },
    },
    pt: {
        merge: {
            slug: 'juntar-pdf',
            name: 'Juntar PDF',
            short: 'Combine vários PDFs em um só, na ordem que quiser.',
            title: 'Juntar PDF online grátis, sem enviar arquivos | Foldyo',
            description:
                'Junte arquivos PDF em um único documento de graça. Seus arquivos não saem do dispositivo: tudo roda no navegador. Sem cadastro e sem marca d’água.',
            h1: 'Juntar arquivos PDF',
            intro: 'Combine vários PDFs em um único documento. Reordene os arquivos e baixe o resultado.',
            cta: 'Juntar PDF',
            steps: [
                'Selecione ou solte dois ou mais arquivos PDF.',
                'Coloque-os na ordem que quiser.',
                'Clique em Juntar PDF e baixe o documento.',
            ],
        },
        compress: {
            slug: 'comprimir-pdf',
            name: 'Comprimir PDF',
            short: 'Reduza o tamanho de PDFs com fotos ou digitalizações, no navegador.',
            title: 'Comprimir PDF online grátis, sem enviar arquivos | Foldyo',
            description:
                'Reduza o tamanho de um PDF de graça recomprimindo as imagens. Seus arquivos não saem do dispositivo. Sem cadastro e sem marca d’água.',
            h1: 'Comprimir um arquivo PDF',
            intro: 'Deixe menores os PDFs com fotos ou digitalizações para enviá-los por e-mail ou subi-los em um portal. Escolha a intensidade da compressão.',
            cta: 'Comprimir PDF',
            steps: ['Selecione ou solte o seu PDF.', 'Escolha o nível de compressão.', 'Clique em Comprimir PDF e baixe o arquivo menor.'],
        },
        'pdf-to-word': {
            slug: 'pdf-para-word',
            name: 'PDF para Word',
            short: 'Transforme PDFs com texto em um documento do Word editável (.docx).',
            title: 'PDF para Word online grátis, sem enviar arquivos | Foldyo',
            description:
                'Converta um PDF em um documento do Word (.docx) editável, de graça. Funciona no navegador e seu arquivo não é enviado. Melhor com documentos de texto.',
            h1: 'Converter PDF para Word',
            intro: 'Transforme um PDF com texto selecionável em um documento do Word editável. Funciona melhor com documentos de texto, títulos, listas e tabelas simples.',
            cta: 'Converter para Word',
            steps: ['Selecione ou solte o seu PDF.', 'Clique em Converter para Word.', 'Baixe o arquivo .docx e abra no Word.'],
        },
        split: {
            slug: 'dividir-pdf',
            name: 'Dividir PDF',
            short: 'Separe um PDF em páginas avulsas ou em intervalos de páginas.',
            title: 'Dividir PDF online grátis, sem enviar arquivos | Foldyo',
            description:
                'Divida um PDF em páginas ou intervalos de páginas de graça. Os arquivos são processados no navegador e não são enviados. Sem cadastro e sem marca d’água.',
            h1: 'Dividir um arquivo PDF',
            intro: 'Transforme um PDF em vários: um arquivo por página ou apenas os intervalos que você escolher.',
            cta: 'Dividir PDF',
            steps: [
                'Selecione ou solte o seu PDF.',
                'Escolha um arquivo por página ou digite os intervalos.',
                'Clique em Dividir PDF e baixe os arquivos.',
            ],
        },
        rotate: {
            slug: 'girar-pdf',
            name: 'Girar PDF',
            short: 'Endireite páginas que ficaram de lado ou de cabeça para baixo.',
            title: 'Girar PDF online grátis, sem enviar arquivos | Foldyo',
            description:
                'Gire todas as páginas de um PDF ou só as que você escolher, de graça. Seu arquivo não sai do seu dispositivo. Sem cadastro e sem marca d’água.',
            h1: 'Girar páginas de um PDF',
            intro: 'Corrija páginas digitalizadas que ficaram de lado ou de cabeça para baixo. Gire o documento inteiro ou só as páginas que escolher.',
            cta: 'Girar PDF',
            steps: [
                'Selecione ou arraste seu PDF.',
                'Clique nas páginas que quer girar, ou gire todas.',
                'Clique em Girar PDF e baixe o arquivo.',
            ],
        },
        'delete-pages': {
            slug: 'excluir-paginas-pdf',
            name: 'Excluir páginas',
            short: 'Remova páginas em branco, repetidas ou que você não quer enviar.',
            title: 'Excluir páginas de PDF grátis, sem enviar arquivos | Foldyo',
            description:
                'Remova páginas de um PDF de graça: clique nas que sobram e baixe o novo arquivo. Processado no seu navegador, sem upload.',
            h1: 'Excluir páginas de um PDF',
            intro: 'Remova páginas em branco, repetidas ou que você não quer enviar. Você vê cada página antes de excluir.',
            cta: 'Excluir páginas',
            steps: [
                'Selecione ou arraste seu PDF.',
                'Clique nas páginas que quer remover.',
                'Clique em Excluir páginas e baixe o novo PDF.',
            ],
        },
        'images-to-pdf': {
            slug: 'jpg-para-pdf',
            name: 'JPG para PDF',
            short: 'Transforme imagens JPG, PNG ou WebP em um único PDF.',
            title: 'JPG para PDF online grátis, sem enviar arquivos | Foldyo',
            description:
                'Converta imagens JPG, PNG e WebP em PDF de graça. Os arquivos ficam no seu dispositivo; nada é enviado. Sem cadastro e sem marca d’água.',
            h1: 'Converter imagens em PDF',
            intro: 'Reúna suas fotos ou digitalizações em um só PDF, uma imagem por página. Funciona com JPG, PNG e WebP.',
            cta: 'Criar PDF',
            steps: ['Selecione ou solte suas imagens.', 'Organize na ordem que quiser.', 'Clique em Criar PDF e baixe o arquivo.'],
        },
    },
    id: {
        merge: {
            slug: 'gabung-pdf',
            name: 'Gabung PDF',
            short: 'Gabungkan beberapa PDF menjadi satu, sesuai urutan yang Anda mau.',
            title: 'Gabung PDF online gratis, tanpa unggah file | Foldyo',
            description:
                'Gabungkan file PDF menjadi satu dokumen secara gratis. File tidak keluar dari perangkat: semua diproses di browser. Tanpa daftar dan tanpa watermark.',
            h1: 'Gabung file PDF',
            intro: 'Gabungkan beberapa PDF menjadi satu dokumen. Atur urutan file lalu unduh hasilnya.',
            cta: 'Gabung PDF',
            steps: [
                'Pilih atau letakkan dua file PDF atau lebih.',
                'Atur urutannya sesuai keinginan.',
                'Klik Gabung PDF lalu unduh dokumennya.',
            ],
        },
        compress: {
            slug: 'kompres-pdf',
            name: 'Kompres PDF',
            short: 'Perkecil ukuran PDF berisi foto atau hasil pindai, langsung di browser.',
            title: 'Kompres PDF online gratis, tanpa unggah file | Foldyo',
            description:
                'Perkecil ukuran PDF secara gratis dengan mengompres ulang gambarnya. File tidak keluar dari perangkat Anda. Tanpa daftar dan tanpa watermark.',
            h1: 'Kompres file PDF',
            intro: 'Perkecil PDF berisi foto atau hasil pindai agar mudah dikirim lewat email atau diunggah ke portal. Pilih tingkat kompresinya.',
            cta: 'Kompres PDF',
            steps: ['Pilih atau letakkan PDF Anda.', 'Pilih tingkat kompresi.', 'Klik Kompres PDF lalu unduh file yang lebih kecil.'],
        },
        'pdf-to-word': {
            slug: 'pdf-ke-word',
            name: 'PDF ke Word',
            short: 'Ubah PDF berisi teks menjadi dokumen Word yang dapat diedit (.docx).',
            title: 'PDF ke Word online gratis, tanpa unggah file | Foldyo',
            description:
                'Ubah PDF menjadi dokumen Word (.docx) yang dapat diedit, gratis. Berjalan di browser dan file Anda tidak diunggah. Paling cocok untuk dokumen teks.',
            h1: 'Ubah PDF ke Word',
            intro: 'Ubah PDF yang teksnya dapat dipilih menjadi dokumen Word yang dapat diedit. Paling cocok untuk dokumen berisi teks, judul, daftar, dan tabel sederhana.',
            cta: 'Ubah ke Word',
            steps: ['Pilih atau letakkan PDF Anda.', 'Klik Ubah ke Word.', 'Unduh file .docx lalu buka di Word.'],
        },
        split: {
            slug: 'pisahkan-pdf',
            name: 'Pisahkan PDF',
            short: 'Pisahkan PDF menjadi halaman tunggal atau rentang halaman.',
            title: 'Pisahkan PDF online gratis, tanpa unggah file | Foldyo',
            description:
                'Pisahkan PDF menjadi halaman atau rentang halaman secara gratis. File diproses di browser dan tidak diunggah. Tanpa daftar dan tanpa watermark.',
            h1: 'Pisahkan file PDF',
            intro: 'Ubah satu PDF menjadi beberapa: satu file per halaman, atau hanya rentang halaman yang Anda pilih.',
            cta: 'Pisahkan PDF',
            steps: [
                'Pilih atau letakkan PDF Anda.',
                'Pilih satu file per halaman atau isi rentang halaman.',
                'Klik Pisahkan PDF lalu unduh file-nya.',
            ],
        },
        rotate: {
            slug: 'putar-pdf',
            name: 'Putar PDF',
            short: 'Luruskan halaman yang miring atau terbalik.',
            title: 'Putar PDF online gratis, tanpa unggah | Foldyo',
            description:
                'Putar semua halaman PDF atau hanya yang Anda pilih, gratis. File Anda tidak keluar dari perangkat. Tanpa daftar, tanpa watermark.',
            h1: 'Putar halaman PDF',
            intro: 'Perbaiki halaman hasil pindai yang miring atau terbalik. Putar seluruh dokumen atau hanya halaman yang Anda pilih.',
            cta: 'Putar PDF',
            steps: [
                'Pilih atau tarik PDF Anda.',
                'Klik halaman yang ingin diputar, atau putar semuanya.',
                'Klik Putar PDF dan unduh filenya.',
            ],
        },
        'delete-pages': {
            slug: 'hapus-halaman-pdf',
            name: 'Hapus halaman',
            short: 'Buang halaman kosong, ganda, atau yang tidak ingin dikirim.',
            title: 'Hapus halaman PDF gratis, tanpa unggah | Foldyo',
            description:
                'Hapus halaman dari PDF secara gratis: klik halaman yang tidak perlu dan unduh file barunya. Diproses di browser, tidak diunggah.',
            h1: 'Hapus halaman dari PDF',
            intro: 'Buang halaman kosong, ganda, atau yang tidak ingin Anda kirim. Anda melihat setiap halaman sebelum menghapusnya.',
            cta: 'Hapus halaman',
            steps: ['Pilih atau tarik PDF Anda.', 'Klik halaman yang ingin dihapus.', 'Klik Hapus halaman dan unduh PDF barunya.'],
        },
        'images-to-pdf': {
            slug: 'jpg-ke-pdf',
            name: 'JPG ke PDF',
            short: 'Ubah gambar JPG, PNG, atau WebP menjadi satu PDF.',
            title: 'JPG ke PDF online gratis, tanpa unggah file | Foldyo',
            description:
                'Ubah gambar JPG, PNG, dan WebP menjadi PDF secara gratis. File tetap di perangkat Anda; tidak ada yang diunggah. Tanpa daftar dan tanpa watermark.',
            h1: 'Ubah gambar ke PDF',
            intro: 'Satukan foto atau hasil pindai Anda dalam satu PDF, satu gambar per halaman. Mendukung JPG, PNG, dan WebP.',
            cta: 'Buat PDF',
            steps: ['Pilih atau letakkan gambar Anda.', 'Atur urutannya sesuai keinginan.', 'Klik Buat PDF lalu unduh filenya.'],
        },
    },
};
