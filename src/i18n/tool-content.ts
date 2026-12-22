import type { ToolId } from '../core/types';
import type { Locale } from './locales';

export interface QA {
    q: string;
    a: string;
}
export interface ToolContent {
    useCases: string[];
    faq: QA[];
}

/**
 * Contenido de apoyo por herramienta (SEO y utilidad real). Cada afirmación debe coincidir con el comportamiento
 * del código: límites de tamaño (tools/registry.ts), PDF con contraseña no soportados, WebP → PNG, etc.
 * Revisar con hablantes nativos antes de lanzar.
 */
export const TOOL_CONTENT: Record<Locale, Record<ToolId, ToolContent>> = {
    en: {
        merge: {
            useCases: [
                'Combine several documents into one file for a job application, a tax filing or a government procedure.',
                'Join scanned pages, chapters or invoices into a single PDF.',
                'Prepare one attachment for an email or an online portal that accepts only one file.',
            ],
            faq: [
                {
                    q: 'Is it safe to merge confidential documents here?',
                    a: 'Yes. Foldyo merges your PDFs inside your browser. The files are not uploaded to any server, so nobody else receives them. You can confirm it in the Network tab of your browser’s developer tools.',
                },
                {
                    q: 'Is there a watermark, a sign-up or a file limit?',
                    a: 'There is no watermark and no account. To keep your browser responsive, each file can be up to 200 MB and the total up to 400 MB. Very large files can be slow or fail on devices with little memory.',
                },
                {
                    q: 'Can I change the order of the files?',
                    a: 'Yes. Drag the files, or use the arrows on each one. Switch to the Pages view to reorder single pages, rotate them or leave some out.',
                },
                {
                    q: 'Can I merge password-protected PDFs?',
                    a: 'Not at the moment. Remove the password first using the app that protected the file, then try again.',
                },
                {
                    q: 'Will bookmarks and form fields be kept?',
                    a: 'The pages and their content are kept. Some interactive features, such as bookmarks or form fields, may not be preserved in the merged file, so check the result.',
                },
            ],
        },
        compress: {
            useCases: [
                'Send by email a PDF that is too heavy.',
                'Upload documents to a portal that limits file size (try a stronger level if the first result is still too big).',
                'Free up space by shrinking scanned documents and photo-heavy PDFs.',
            ],
            faq: [
                {
                    q: 'How much smaller will my PDF get?',
                    a: 'It depends on what the PDF contains. PDFs with photos or scans can shrink a lot; PDFs that are mostly text barely change. The result shows the size before and after.',
                },
                {
                    q: 'What exactly does Foldyo compress?',
                    a: 'The images inside the PDF (photos, scans and screenshots): it lowers their resolution to what is needed for the size they are shown at, and their quality. Text and vector drawings are left untouched, as are black-and-white scans and indexed-color or CMYK images, so a PDF made only of text will barely shrink. Screenshots and drawings are only converted when that saves a good part of their weight.',
                },
                {
                    q: 'Which level should I choose?',
                    a: 'Light keeps the most detail, Balanced is a good start for email, and Strong gives the smallest file but images look softer. You can try again with another level.',
                },
                {
                    q: 'Will the text stay selectable?',
                    a: 'Yes. Only images are recompressed; text stays as text.',
                },
                {
                    q: 'What if my PDF cannot be made smaller?',
                    a: 'Foldyo tells you that the file is already optimized (or has no images it can compress) and gives you the original back without changes.',
                },
                {
                    q: 'Does it keep digital signatures? Is my file uploaded?',
                    a: 'No signature survives: compressing changes the file, so any digital signature in it stops being valid. Your file is not uploaded; the limit is 100 MB and password-protected PDFs are not supported.',
                },
            ],
        },
        'pdf-to-word': {
            useCases: [
                'Edit a contract, letter or report that you only have as a PDF.',
                'Bring the text and structure of a document into Word without retyping it.',
                'Reuse content from a PDF in a new document.',
            ],
            faq: [
                {
                    q: 'How good is the result?',
                    a: 'Good for letters, reports, contracts, invoices and notes: it keeps the text with its font, size and color, headings, bold and italic, lists, simple tables, two-column pages, headers and footers, and the page size. For forms, slides or any PDF you want to look exactly the same, choose the "Same lines as the original" layout. Drawings and charts made of lines and curves are not reproduced yet, so always review the result.',
                },
                {
                    q: 'Does it work with scanned PDFs?',
                    a: 'Yes. When a page is a scanned image, or its text cannot be read (some PDFs show text that cannot even be copied), Foldyo reads it with text recognition (OCR) inside your browser; nothing is uploaded. Choose the document language first. It is slower than a normal PDF and can make mistakes with blurry scans, so review the result.',
                },
                {
                    q: 'Are the images kept?',
                    a: 'Yes. Images are placed where they are on the page; when there is text beside them, the text wraps around them. In scans that already carry text, seals, signatures and logos are kept as images. Very large or unusual images may be left out, and Foldyo tells you.',
                },
                {
                    q: 'Are headers, footers, page numbers and colors kept?',
                    a: 'Yes. Text repeated at the top or bottom of most pages goes into the real header and footer of the Word document, and the page number becomes a field that updates by itself. Text colors and rectangular backgrounds (such as shaded table cells) are kept; gradients, drawings and background images are not.',
                },
                {
                    q: 'Which programs open the file?',
                    a: 'The result is a standard .docx file, the format used by Microsoft Word and supported by other editors such as LibreOffice and Google Docs.',
                },
                {
                    q: 'Is my PDF uploaded?',
                    a: 'No. The conversion runs in your browser. The limit is 50 MB and password-protected PDFs are not supported.',
                },
            ],
        },
        split: {
            useCases: [
                'Send only the pages the other person needs.',
                'Separate a scanned document into individual pages.',
                'Extract one chapter, contract or invoice from a long PDF.',
            ],
            faq: [
                {
                    q: 'How do I extract only some pages?',
                    a: 'Choose “Custom page ranges” and type the pages, for example 1-3, 5, 8-10. Each range becomes its own PDF file.',
                },
                {
                    q: 'What does “One file per page” do?',
                    a: 'It creates one PDF per page. When there is more than one file, you can download them all together as a ZIP.',
                },
                {
                    q: 'Does splitting reduce the quality?',
                    a: 'No. Pages are copied as they are, without recompressing the images or the text.',
                },
                {
                    q: 'Is my PDF uploaded anywhere?',
                    a: 'No. The PDF is split in your browser and never leaves your device.',
                },
                {
                    q: 'Can I split a password-protected PDF or a very large one?',
                    a: 'Password-protected PDFs are not supported yet. The limit is 200 MB per file; very large files can be slow on devices with little memory.',
                },
            ],
        },
        rotate: {
            useCases: [
                'Fix scanned pages that came out sideways.',
                'Turn a landscape table or plan so it reads the right way.',
                'Correct a document photographed upside down before sending it.',
            ],
            faq: [
                {
                    q: 'Can I rotate only some pages?',
                    a: 'Yes. Click a page to turn it 90° clockwise; each click turns it again. Use the buttons on the side to rotate every page at once.',
                },
                {
                    q: 'Is the rotation permanent?',
                    a: 'Yes. The new PDF opens with the pages turned in any viewer. Your original file is not changed.',
                },
                {
                    q: 'Does rotating reduce the quality?',
                    a: 'No. Only the page orientation changes; images and text are not recompressed.',
                },
                {
                    q: 'Is my PDF uploaded anywhere?',
                    a: 'No. The PDF is rotated in your browser and never leaves your device.',
                },
                {
                    q: 'Can I rotate a password-protected PDF?',
                    a: 'Not yet. The limit is 200 MB per file.',
                },
            ],
        },
        'delete-pages': {
            useCases: [
                'Remove blank pages left by a scanner.',
                'Take out pages with information the other person should not see.',
                'Drop duplicate or extra pages before sending a document.',
            ],
            faq: [
                {
                    q: 'How do I choose the pages to delete?',
                    a: 'Click each page you want to remove. It is marked in red; click again to keep it. You can preview any page at full size first.',
                },
                {
                    q: 'Can I delete several pages at once?',
                    a: 'Yes. Mark as many as you need; the new PDF keeps the rest in the same order. At least one page must remain.',
                },
                {
                    q: 'Are bookmarks and links kept?',
                    a: 'Yes. The document is edited in place, so bookmarks, metadata and links to the remaining pages are preserved.',
                },
                {
                    q: 'Is my PDF uploaded anywhere?',
                    a: 'No. Pages are removed in your browser and your file never leaves your device.',
                },
                {
                    q: 'Can I edit a password-protected PDF?',
                    a: 'Not yet. The limit is 200 MB per file.',
                },
            ],
        },
        'images-to-pdf': {
            useCases: [
                'Turn photos from your phone or scans into one PDF you can send.',
                'Create a PDF from receipts, signatures or screenshots.',
                'Prepare documents for portals that only accept PDF files.',
            ],
            faq: [
                {
                    q: 'Which image formats can I use?',
                    a: 'JPG, PNG and WebP. HEIC photos are not supported yet; convert them to JPG first.',
                },
                {
                    q: 'Can I choose the order of the pages?',
                    a: 'Yes. Drag the images, or use the arrows on each one, before creating the PDF.',
                },
                {
                    q: 'Will the images lose quality?',
                    a: 'JPG and PNG images are embedded without recompressing them. WebP images are converted to PNG first, so the resulting file can be larger.',
                },
                {
                    q: 'What size will the pages be?',
                    a: 'Each page has the size of its image; very large images get a smaller page so they are easier to view, without losing resolution. Paper-size options such as A4 are not available yet.',
                },
                {
                    q: 'Are my images uploaded?',
                    a: 'No. Everything happens in your browser. The limit is 50 MB per image and 300 MB in total.',
                },
            ],
        },
    },

    es: {
        merge: {
            useCases: [
                'Combinar varios documentos en un solo archivo para una postulación, una declaración de impuestos o un trámite.',
                'Unir páginas escaneadas, capítulos o facturas en un único PDF.',
                'Preparar un solo adjunto para un correo o un portal en línea que acepta un único archivo.',
            ],
            faq: [
                {
                    q: '¿Es seguro unir documentos confidenciales aquí?',
                    a: 'Sí. Foldyo une tus PDF dentro de tu navegador. Los archivos no se suben a ningún servidor, así que nadie más los recibe. Puedes comprobarlo en la pestaña Red de las herramientas de desarrollo de tu navegador.',
                },
                {
                    q: '¿Hay marca de agua, registro o límite de archivos?',
                    a: 'No hay marca de agua ni cuenta. Para que tu navegador siga respondiendo, cada archivo puede pesar hasta 200 MB y el total hasta 400 MB. Los archivos muy grandes pueden ir lentos o fallar en dispositivos con poca memoria.',
                },
                {
                    q: '¿Puedo cambiar el orden de los archivos?',
                    a: 'Sí. Arrastra los archivos o usa las flechas de cada uno. En la vista Páginas también puedes ordenar páginas sueltas, girarlas o dejar fuera las que no quieras.',
                },
                {
                    q: '¿Puedo unir PDF protegidos con contraseña?',
                    a: 'Por ahora no. Quita primero la contraseña con la aplicación que protegió el archivo y vuelve a intentarlo.',
                },
                {
                    q: '¿Se conservan los marcadores y los campos de formulario?',
                    a: 'Se conservan las páginas y su contenido. Algunas funciones interactivas, como los marcadores o los campos de formulario, pueden no conservarse en el archivo unido; revisa el resultado.',
                },
            ],
        },
        compress: {
            useCases: [
                'Enviar por correo un PDF que pesa demasiado.',
                'Subir documentos a un portal que limita el tamaño de los archivos (prueba un nivel más fuerte si el primer resultado sigue siendo grande).',
                'Liberar espacio reduciendo documentos escaneados y PDF con muchas fotos.',
            ],
            faq: [
                {
                    q: '¿Cuánto va a reducirse mi PDF?',
                    a: 'Depende de lo que contenga. Los PDF con fotos o escaneos pueden reducirse mucho; los que son casi todo texto apenas cambian. El resultado muestra el tamaño antes y después.',
                },
                {
                    q: '¿Qué comprime exactamente Foldyo?',
                    a: 'Las imágenes dentro del PDF (fotos, escaneos y capturas de pantalla): baja su resolución a la que hace falta para el tamaño con que se ven y reduce su calidad. El texto y los dibujos vectoriales no se tocan, ni tampoco los escaneos en blanco y negro ni las imágenes de color indexado o CMYK, así que un PDF hecho solo de texto casi no se reducirá. Las capturas y los dibujos solo se convierten cuando eso ahorra buena parte de su peso.',
                },
                {
                    q: '¿Qué nivel debo elegir?',
                    a: 'Suave conserva más detalle, Equilibrado es un buen punto de partida para el correo y Fuerte da el archivo más pequeño, pero las imágenes se ven más suaves. Puedes volver a probar con otro nivel.',
                },
                {
                    q: '¿El texto seguirá siendo seleccionable?',
                    a: 'Sí. Solo se recomprimen las imágenes; el texto sigue siendo texto.',
                },
                {
                    q: '¿Y si mi PDF no se puede reducir?',
                    a: 'Foldyo te avisa de que el archivo ya está optimizado (o de que no tiene imágenes que pueda comprimir) y te devuelve el original sin cambios.',
                },
                {
                    q: '¿Conserva las firmas digitales? ¿Se sube mi archivo?',
                    a: 'Ninguna firma sobrevive: comprimir modifica el archivo, así que cualquier firma digital deja de ser válida. Tu archivo no se sube; el límite es de 100 MB y los PDF con contraseña no son compatibles.',
                },
            ],
        },
        'pdf-to-word': {
            useCases: [
                'Editar un contrato, una carta o un informe que solo tienes en PDF.',
                'Llevar a Word el texto y la estructura de un documento sin volver a escribirlo.',
                'Reutilizar contenido de un PDF en un documento nuevo.',
            ],
            faq: [
                {
                    q: '¿Qué tan bueno es el resultado?',
                    a: 'Bueno para cartas, informes, contratos, facturas y apuntes: conserva el texto con su fuente, tamaño y color, los títulos, la negrita y la cursiva, las listas, las tablas sencillas, las páginas a dos columnas, los encabezados y pies, y el tamaño de página. Para formularios, presentaciones o cualquier PDF que quieras ver exactamente igual, elige el diseño «Mismas líneas que el original». Los dibujos y gráficos hechos con líneas y curvas todavía no se reproducen, así que revisa siempre el resultado.',
                },
                {
                    q: '¿Funciona con PDF escaneados?',
                    a: 'Sí. Cuando una página es una imagen escaneada, o su texto no se puede leer (algunos PDF muestran un texto que ni siquiera se puede copiar), Foldyo la lee con reconocimiento de texto (OCR) dentro de tu navegador; no se sube nada. Elige antes el idioma del documento. Es más lento que con un PDF normal y puede equivocarse con escaneos borrosos, así que revisa el resultado.',
                },
                {
                    q: '¿Se conservan las imágenes?',
                    a: 'Sí. Las imágenes se colocan en su sitio dentro de la página; si tienen texto al lado, el texto las rodea. En los escaneos que ya traen texto se conservan como imágenes los sellos, las firmas y los logos. Las imágenes muy grandes o poco comunes pueden omitirse y Foldyo te lo avisa.',
                },
                {
                    q: '¿Se conservan los encabezados, pies, números de página y colores?',
                    a: 'Sí. El texto que se repite arriba o abajo en la mayoría de las páginas pasa al encabezado y al pie reales del documento de Word, y el número de página se convierte en un campo que se actualiza solo. Se conservan los colores del texto y los fondos rectangulares (como las celdas sombreadas de una tabla); no los degradados, los dibujos ni las imágenes de fondo.',
                },
                {
                    q: '¿Con qué programas se abre el archivo?',
                    a: 'El resultado es un archivo .docx estándar, el formato que usa Microsoft Word y que admiten otros editores como LibreOffice y Google Docs.',
                },
                {
                    q: '¿Se sube mi PDF?',
                    a: 'No. La conversión se hace en tu navegador. El límite es de 50 MB y los PDF con contraseña no son compatibles.',
                },
            ],
        },
        split: {
            useCases: [
                'Enviar solo las páginas que la otra persona necesita.',
                'Separar un documento escaneado en páginas individuales.',
                'Extraer un capítulo, un contrato o una factura de un PDF largo.',
            ],
            faq: [
                {
                    q: '¿Cómo extraigo solo algunas páginas?',
                    a: 'Elige “Rangos de páginas personalizados” y escribe las páginas, por ejemplo 1-3, 5, 8-10. Cada rango se convierte en su propio archivo PDF.',
                },
                {
                    q: '¿Qué hace “Un archivo por página”?',
                    a: 'Crea un PDF por cada página. Cuando hay más de un archivo, puedes descargarlos todos juntos en un ZIP.',
                },
                {
                    q: '¿Dividir reduce la calidad?',
                    a: 'No. Las páginas se copian tal cual, sin recomprimir las imágenes ni el texto.',
                },
                {
                    q: '¿Mi PDF se sube a algún sitio?',
                    a: 'No. El PDF se divide en tu navegador y no sale de tu dispositivo.',
                },
                {
                    q: '¿Puedo dividir un PDF con contraseña o muy grande?',
                    a: 'Los PDF con contraseña aún no son compatibles. El límite es de 200 MB por archivo; los archivos muy grandes pueden ir lentos en dispositivos con poca memoria.',
                },
            ],
        },
        rotate: {
            useCases: [
                'Enderezar páginas escaneadas que quedaron de lado.',
                'Girar una tabla o un plano horizontal para leerlo bien.',
                'Corregir un documento fotografiado al revés antes de enviarlo.',
            ],
            faq: [
                {
                    q: '¿Puedo girar solo algunas páginas?',
                    a: 'Sí. Haz clic en una página para girarla 90° a la derecha; cada clic la gira otra vez. Con los botones del lateral giras todas a la vez.',
                },
                {
                    q: '¿El giro es permanente?',
                    a: 'Sí. El PDF nuevo se abre con las páginas giradas en cualquier visor. Tu archivo original no cambia.',
                },
                {
                    q: '¿Girar reduce la calidad?',
                    a: 'No. Solo cambia la orientación de la página; las imágenes y el texto no se recomprimen.',
                },
                {
                    q: '¿Mi PDF se sube a algún sitio?',
                    a: 'No. El PDF se gira en tu navegador y no sale de tu dispositivo.',
                },
                {
                    q: '¿Puedo girar un PDF con contraseña?',
                    a: 'Todavía no. El límite es de 200 MB por archivo.',
                },
            ],
        },
        'delete-pages': {
            useCases: [
                'Quitar las páginas en blanco que deja el escáner.',
                'Sacar páginas con datos que la otra persona no debe ver.',
                'Eliminar páginas repetidas o de más antes de enviar un documento.',
            ],
            faq: [
                {
                    q: '¿Cómo elijo las páginas que quiero quitar?',
                    a: 'Haz clic en cada página que quieras eliminar. Queda marcada en rojo; vuelve a hacer clic para conservarla. Antes puedes ver cualquier página en grande.',
                },
                {
                    q: '¿Puedo eliminar varias páginas a la vez?',
                    a: 'Sí. Marca todas las que necesites; el PDF nuevo conserva el resto en el mismo orden. Debe quedar al menos una página.',
                },
                {
                    q: '¿Se conservan los marcadores y enlaces?',
                    a: 'Sí. El documento se edita en su sitio, así que se mantienen los marcadores, los metadatos y los enlaces a las páginas que quedan.',
                },
                {
                    q: '¿Mi PDF se sube a algún sitio?',
                    a: 'No. Las páginas se quitan en tu navegador y tu archivo no sale de tu dispositivo.',
                },
                {
                    q: '¿Puedo editar un PDF con contraseña?',
                    a: 'Todavía no. El límite es de 200 MB por archivo.',
                },
            ],
        },
        'images-to-pdf': {
            useCases: [
                'Convertir fotos del celular o escaneos en un único PDF listo para enviar.',
                'Crear un PDF con recibos, firmas o capturas de pantalla.',
                'Preparar documentos para portales que solo aceptan archivos PDF.',
            ],
            faq: [
                {
                    q: '¿Qué formatos de imagen puedo usar?',
                    a: 'JPG, PNG y WebP. Las fotos HEIC aún no son compatibles; conviértelas antes a JPG.',
                },
                {
                    q: '¿Puedo elegir el orden de las páginas?',
                    a: 'Sí. Arrastra las imágenes o usa las flechas de cada una antes de crear el PDF.',
                },
                {
                    q: '¿Las imágenes pierden calidad?',
                    a: 'Las imágenes JPG y PNG se incorporan sin recomprimirlas. Las WebP se convierten antes a PNG, por lo que el archivo resultante puede pesar más.',
                },
                {
                    q: '¿Qué tamaño tendrán las páginas?',
                    a: 'Cada página tiene el tamaño de su imagen; las imágenes muy grandes reciben una página más pequeña para verse mejor, sin perder resolución. Las opciones de tamaño de papel, como A4, aún no están disponibles.',
                },
                {
                    q: '¿Se suben mis imágenes?',
                    a: 'No. Todo ocurre en tu navegador. El límite es de 50 MB por imagen y 300 MB en total.',
                },
            ],
        },
    },

    pt: {
        merge: {
            useCases: [
                'Combinar vários documentos em um só arquivo para uma candidatura, declaração de impostos ou processo burocrático.',
                'Juntar páginas digitalizadas, capítulos ou notas fiscais em um único PDF.',
                'Preparar um único anexo para um e-mail ou portal online que aceita apenas um arquivo.',
            ],
            faq: [
                {
                    q: 'É seguro juntar documentos confidenciais aqui?',
                    a: 'Sim. O Foldyo junta seus PDFs dentro do navegador. Os arquivos não são enviados a nenhum servidor, então ninguém mais os recebe. Você pode conferir na aba Rede das ferramentas de desenvolvedor do navegador.',
                },
                {
                    q: 'Tem marca d’água, cadastro ou limite de arquivos?',
                    a: 'Não há marca d’água nem conta. Para o navegador continuar respondendo, cada arquivo pode ter até 200 MB e o total até 400 MB. Arquivos muito grandes podem ficar lentos ou falhar em dispositivos com pouca memória.',
                },
                {
                    q: 'Posso mudar a ordem dos arquivos?',
                    a: 'Sim. Arraste os arquivos ou use as setas de cada um. Na visualização Páginas você também pode ordenar páginas soltas, girá-las ou deixar de fora as que não quiser.',
                },
                {
                    q: 'Posso juntar PDFs protegidos por senha?',
                    a: 'Por enquanto não. Remova antes a senha no aplicativo que protegeu o arquivo e tente de novo.',
                },
                {
                    q: 'Marcadores e campos de formulário são mantidos?',
                    a: 'As páginas e o conteúdo são mantidos. Alguns recursos interativos, como marcadores ou campos de formulário, podem não ser preservados no arquivo final; confira o resultado.',
                },
            ],
        },
        compress: {
            useCases: [
                'Enviar por e-mail um PDF que está pesado demais.',
                'Subir documentos em um portal que limita o tamanho dos arquivos (tente um nível mais forte se o primeiro resultado ainda for grande).',
                'Liberar espaço reduzindo documentos digitalizados e PDFs com muitas fotos.',
            ],
            faq: [
                {
                    q: 'Quanto meu PDF vai diminuir?',
                    a: 'Depende do que ele contém. PDFs com fotos ou digitalizações podem diminuir bastante; os que são quase só texto mudam pouco. O resultado mostra o tamanho antes e depois.',
                },
                {
                    q: 'O que exatamente o Foldyo comprime?',
                    a: 'As imagens dentro do PDF (fotos, digitalizações e capturas de tela): reduz a resolução ao necessário para o tamanho em que aparecem e diminui a qualidade. Texto e desenhos vetoriais não são alterados, nem digitalizações em preto e branco nem imagens de cores indexadas ou CMYK, então um PDF feito só de texto quase não diminui. Capturas e desenhos só são convertidos quando isso economiza boa parte do peso.',
                },
                {
                    q: 'Qual nível devo escolher?',
                    a: 'Suave mantém mais detalhes, Equilibrado é um bom começo para e-mail e Forte gera o menor arquivo, mas as imagens ficam mais suaves. Você pode tentar de novo com outro nível.',
                },
                {
                    q: 'O texto continua selecionável?',
                    a: 'Sim. Apenas as imagens são recomprimidas; o texto continua sendo texto.',
                },
                {
                    q: 'E se meu PDF não puder ficar menor?',
                    a: 'O Foldyo avisa que o arquivo já está otimizado (ou que não tem imagens que ele possa comprimir) e devolve o original sem alterações.',
                },
                {
                    q: 'Mantém assinaturas digitais? Meu arquivo é enviado?',
                    a: 'Nenhuma assinatura sobrevive: comprimir altera o arquivo, então qualquer assinatura digital deixa de ser válida. Seu arquivo não é enviado; o limite é de 100 MB e PDFs com senha não são compatíveis.',
                },
            ],
        },
        'pdf-to-word': {
            useCases: [
                'Editar um contrato, uma carta ou um relatório que você só tem em PDF.',
                'Levar para o Word o texto e a estrutura de um documento sem digitar tudo de novo.',
                'Reaproveitar conteúdo de um PDF em um documento novo.',
            ],
            faq: [
                {
                    q: 'Qual a qualidade do resultado?',
                    a: 'Boa para cartas, relatórios, contratos, notas fiscais e anotações: mantém o texto com sua fonte, tamanho e cor, os títulos, o negrito e o itálico, as listas, as tabelas simples, as páginas em duas colunas, os cabeçalhos e rodapés, e o tamanho da página. Para formulários, apresentações ou qualquer PDF que você queira ver exatamente igual, escolha o layout «Mesmas linhas do original». Desenhos e gráficos feitos de linhas e curvas ainda não são reproduzidos, então sempre revise o resultado.',
                },
                {
                    q: 'Funciona com PDFs digitalizados?',
                    a: 'Sim. Quando uma página é uma imagem digitalizada, ou o texto dela não pode ser lido (alguns PDFs mostram um texto que nem pode ser copiado), o Foldyo a lê com reconhecimento de texto (OCR) dentro do seu navegador; nada é enviado. Escolha antes o idioma do documento. É mais lento que com um PDF normal e pode errar em digitalizações borradas, então revise o resultado.',
                },
                {
                    q: 'As imagens são mantidas?',
                    a: 'Sim. As imagens são colocadas no lugar em que estão na página; se houver texto ao lado, o texto as contorna. Em digitalizações que já trazem texto, carimbos, assinaturas e logotipos são mantidos como imagens. Imagens muito grandes ou incomuns podem ser omitidas e o Foldyo avisa.',
                },
                {
                    q: 'Cabeçalhos, rodapés, números de página e cores são mantidos?',
                    a: 'Sim. O texto que se repete no topo ou no rodapé da maioria das páginas vai para o cabeçalho e o rodapé reais do documento do Word, e o número da página vira um campo que se atualiza sozinho. As cores do texto e os fundos retangulares (como células sombreadas de uma tabela) são mantidos; degradês, desenhos e imagens de fundo não.',
                },
                {
                    q: 'Com quais programas o arquivo abre?',
                    a: 'O resultado é um arquivo .docx padrão, o formato usado pelo Microsoft Word e aceito por outros editores, como LibreOffice e Google Docs.',
                },
                {
                    q: 'Meu PDF é enviado?',
                    a: 'Não. A conversão acontece no seu navegador. O limite é de 50 MB e PDFs com senha não são compatíveis.',
                },
            ],
        },
        split: {
            useCases: [
                'Enviar só as páginas de que a outra pessoa precisa.',
                'Separar um documento digitalizado em páginas individuais.',
                'Extrair um capítulo, contrato ou nota de um PDF longo.',
            ],
            faq: [
                {
                    q: 'Como extraio só algumas páginas?',
                    a: 'Escolha “Intervalos de páginas personalizados” e digite as páginas, por exemplo 1-3, 5, 8-10. Cada intervalo vira um arquivo PDF separado.',
                },
                {
                    q: 'O que faz “Um arquivo por página”?',
                    a: 'Cria um PDF para cada página. Quando há mais de um arquivo, você pode baixar todos juntos em um ZIP.',
                },
                {
                    q: 'Dividir reduz a qualidade?',
                    a: 'Não. As páginas são copiadas como estão, sem recomprimir imagens nem texto.',
                },
                {
                    q: 'Meu PDF é enviado para algum lugar?',
                    a: 'Não. O PDF é dividido no seu navegador e não sai do seu dispositivo.',
                },
                {
                    q: 'Posso dividir um PDF com senha ou muito grande?',
                    a: 'PDFs com senha ainda não são suportados. O limite é de 200 MB por arquivo; arquivos muito grandes podem ficar lentos em dispositivos com pouca memória.',
                },
            ],
        },
        rotate: {
            useCases: [
                'Endireitar páginas digitalizadas que ficaram de lado.',
                'Girar uma tabela ou planta na horizontal para ler direito.',
                'Corrigir um documento fotografado de cabeça para baixo antes de enviar.',
            ],
            faq: [
                {
                    q: 'Posso girar só algumas páginas?',
                    a: 'Sim. Clique numa página para girá-la 90° para a direita; cada clique gira de novo. Com os botões laterais você gira todas de uma vez.',
                },
                {
                    q: 'O giro é permanente?',
                    a: 'Sim. O novo PDF abre com as páginas giradas em qualquer leitor. Seu arquivo original não muda.',
                },
                {
                    q: 'Girar reduz a qualidade?',
                    a: 'Não. Só muda a orientação da página; imagens e texto não são recomprimidos.',
                },
                {
                    q: 'Meu PDF é enviado para algum lugar?',
                    a: 'Não. O PDF é girado no seu navegador e não sai do seu dispositivo.',
                },
                {
                    q: 'Posso girar um PDF com senha?',
                    a: 'Ainda não. O limite é de 200 MB por arquivo.',
                },
            ],
        },
        'delete-pages': {
            useCases: [
                'Remover páginas em branco deixadas pelo scanner.',
                'Tirar páginas com dados que a outra pessoa não deve ver.',
                'Excluir páginas repetidas ou a mais antes de enviar um documento.',
            ],
            faq: [
                {
                    q: 'Como escolho as páginas para excluir?',
                    a: 'Clique em cada página que quer remover. Ela fica marcada em vermelho; clique de novo para mantê-la. Antes, você pode ver qualquer página em tamanho grande.',
                },
                {
                    q: 'Posso excluir várias páginas de uma vez?',
                    a: 'Sim. Marque quantas precisar; o novo PDF mantém o resto na mesma ordem. Pelo menos uma página deve ficar.',
                },
                {
                    q: 'Os marcadores e links são mantidos?',
                    a: 'Sim. O documento é editado no lugar, então marcadores, metadados e links para as páginas restantes são preservados.',
                },
                {
                    q: 'Meu PDF é enviado para algum lugar?',
                    a: 'Não. As páginas são removidas no seu navegador e seu arquivo não sai do seu dispositivo.',
                },
                {
                    q: 'Posso editar um PDF com senha?',
                    a: 'Ainda não. O limite é de 200 MB por arquivo.',
                },
            ],
        },
        'images-to-pdf': {
            useCases: [
                'Transformar fotos do celular ou digitalizações em um único PDF pronto para enviar.',
                'Criar um PDF com comprovantes, assinaturas ou capturas de tela.',
                'Preparar documentos para portais que só aceitam arquivos PDF.',
            ],
            faq: [
                {
                    q: 'Quais formatos de imagem posso usar?',
                    a: 'JPG, PNG e WebP. Fotos HEIC ainda não são suportadas; converta-as antes para JPG.',
                },
                {
                    q: 'Posso escolher a ordem das páginas?',
                    a: 'Sim. Arraste as imagens ou use as setas de cada uma antes de criar o PDF.',
                },
                {
                    q: 'As imagens perdem qualidade?',
                    a: 'Imagens JPG e PNG são incorporadas sem recompressão. As WebP são convertidas antes para PNG, então o arquivo final pode ficar maior.',
                },
                {
                    q: 'Qual será o tamanho das páginas?',
                    a: 'Cada página tem o tamanho da sua imagem; imagens muito grandes recebem uma página menor para facilitar a visualização, sem perder resolução. Opções de tamanho de papel, como A4, ainda não estão disponíveis.',
                },
                {
                    q: 'Minhas imagens são enviadas?',
                    a: 'Não. Tudo acontece no seu navegador. O limite é de 50 MB por imagem e 300 MB no total.',
                },
            ],
        },
    },

    id: {
        merge: {
            useCases: [
                'Menggabungkan beberapa dokumen menjadi satu file untuk lamaran kerja, pelaporan pajak, atau pengurusan administrasi.',
                'Menyatukan halaman hasil pindai, bab, atau faktur dalam satu PDF.',
                'Menyiapkan satu lampiran untuk email atau portal online yang hanya menerima satu file.',
            ],
            faq: [
                {
                    q: 'Apakah aman menggabungkan dokumen rahasia di sini?',
                    a: 'Ya. Foldyo menggabungkan PDF Anda di dalam browser. File tidak diunggah ke server mana pun, sehingga tidak ada pihak lain yang menerimanya. Anda dapat memeriksanya di tab Network pada alat pengembang browser.',
                },
                {
                    q: 'Apakah ada watermark, pendaftaran, atau batas file?',
                    a: 'Tidak ada watermark dan tidak perlu akun. Agar browser tetap responsif, setiap file dapat berukuran hingga 200 MB dan totalnya hingga 400 MB. File yang sangat besar bisa lambat atau gagal pada perangkat dengan memori kecil.',
                },
                {
                    q: 'Bisakah saya mengubah urutan file?',
                    a: 'Bisa. Seret file atau gunakan tanda panah pada setiap file. Di tampilan Halaman Anda juga bisa mengurutkan halaman satu per satu, memutarnya, atau tidak menyertakan yang tidak diperlukan.',
                },
                {
                    q: 'Bisakah menggabungkan PDF yang dilindungi kata sandi?',
                    a: 'Untuk saat ini belum bisa. Hapus dulu kata sandinya dengan aplikasi yang melindungi file tersebut, lalu coba lagi.',
                },
                {
                    q: 'Apakah bookmark dan kolom formulir tetap ada?',
                    a: 'Halaman dan isinya tetap ada. Beberapa fitur interaktif, seperti bookmark atau kolom formulir, mungkin tidak dipertahankan di file hasil gabungan, jadi periksa hasilnya.',
                },
            ],
        },
        compress: {
            useCases: [
                'Mengirim lewat email PDF yang terlalu besar.',
                'Mengunggah dokumen ke portal yang membatasi ukuran file (coba tingkat yang lebih kuat jika hasil pertama masih terlalu besar).',
                'Menghemat ruang dengan memperkecil dokumen hasil pindai dan PDF yang banyak fotonya.',
            ],
            faq: [
                {
                    q: 'Seberapa kecil PDF saya akan menjadi?',
                    a: 'Tergantung isinya. PDF berisi foto atau hasil pindai bisa mengecil banyak; PDF yang hampir seluruhnya teks nyaris tidak berubah. Hasilnya menampilkan ukuran sebelum dan sesudah.',
                },
                {
                    q: 'Apa tepatnya yang dikompres Foldyo?',
                    a: 'Gambar di dalam PDF (foto, hasil pindai, dan tangkapan layar): resolusinya diturunkan sesuai ukuran saat ditampilkan, dan kualitasnya dikurangi. Teks dan gambar vektor tidak diubah, begitu juga hasil pindai hitam putih serta gambar warna terindeks atau CMYK, sehingga PDF yang hanya berisi teks hampir tidak mengecil. Tangkapan layar dan gambar hanya dikonversi bila itu menghemat sebagian besar ukurannya.',
                },
                {
                    q: 'Tingkat mana yang harus saya pilih?',
                    a: 'Ringan mempertahankan detail paling banyak, Seimbang cocok untuk memulai dengan email, dan Kuat menghasilkan file terkecil tetapi gambar terlihat lebih halus. Anda bisa mencoba lagi dengan tingkat lain.',
                },
                {
                    q: 'Apakah teks tetap bisa dipilih?',
                    a: 'Ya. Hanya gambar yang dikompres ulang; teks tetap berupa teks.',
                },
                {
                    q: 'Bagaimana jika PDF saya tidak bisa diperkecil?',
                    a: 'Foldyo memberi tahu bahwa file sudah optimal (atau tidak memiliki gambar yang bisa dikompres) dan mengembalikan file asli tanpa perubahan.',
                },
                {
                    q: 'Apakah tanda tangan digital tetap ada? Apakah file saya diunggah?',
                    a: 'Tidak ada tanda tangan yang bertahan: kompresi mengubah file, sehingga tanda tangan digital di dalamnya tidak lagi valid. File Anda tidak diunggah; batasnya 100 MB dan PDF berkata sandi tidak didukung.',
                },
            ],
        },
        'pdf-to-word': {
            useCases: [
                'Mengedit kontrak, surat, atau laporan yang hanya Anda miliki dalam bentuk PDF.',
                'Memindahkan teks dan struktur dokumen ke Word tanpa mengetik ulang.',
                'Memakai ulang isi PDF dalam dokumen baru.',
            ],
            faq: [
                {
                    q: 'Seberapa bagus hasilnya?',
                    a: 'Bagus untuk surat, laporan, kontrak, faktur, dan catatan: teks beserta font, ukuran, dan warnanya, judul, huruf tebal dan miring, daftar, tabel sederhana, halaman dua kolom, header dan footer, serta ukuran halaman dipertahankan. Untuk formulir, presentasi, atau PDF apa pun yang ingin terlihat persis sama, pilih tata letak «Baris sama seperti aslinya». Gambar dan grafik yang dibuat dari garis dan kurva belum dapat direproduksi, jadi selalu periksa hasilnya.',
                },
                {
                    q: 'Apakah bisa untuk PDF hasil pindai?',
                    a: 'Bisa. Jika sebuah halaman berupa gambar hasil pindai, atau teksnya tidak dapat dibaca (beberapa PDF menampilkan teks yang bahkan tidak bisa disalin), Foldyo membacanya dengan pengenalan teks (OCR) di dalam browser Anda; tidak ada yang diunggah. Pilih bahasa dokumen terlebih dahulu. Prosesnya lebih lambat daripada PDF biasa dan bisa salah pada hasil pindai yang buram, jadi periksa hasilnya.',
                },
                {
                    q: 'Apakah gambar dipertahankan?',
                    a: 'Ya. Gambar ditempatkan di posisinya pada halaman; jika ada teks di sebelahnya, teks akan mengelilinginya. Pada hasil pindai yang sudah memiliki teks, stempel, tanda tangan, dan logo dipertahankan sebagai gambar. Gambar yang sangat besar atau tidak umum bisa dilewati dan Foldyo akan memberi tahu.',
                },
                {
                    q: 'Apakah header, footer, nomor halaman, dan warna dipertahankan?',
                    a: 'Ya. Teks yang berulang di bagian atas atau bawah pada sebagian besar halaman masuk ke header dan footer asli dokumen Word, dan nomor halaman menjadi field yang diperbarui otomatis. Warna teks dan latar persegi (seperti sel tabel yang diberi warna) dipertahankan; gradasi, gambar, dan gambar latar tidak.',
                },
                {
                    q: 'Program apa yang bisa membuka file-nya?',
                    a: 'Hasilnya adalah file .docx standar, format yang dipakai Microsoft Word dan didukung editor lain seperti LibreOffice dan Google Docs.',
                },
                {
                    q: 'Apakah PDF saya diunggah?',
                    a: 'Tidak. Konversi berjalan di browser Anda. Batasnya 50 MB dan PDF berkata sandi tidak didukung.',
                },
            ],
        },
        split: {
            useCases: [
                'Mengirim hanya halaman yang dibutuhkan orang lain.',
                'Memisahkan dokumen hasil pindai menjadi halaman-halaman tersendiri.',
                'Mengambil satu bab, kontrak, atau faktur dari PDF yang panjang.',
            ],
            faq: [
                {
                    q: 'Bagaimana cara mengambil beberapa halaman saja?',
                    a: 'Pilih “Rentang halaman kustom” lalu ketik halamannya, misalnya 1-3, 5, 8-10. Setiap rentang menjadi file PDF tersendiri.',
                },
                {
                    q: 'Apa fungsi “Satu file per halaman”?',
                    a: 'Membuat satu PDF untuk setiap halaman. Jika ada lebih dari satu file, Anda dapat mengunduh semuanya sekaligus dalam bentuk ZIP.',
                },
                {
                    q: 'Apakah memisahkan menurunkan kualitas?',
                    a: 'Tidak. Halaman disalin apa adanya, tanpa mengompres ulang gambar maupun teks.',
                },
                {
                    q: 'Apakah PDF saya diunggah ke suatu tempat?',
                    a: 'Tidak. PDF dipisahkan di browser Anda dan tidak keluar dari perangkat.',
                },
                {
                    q: 'Bisakah memisahkan PDF berkata sandi atau yang sangat besar?',
                    a: 'PDF berkata sandi belum didukung. Batasnya 200 MB per file; file yang sangat besar bisa lambat pada perangkat dengan memori kecil.',
                },
            ],
        },
        rotate: {
            useCases: [
                'Meluruskan halaman hasil pindai yang miring.',
                'Memutar tabel atau denah lanskap agar mudah dibaca.',
                'Membetulkan dokumen yang difoto terbalik sebelum dikirim.',
            ],
            faq: [
                {
                    q: 'Bisakah saya memutar sebagian halaman saja?',
                    a: 'Bisa. Klik halaman untuk memutarnya 90° searah jarum jam; setiap klik memutarnya lagi. Gunakan tombol di samping untuk memutar semua halaman sekaligus.',
                },
                {
                    q: 'Apakah putarannya permanen?',
                    a: 'Ya. PDF baru terbuka dengan halaman yang sudah diputar di aplikasi apa pun. File asli Anda tidak berubah.',
                },
                {
                    q: 'Apakah memutar menurunkan kualitas?',
                    a: 'Tidak. Hanya orientasi halaman yang berubah; gambar dan teks tidak dikompresi ulang.',
                },
                {
                    q: 'Apakah PDF saya diunggah?',
                    a: 'Tidak. PDF diputar di browser Anda dan tidak keluar dari perangkat.',
                },
                {
                    q: 'Bisakah saya memutar PDF yang dikunci kata sandi?',
                    a: 'Belum bisa. Batasnya 200 MB per file.',
                },
            ],
        },
        'delete-pages': {
            useCases: [
                'Membuang halaman kosong dari hasil pindai.',
                'Mengeluarkan halaman berisi data yang tidak boleh dilihat penerima.',
                'Menghapus halaman ganda atau berlebih sebelum mengirim dokumen.',
            ],
            faq: [
                {
                    q: 'Bagaimana cara memilih halaman yang dihapus?',
                    a: 'Klik setiap halaman yang ingin dihapus. Halaman itu ditandai merah; klik lagi untuk mempertahankannya. Anda bisa melihat halaman mana pun dalam ukuran besar terlebih dulu.',
                },
                {
                    q: 'Bisakah saya menghapus beberapa halaman sekaligus?',
                    a: 'Bisa. Tandai sebanyak yang Anda perlukan; PDF baru menyimpan sisanya dengan urutan yang sama. Minimal satu halaman harus tersisa.',
                },
                {
                    q: 'Apakah bookmark dan tautan tetap ada?',
                    a: 'Ya. Dokumen diedit langsung, jadi bookmark, metadata, dan tautan ke halaman yang tersisa tetap terjaga.',
                },
                {
                    q: 'Apakah PDF saya diunggah?',
                    a: 'Tidak. Halaman dihapus di browser Anda dan file tidak keluar dari perangkat.',
                },
                {
                    q: 'Bisakah saya mengedit PDF yang dikunci kata sandi?',
                    a: 'Belum bisa. Batasnya 200 MB per file.',
                },
            ],
        },
        'images-to-pdf': {
            useCases: [
                'Mengubah foto dari ponsel atau hasil pindai menjadi satu PDF yang siap dikirim.',
                'Membuat PDF dari struk, tanda tangan, atau tangkapan layar.',
                'Menyiapkan dokumen untuk portal yang hanya menerima file PDF.',
            ],
            faq: [
                {
                    q: 'Format gambar apa yang bisa digunakan?',
                    a: 'JPG, PNG, dan WebP. Foto HEIC belum didukung; ubah dulu ke JPG.',
                },
                {
                    q: 'Bisakah saya memilih urutan halaman?',
                    a: 'Bisa. Seret gambar atau gunakan tanda panah pada setiap gambar sebelum membuat PDF.',
                },
                {
                    q: 'Apakah kualitas gambar menurun?',
                    a: 'Gambar JPG dan PNG disematkan tanpa dikompres ulang. Gambar WebP diubah dulu ke PNG, sehingga ukuran file hasilnya bisa lebih besar.',
                },
                {
                    q: 'Berapa ukuran halamannya?',
                    a: 'Setiap halaman berukuran sama dengan gambarnya; gambar yang sangat besar mendapat halaman lebih kecil agar mudah dilihat, tanpa kehilangan resolusi. Pilihan ukuran kertas seperti A4 belum tersedia.',
                },
                {
                    q: 'Apakah gambar saya diunggah?',
                    a: 'Tidak. Semuanya terjadi di browser Anda. Batasnya 50 MB per gambar dan 300 MB secara total.',
                },
            ],
        },
    },
};
