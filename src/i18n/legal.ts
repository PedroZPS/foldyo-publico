import type { Locale } from './locales';
import { PRIVACY } from './privacy';

export type LegalKind = 'privacy' | 'terms';

export interface LegalSection {
    h: string;
    /** Párrafos. Los que empiezan por "- " se muestran como elementos de lista. */
    body: string[];
}

export interface LegalDoc {
    slug: string;
    name: string; // etiqueta corta (footer)
    title: string; // <title>
    description: string;
    h1: string;
    sections: LegalSection[];
}

/**
 * BORRADOR. Describe el comportamiento REAL del sitio (sin cuentas, sin cookies, sin almacenamiento local,
 * sin analítica, sin subida de archivos). Si se añade analítica, anuncios o cualquier cookie, hay que
 * actualizar estos textos ANTES de activarlos. Revisión por un abogado pendiente.
 * Placeholders: {operator} {email} {jurisdiction} {date}.
 */
export const LEGAL: Record<Locale, Record<LegalKind, LegalDoc>> = {
    en: {
        privacy: PRIVACY.en,
        terms: {
            slug: 'terms-of-use',
            name: 'Terms of Use',
            title: 'Terms of Use | Foldyo',
            description: 'The terms for using Foldyo’s free PDF tools.',
            h1: 'Terms of Use',
            sections: [
                {
                    h: 'Acceptance',
                    body: [
                        'By using Foldyo (the “Service”), operated by {operator} ({email}), you agree to these terms. If you do not agree, please do not use the Service.',
                    ],
                },
                {
                    h: 'The Service',
                    body: [
                        'Foldyo offers free online tools to work with PDF files. The tools run in your browser. We may change, limit or discontinue any part of the Service at any time.',
                    ],
                },
                {
                    h: 'Your files and your responsibility',
                    body: [
                        'Your files stay on your device and we cannot see, review or recover them. You are responsible for the files you process and for having the right to use them. Do not use the Service for anything unlawful or to infringe the rights of others.',
                    ],
                },
                {
                    h: 'Acceptable use',
                    body: [
                        '- Do not try to disrupt, overload or attack the Service or the infrastructure that delivers it.',
                        '- Do not use automated means to access the Service in a way that harms its operation.',
                        '- Do not use the Service to remove protections from files you are not authorised to open or modify.',
                    ],
                },
                {
                    h: 'No warranty',
                    body: [
                        'The Service is provided “as is” and “as available”, without warranties of any kind. Results may differ from the original: for example, bookmarks or interactive form fields may not be preserved. Always keep a copy of your original files and check the result before relying on it.',
                    ],
                },
                {
                    h: 'Limitation of liability',
                    body: [
                        'To the maximum extent permitted by law, we are not liable for indirect or consequential damages, or for loss of data, profit or business arising from the use of, or inability to use, the Service. Nothing in these terms limits liability that cannot be limited by law, or any mandatory rights you have as a consumer.',
                    ],
                },
                {
                    h: 'Intellectual property and open source',
                    body: [
                        'The design, texts and code of Foldyo belong to its operator, except for open-source components. Foldyo uses open-source software under their own licences, including pdf.js (Apache-2.0), Tesseract.js and its language data (Apache-2.0), docx (MIT), pdf-lib (MIT), fflate (MIT), Astro (MIT) and Tailwind CSS (MIT). The full list with the text of each licence is at /third-party-notices.txt. Your files remain yours. Foldyo is an independent service and is not affiliated with any other company or product mentioned on the site.',
                    ],
                },
                {
                    h: 'Links to other sites',
                    body: ['The Service may link to other sites. We are not responsible for their content or practices.'],
                },
                {
                    h: 'Changes to these terms',
                    body: [
                        'We may update these terms. The date of the latest update appears at the top of this page. Continued use of the Service means you accept the updated terms.',
                    ],
                },
                {
                    h: 'Governing law',
                    body: [
                        'These terms are governed by {jurisdiction}. This does not affect any mandatory consumer-protection rights you have in your country of residence.',
                    ],
                },
                { h: 'Contact', body: ['Questions about these terms: {email}.'] },
            ],
        },
    },

    es: {
        privacy: PRIVACY.es,
        terms: {
            slug: 'condiciones-de-uso',
            name: 'Condiciones de uso',
            title: 'Condiciones de uso | Foldyo',
            description: 'Las condiciones para usar las herramientas PDF gratuitas de Foldyo.',
            h1: 'Condiciones de uso',
            sections: [
                {
                    h: 'Aceptación',
                    body: [
                        'Al usar Foldyo (el “Servicio”), operado por {operator} ({email}), aceptas estas condiciones. Si no estás de acuerdo, no uses el Servicio.',
                    ],
                },
                {
                    h: 'El Servicio',
                    body: [
                        'Foldyo ofrece herramientas gratuitas en línea para trabajar con archivos PDF. Las herramientas se ejecutan en tu navegador. Podemos modificar, limitar o suspender cualquier parte del Servicio en cualquier momento.',
                    ],
                },
                {
                    h: 'Tus archivos y tu responsabilidad',
                    body: [
                        'Tus archivos permanecen en tu dispositivo y no podemos verlos, revisarlos ni recuperarlos. Eres responsable de los archivos que procesas y de tener derecho a usarlos. No uses el Servicio para fines ilícitos ni para vulnerar derechos de terceros.',
                    ],
                },
                {
                    h: 'Uso aceptable',
                    body: [
                        '- No intentes interrumpir, sobrecargar ni atacar el Servicio ni la infraestructura que lo entrega.',
                        '- No uses medios automatizados para acceder al Servicio de forma que perjudique su funcionamiento.',
                        '- No uses el Servicio para quitar protecciones de archivos que no estás autorizado a abrir o modificar.',
                    ],
                },
                {
                    h: 'Sin garantías',
                    body: [
                        'El Servicio se ofrece “tal cual” y “según disponibilidad”, sin garantías de ningún tipo. El resultado puede diferir del original: por ejemplo, los marcadores o los campos de formulario interactivos pueden no conservarse. Guarda siempre una copia de tus archivos originales y revisa el resultado antes de usarlo.',
                    ],
                },
                {
                    h: 'Limitación de responsabilidad',
                    body: [
                        'En la máxima medida permitida por la ley, no somos responsables de daños indirectos o consecuentes, ni de la pérdida de datos, beneficios o negocio derivada del uso o de la imposibilidad de usar el Servicio. Nada en estas condiciones limita la responsabilidad que la ley no permite limitar, ni los derechos irrenunciables que tengas como consumidor.',
                    ],
                },
                {
                    h: 'Propiedad intelectual y software libre',
                    body: [
                        'El diseño, los textos y el código de Foldyo pertenecen a su titular, salvo los componentes de código abierto. Foldyo usa software de código abierto bajo sus propias licencias, entre ellos pdf.js (Apache-2.0), Tesseract.js y sus datos de idioma (Apache-2.0), docx (MIT), pdf-lib (MIT), fflate (MIT), Astro (MIT) y Tailwind CSS (MIT). La lista completa, con el texto de cada licencia, está en /third-party-notices.txt. Tus archivos siguen siendo tuyos. Foldyo es un servicio independiente y no está afiliado a ninguna otra empresa o producto mencionado en el sitio.',
                    ],
                },
                {
                    h: 'Enlaces a otros sitios',
                    body: ['El Servicio puede enlazar a otros sitios. No somos responsables de su contenido ni de sus prácticas.'],
                },
                {
                    h: 'Cambios en estas condiciones',
                    body: [
                        'Podemos actualizar estas condiciones. La fecha de la última actualización aparece al inicio de esta página. Seguir usando el Servicio implica aceptar las condiciones actualizadas.',
                    ],
                },
                {
                    h: 'Ley aplicable',
                    body: [
                        'Estas condiciones se rigen por {jurisdiction}. Esto no afecta a los derechos irrenunciables de protección del consumidor que tengas en tu país de residencia.',
                    ],
                },
                { h: 'Contacto', body: ['Preguntas sobre estas condiciones: {email}.'] },
            ],
        },
    },

    pt: {
        privacy: PRIVACY.pt,
        terms: {
            slug: 'termos-de-uso',
            name: 'Termos de uso',
            title: 'Termos de uso | Foldyo',
            description: 'Os termos para usar as ferramentas de PDF gratuitas do Foldyo.',
            h1: 'Termos de uso',
            sections: [
                {
                    h: 'Aceitação',
                    body: [
                        'Ao usar o Foldyo (o “Serviço”), operado por {operator} ({email}), você concorda com estes termos. Se não concordar, não use o Serviço.',
                    ],
                },
                {
                    h: 'O Serviço',
                    body: [
                        'O Foldyo oferece ferramentas online gratuitas para trabalhar com arquivos PDF. As ferramentas são executadas no seu navegador. Podemos alterar, limitar ou encerrar qualquer parte do Serviço a qualquer momento.',
                    ],
                },
                {
                    h: 'Seus arquivos e sua responsabilidade',
                    body: [
                        'Seus arquivos permanecem no seu dispositivo e não podemos vê-los, revisá-los nem recuperá-los. Você é responsável pelos arquivos que processa e por ter o direito de usá-los. Não use o Serviço para fins ilícitos nem para violar direitos de terceiros.',
                    ],
                },
                {
                    h: 'Uso aceitável',
                    body: [
                        '- Não tente interromper, sobrecarregar ou atacar o Serviço nem a infraestrutura que o entrega.',
                        '- Não use meios automatizados para acessar o Serviço de forma que prejudique seu funcionamento.',
                        '- Não use o Serviço para remover proteções de arquivos que você não está autorizado a abrir ou modificar.',
                    ],
                },
                {
                    h: 'Sem garantias',
                    body: [
                        'O Serviço é oferecido “como está” e “conforme disponível”, sem garantias de qualquer tipo. O resultado pode diferir do original: por exemplo, marcadores ou campos de formulário interativos podem não ser preservados. Guarde sempre uma cópia dos arquivos originais e confira o resultado antes de usá-lo.',
                    ],
                },
                {
                    h: 'Limitação de responsabilidade',
                    body: [
                        'Na máxima extensão permitida por lei, não respondemos por danos indiretos ou consequenciais, nem por perda de dados, lucros ou negócios decorrentes do uso ou da impossibilidade de usar o Serviço. Nada nestes termos limita a responsabilidade que a lei não permite limitar, nem os direitos irrenunciáveis que você tenha como consumidor.',
                    ],
                },
                {
                    h: 'Propriedade intelectual e código aberto',
                    body: [
                        'O design, os textos e o código do Foldyo pertencem ao seu titular, exceto os componentes de código aberto. O Foldyo usa software de código aberto sob suas próprias licenças, incluindo pdf.js (Apache-2.0), Tesseract.js e seus dados de idioma (Apache-2.0), docx (MIT), pdf-lib (MIT), fflate (MIT), Astro (MIT) e Tailwind CSS (MIT). A lista completa, com o texto de cada licença, está em /third-party-notices.txt. Seus arquivos continuam sendo seus. O Foldyo é um serviço independente e não tem vínculo com nenhuma outra empresa ou produto mencionado no site.',
                    ],
                },
                {
                    h: 'Links para outros sites',
                    body: ['O Serviço pode conter links para outros sites. Não somos responsáveis pelo conteúdo ou pelas práticas deles.'],
                },
                {
                    h: 'Alterações nestes termos',
                    body: [
                        'Podemos atualizar estes termos. A data da última atualização aparece no início desta página. Continuar usando o Serviço significa aceitar os termos atualizados.',
                    ],
                },
                {
                    h: 'Lei aplicável',
                    body: [
                        'Estes termos são regidos por {jurisdiction}. Isso não afeta os direitos irrenunciáveis de defesa do consumidor que você tenha no seu país de residência.',
                    ],
                },
                { h: 'Contato', body: ['Dúvidas sobre estes termos: {email}.'] },
            ],
        },
    },

    id: {
        privacy: PRIVACY.id,
        terms: {
            slug: 'syarat-penggunaan',
            name: 'Syarat Penggunaan',
            title: 'Syarat Penggunaan | Foldyo',
            description: 'Syarat untuk menggunakan alat PDF gratis dari Foldyo.',
            h1: 'Syarat Penggunaan',
            sections: [
                {
                    h: 'Persetujuan',
                    body: [
                        'Dengan menggunakan Foldyo (“Layanan”) yang dioperasikan oleh {operator} ({email}), Anda menyetujui syarat ini. Jika tidak setuju, mohon jangan gunakan Layanan.',
                    ],
                },
                {
                    h: 'Layanan',
                    body: [
                        'Foldyo menyediakan alat online gratis untuk bekerja dengan file PDF. Alat berjalan di browser Anda. Kami dapat mengubah, membatasi, atau menghentikan bagian mana pun dari Layanan kapan saja.',
                    ],
                },
                {
                    h: 'File Anda dan tanggung jawab Anda',
                    body: [
                        'File Anda tetap berada di perangkat Anda dan kami tidak dapat melihat, memeriksa, atau memulihkannya. Anda bertanggung jawab atas file yang Anda proses dan atas hak Anda untuk menggunakannya. Jangan gunakan Layanan untuk hal yang melanggar hukum atau melanggar hak pihak lain.',
                    ],
                },
                {
                    h: 'Penggunaan yang dapat diterima',
                    body: [
                        '- Jangan mencoba mengganggu, membebani berlebihan, atau menyerang Layanan atau infrastruktur yang menyajikannya.',
                        '- Jangan mengakses Layanan dengan cara otomatis yang merugikan operasionalnya.',
                        '- Jangan menggunakan Layanan untuk menghapus proteksi dari file yang tidak berhak Anda buka atau ubah.',
                    ],
                },
                {
                    h: 'Tanpa jaminan',
                    body: [
                        'Layanan disediakan “apa adanya” dan “sesuai ketersediaan”, tanpa jaminan apa pun. Hasil dapat berbeda dari aslinya: misalnya, bookmark atau kolom formulir interaktif mungkin tidak dipertahankan. Selalu simpan salinan file asli Anda dan periksa hasilnya sebelum menggunakannya.',
                    ],
                },
                {
                    h: 'Pembatasan tanggung jawab',
                    body: [
                        'Sejauh diizinkan hukum, kami tidak bertanggung jawab atas kerugian tidak langsung atau konsekuensial, maupun kehilangan data, keuntungan, atau bisnis akibat penggunaan atau ketidakmampuan menggunakan Layanan. Tidak ada ketentuan di sini yang membatasi tanggung jawab yang tidak dapat dibatasi menurut hukum, atau hak wajib Anda sebagai konsumen.',
                    ],
                },
                {
                    h: 'Kekayaan intelektual dan sumber terbuka',
                    body: [
                        'Desain, teks, dan kode Foldyo dimiliki oleh operatornya, kecuali komponen sumber terbuka. Foldyo menggunakan perangkat lunak sumber terbuka di bawah lisensinya masing-masing, termasuk pdf.js (Apache-2.0), Tesseract.js beserta data bahasanya (Apache-2.0), docx (MIT), pdf-lib (MIT), fflate (MIT), Astro (MIT), dan Tailwind CSS (MIT). Daftar lengkap beserta teks setiap lisensi ada di /third-party-notices.txt. File Anda tetap milik Anda. Foldyo adalah layanan independen dan tidak berafiliasi dengan perusahaan atau produk lain yang disebut di situs.',
                    ],
                },
                {
                    h: 'Tautan ke situs lain',
                    body: ['Layanan dapat memuat tautan ke situs lain. Kami tidak bertanggung jawab atas isi atau praktik situs tersebut.'],
                },
                {
                    h: 'Perubahan syarat ini',
                    body: [
                        'Kami dapat memperbarui syarat ini. Tanggal pembaruan terakhir tercantum di bagian atas halaman ini. Dengan terus menggunakan Layanan, Anda menerima syarat yang diperbarui.',
                    ],
                },
                {
                    h: 'Hukum yang berlaku',
                    body: [
                        'Syarat ini diatur oleh {jurisdiction}. Hal ini tidak memengaruhi hak wajib perlindungan konsumen yang Anda miliki di negara tempat tinggal Anda.',
                    ],
                },
                { h: 'Kontak', body: ['Pertanyaan tentang syarat ini: {email}.'] },
            ],
        },
    },
};
