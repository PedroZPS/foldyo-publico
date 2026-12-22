import type { Locale } from './locales';
import type { LegalDoc } from './legal';

/**
 * Política de privacidad (BORRADOR) para el sitio CON Google Analytics bajo consentimiento.
 * Debe coincidir exactamente con el comportamiento real (src/scripts/consent.ts):
 *  - GA solo se carga si el usuario acepta; sin aceptación no se contacta a Google.
 *  - Cookies de GA4: _ga y _ga_<ID> (2 años, según documentación de Google).
 *  - Registro de la elección en localStorage (clave foldyo_consent).
 *  - GA configurado sin señales de Google ni personalización de anuncios; retención de eventos: 2 meses (se configura en el panel de GA).
 * Placeholders: {operator} {email} {jurisdiction} {date}.
 */
export const PRIVACY: Record<Locale, LegalDoc> = {
    en: {
        slug: 'privacy-policy',
        name: 'Privacy Policy',
        title: 'Privacy Policy | Foldyo',
        description:
            'How Foldyo handles your data: files are processed in your browser and never uploaded; optional analytics only with your consent.',
        h1: 'Privacy Policy',
        sections: [
            {
                h: 'Who is responsible',
                body: [
                    'Foldyo (“we”, “us”) is operated by {operator}, {address}. You can contact us at {email}.',
                    'The personal data described in this policy are part of the personal data bank “Users of the website”, registered in Peru’s National Register for Personal Data Protection under code PN-2026-374.',
                ],
            },
            {
                h: 'The short version',
                body: [
                    '- Your files are processed on your own device. They are never uploaded to us or to any other server.',
                    '- You do not need an account, and the tools do not ask you for personal data.',
                    '- We use Google Analytics to understand how the site is used, but only for visitors located outside the European Economic Area (EEA), the United Kingdom, Switzerland, Gibraltar, Jersey, Guernsey and the Isle of Man (together, “the European area”), and only if they accept it in the cookie banner. If you are in the European area, or if you decline, nothing is loaded from Google and no analytics cookies are set. The tools work the same either way.',
                ],
            },
            {
                h: 'Your files',
                body: [
                    'When you use a tool, your browser reads the files you select and processes them locally with JavaScript. We never receive, store, copy or have access to those files or to the results. While you work, the files are held in your device’s memory; they are discarded when you close or reload the page. The files you download are saved by your browser on your device, under your control.',
                    'You can verify this yourself: open your browser’s developer tools, go to the Network tab, and process a file. No file data is sent.',
                ],
            },
            {
                h: 'Data we process',
                body: [
                    '- Technical data when you visit the site (for example IP address, browser type, requested page, date and time). It is processed by our hosting provider in server logs so the site can be delivered, kept secure and protected from abuse. We do not use it to identify you.',
                    '- Your approximate country (for example “PE”), which our hosting provider derives from your IP address when a page loads. We use it only to decide whether to offer analytics, and we do not store it.',
                    '- Analytics data, only if you accept: pseudonymous identifiers stored in cookies, pages viewed, approximate location derived from your IP address, device and browser type, the page that referred you, and events such as completing a tool (which tool and how many files). We never send file names or file contents.',
                    '- Messages you send us (for example by email). We use them only to answer you.',
                    '- Your cookie choice, stored in your browser (see below).',
                    'We do not collect names, email addresses, payment details or account information through the tools.',
                ],
            },
            {
                h: 'Cookies and local storage',
                body: [
                    'For visitors outside the European area, this is everything the site may store on your device:',
                    '- foldyo_consent (local storage, set by us): records whether you accepted or declined analytics so we do not ask you again. It contains no personal data. It is needed to respect your choice and stays until you change it or clear your browser data.',
                    '- _ga (cookie, Google Analytics, only if you accept): distinguishes users. It expires after 2 years.',
                    '- _ga_<ID> (cookie, Google Analytics, only if you accept): keeps session state. It expires after 2 years.',
                    'We do not use advertising cookies, and we have turned off Google signals and ad personalisation in Google Analytics.',
                    'You can accept or decline analytics in the cookie banner and change your mind at any time with the “Cookie settings” link at the bottom of every page. Withdrawing your consent stops analytics and deletes the analytics cookies set by this site. You can also delete cookies in your browser settings. Declining does not limit your access to the site or the tools. Visitors in the European area do not see the cookie banner, and nothing from this list is stored for them.',
                ],
            },
            {
                h: 'Service providers',
                body: [
                    '- Hosting and content delivery: Cloudflare, Inc., which processes technical data on our behalf to serve the pages.',
                    '- Email: Cloudflare (receives the messages sent to {email} and forwards them) and Google (Gmail, the mailbox where we read them).',
                    '- Google (Google Analytics): processes analytics data on our behalf, only if you accept. Google’s own privacy policy applies to Google’s handling of that data.',
                    'We do not sell personal data and we do not share it for advertising.',
                ],
            },
            {
                h: 'Why we process data (legal bases)',
                body: [
                    '- Analytics and the cookies it uses: your consent, as required by the data protection laws that apply to you (for example Brazil’s LGPD, Indonesia’s Personal Data Protection Law or Peru’s Law No. 29733). You can withdraw it at any time, and doing so does not affect processing carried out before.',
                    '- Server logs and site security: our legitimate interest in operating and protecting the site (Article 6(1)(f) GDPR).',
                    '- Messages you send us: our legitimate interest in answering your request.',
                    '- Remembering your cookie choice: it is strictly necessary to respect that choice.',
                    'We do not offer analytics to visitors located in the European area. Providing analytics data is optional: you can use every tool without accepting it. We do not make automated decisions about you and we do not profile you.',
                ],
            },
            {
                h: 'How long we keep data',
                body: [
                    '- Server logs: kept by Cloudflare for the period set by its own policies.',
                    '- Google Analytics: event-level and user-level data are kept for 2 months; aggregated statistics, which do not identify you, may be kept longer. Analytics cookies last up to 2 years unless you delete them or withdraw consent.',
                    '- Your cookie choice: until you change it or clear your browser data.',
                    '- Emails: only as long as needed to answer you and keep a record of the conversation.',
                ],
            },
            {
                h: 'International transfers',
                body: [
                    'Google and Cloudflare may process data in countries other than yours, including the United States. Where required, such transfers rely on appropriate safeguards, such as standard contractual clauses or an adequacy framework. You can ask us about them at {email}.',
                ],
            },
            {
                h: 'Your rights',
                body: [
                    'Depending on where you live (for example under the EU/UK GDPR, Brazil’s LGPD, Indonesia’s Personal Data Protection Law or Peru’s Law No. 29733), you may have the right to confirm whether we process your data, to access it, to correct it, to have it deleted, to restrict or object to its processing, to data portability, to be told that you may refuse consent and what that means, to withdraw your consent at any time, and to complain to your data protection authority (in Peru, the National Authority for Personal Data Protection of the Ministry of Justice and Human Rights; in Brazil, the ANPD). Because analytics data is pseudonymous, we may need the identifier stored in your _ga cookie to find it. To exercise your rights, write to {email}; we reply as soon as possible and always within the legal deadline that applies to you (for example, one month under the GDPR, and between 8 and 20 days in Peru depending on the right).',
                ],
            },
            {
                h: 'Children',
                body: [
                    'Foldyo is a general-purpose tool and is not directed at children. We do not knowingly collect personal data from children.',
                ],
            },
            {
                h: 'Changes to this policy',
                body: [
                    'We may update this policy. The date of the latest update appears at the top of this page. If a change affects how we use cookies or analytics, we will ask for your consent again where the law requires it.',
                ],
            },
            { h: 'Contact', body: ['Questions about privacy: {email}.'] },
        ],
    },

    es: {
        slug: 'politica-de-privacidad',
        name: 'Política de privacidad',
        title: 'Política de privacidad | Foldyo',
        description:
            'Cómo trata Foldyo tus datos: los archivos se procesan en tu navegador y nunca se suben; la analítica es opcional y solo con tu consentimiento.',
        h1: 'Política de privacidad',
        sections: [
            {
                h: 'Quién es el responsable',
                body: [
                    'Foldyo (“nosotros”) es operado por {operator}, con domicilio en {address}. Puedes escribirnos a {email}.',
                    'Los datos personales descritos en esta política forman parte del banco de datos personales «Usuarios de la página web», inscrito en el Registro Nacional de Protección de Datos Personales del Perú con el código PN-2026-374.',
                ],
            },
            {
                h: 'En resumen',
                body: [
                    '- Tus archivos se procesan en tu propio dispositivo. Nunca se suben a nosotros ni a ningún otro servidor.',
                    '- No necesitas una cuenta y las herramientas no te piden datos personales.',
                    '- Usamos Google Analytics para entender cómo se usa el sitio, pero solo con visitantes ubicados fuera del Espacio Económico Europeo (EEE), el Reino Unido, Suiza, Gibraltar, Jersey, Guernsey y la Isla de Man (en conjunto, «la zona europea»), y solo si lo aceptan en el banner de cookies. Si estás en la zona europea, o si lo rechazas, no se carga nada de Google ni se instalan cookies de analítica. Las herramientas funcionan igual en ambos casos.',
                ],
            },
            {
                h: 'Tus archivos',
                body: [
                    'Cuando usas una herramienta, tu navegador lee los archivos que seleccionas y los procesa localmente con JavaScript. Nosotros nunca recibimos, guardamos, copiamos ni tenemos acceso a esos archivos ni a los resultados. Mientras trabajas, los archivos permanecen en la memoria de tu dispositivo y se descartan al cerrar o recargar la página. Los archivos que descargas los guarda tu navegador en tu dispositivo, bajo tu control.',
                    'Puedes comprobarlo tú mismo: abre las herramientas de desarrollo de tu navegador, ve a la pestaña Red y procesa un archivo. No se envía ningún dato del archivo.',
                ],
            },
            {
                h: 'Datos que tratamos',
                body: [
                    '- Datos técnicos cuando visitas el sitio (por ejemplo, dirección IP, tipo de navegador, página solicitada, fecha y hora). Los trata nuestro proveedor de alojamiento en registros del servidor para entregar el sitio, mantenerlo seguro y protegerlo de abusos. No los usamos para identificarte.',
                    '- Tu país aproximado (por ejemplo, “PE”), que nuestro proveedor de alojamiento deduce de tu dirección IP al cargar una página. Lo usamos solo para decidir si ofrecemos analítica y no lo guardamos.',
                    '- Datos de analítica, solo si aceptas: identificadores seudónimos guardados en cookies, páginas vistas, ubicación aproximada derivada de tu dirección IP, tipo de dispositivo y navegador, la página desde la que llegaste y eventos como completar una herramienta (qué herramienta y cuántos archivos). Nunca enviamos nombres ni contenido de archivos.',
                    '- Los mensajes que nos envíes (por ejemplo, por correo). Los usamos solo para responderte.',
                    '- Tu elección sobre las cookies, guardada en tu navegador (ver más abajo).',
                    'No recogemos nombres, correos, datos de pago ni información de cuentas a través de las herramientas.',
                ],
            },
            {
                h: 'Cookies y almacenamiento local',
                body: [
                    'Para visitantes de fuera de la zona europea, esto es todo lo que el sitio puede guardar en tu dispositivo:',
                    '- foldyo_consent (almacenamiento local, nuestro): registra si aceptaste o rechazaste la analítica para no volver a preguntarte. No contiene datos personales. Es necesario para respetar tu elección y se mantiene hasta que la cambies o borres los datos del navegador.',
                    '- _ga (cookie de Google Analytics, solo si aceptas): distingue usuarios. Caduca a los 2 años.',
                    '- _ga_<ID> (cookie de Google Analytics, solo si aceptas): mantiene el estado de la sesión. Caduca a los 2 años.',
                    'No usamos cookies publicitarias y hemos desactivado las señales de Google y la personalización de anuncios en Google Analytics.',
                    'Puedes aceptar o rechazar la analítica en el banner de cookies y cambiar de opinión en cualquier momento con el enlace “Configuración de cookies” al final de cada página. Retirar tu consentimiento detiene la analítica y borra las cookies de analítica que este sitio haya instalado. También puedes borrar las cookies desde los ajustes de tu navegador. Rechazar no limita tu acceso al sitio ni a las herramientas. Los visitantes de la zona europea no ven el banner de cookies y no se guarda nada de esta lista.',
                ],
            },
            {
                h: 'Proveedores de servicios',
                body: [
                    '- Alojamiento y distribución de contenido: Cloudflare, Inc., que trata datos técnicos por cuenta nuestra para servir las páginas.',
                    '- Correo electrónico: Cloudflare (recibe los mensajes enviados a {email} y los reenvía) y Google (Gmail, el buzón donde los leemos).',
                    '- Google (Google Analytics): trata datos de analítica por cuenta nuestra, solo si aceptas. La política de privacidad de Google se aplica al tratamiento que Google hace de esos datos.',
                    'No vendemos datos personales ni los compartimos con fines publicitarios.',
                ],
            },
            {
                h: 'Por qué tratamos datos (bases legales)',
                body: [
                    '- Analítica y las cookies que usa: tu consentimiento, según exijan las leyes de protección de datos que te apliquen (por ejemplo, la LGPD de Brasil, la Ley de Protección de Datos Personales de Indonesia o la Ley N.º 29733 de Perú). Puedes retirarlo en cualquier momento, sin que ello afecte al tratamiento anterior.',
                    '- Registros del servidor y seguridad del sitio: nuestro interés legítimo en operar y proteger el sitio (art. 6.1.f del RGPD).',
                    '- Mensajes que nos envías: nuestro interés legítimo en atender tu solicitud.',
                    '- Recordar tu elección sobre cookies: es estrictamente necesario para respetar esa elección.',
                    'No ofrecemos analítica a visitantes ubicados en la zona europea. Facilitar datos de analítica es opcional: puedes usar todas las herramientas sin aceptarla. No tomamos decisiones automatizadas sobre ti ni elaboramos perfiles.',
                ],
            },
            {
                h: 'Cuánto tiempo conservamos los datos',
                body: [
                    '- Registros del servidor: los conserva Cloudflare durante el plazo que fijan sus propias políticas.',
                    '- Google Analytics: los datos a nivel de evento y de usuario se conservan 2 meses; las estadísticas agregadas, que no te identifican, pueden conservarse más tiempo. Las cookies de analítica duran hasta 2 años, salvo que las borres o retires el consentimiento.',
                    '- Tu elección sobre cookies: hasta que la cambies o borres los datos del navegador.',
                    '- Correos: solo el tiempo necesario para responderte y dejar constancia de la conversación.',
                ],
            },
            {
                h: 'Transferencias internacionales',
                body: [
                    'Google y Cloudflare pueden tratar datos en países distintos al tuyo, incluido Estados Unidos. Cuando es necesario, esas transferencias se apoyan en garantías adecuadas, como cláusulas contractuales tipo o un marco de adecuación. Puedes consultarnos sobre ellas en {email}.',
                ],
            },
            {
                h: 'Tus derechos',
                body: [
                    'Según dónde vivas (por ejemplo, conforme al RGPD de la UE y del Reino Unido, la LGPD de Brasil, la Ley de Protección de Datos Personales de Indonesia o la Ley N.º 29733 de Perú), puedes tener derecho a confirmar si tratamos tus datos, a acceder a ellos, rectificarlos, suprimirlos, limitar u oponerte a su tratamiento, a la portabilidad, a que se te informe de que puedes negar el consentimiento y de sus consecuencias, a retirar tu consentimiento en cualquier momento y a reclamar ante tu autoridad de protección de datos (en Perú, la Autoridad Nacional de Protección de Datos Personales del Ministerio de Justicia y Derechos Humanos; en Brasil, la ANPD). Como los datos de analítica son seudónimos, es posible que necesitemos el identificador guardado en tu cookie _ga para localizarlos. Para ejercer tus derechos, escribe a {email}; respondemos lo antes posible y siempre dentro del plazo legal que te corresponda (por ejemplo, un mes en el RGPD y entre 8 y 20 días en Perú según el derecho).',
                ],
            },
            {
                h: 'Menores',
                body: [
                    'Foldyo es una herramienta de uso general y no está dirigida a menores. No recogemos a sabiendas datos personales de menores.',
                ],
            },
            {
                h: 'Cambios en esta política',
                body: [
                    'Podemos actualizar esta política. La fecha de la última actualización aparece al inicio de esta página. Si un cambio afecta al uso de cookies o analítica, volveremos a pedirte el consentimiento cuando la ley lo exija.',
                ],
            },
            { h: 'Contacto', body: ['Preguntas sobre privacidad: {email}.'] },
        ],
    },

    pt: {
        slug: 'politica-de-privacidade',
        name: 'Política de privacidade',
        title: 'Política de privacidade | Foldyo',
        description:
            'Como o Foldyo trata seus dados: os arquivos são processados no navegador e nunca enviados; a análise é opcional e só com seu consentimento.',
        h1: 'Política de privacidade',
        sections: [
            {
                h: 'Quem é o responsável',
                body: [
                    'O Foldyo (“nós”) é operado por {operator}, com endereço em {address}. Você pode falar conosco em {email}.',
                    'Os dados pessoais descritos nesta política fazem parte do banco de dados pessoais «Usuários da página web», inscrito no Registro Nacional de Proteção de Dados Pessoais do Peru com o código PN-2026-374.',
                ],
            },
            {
                h: 'Em resumo',
                body: [
                    '- Seus arquivos são processados no seu próprio dispositivo. Eles nunca são enviados a nós nem a qualquer outro servidor.',
                    '- Você não precisa de conta e as ferramentas não pedem dados pessoais.',
                    '- Usamos o Google Analytics para entender como o site é usado, mas somente com visitantes localizados fora do Espaço Econômico Europeu (EEE), do Reino Unido, da Suíça, de Gibraltar, Jersey, Guernsey e da Ilha de Man (em conjunto, «a zona europeia»), e somente se aceitarem no banner de cookies. Se você estiver na zona europeia, ou se recusar, nada é carregado do Google e nenhum cookie de análise é definido. As ferramentas funcionam igual nos dois casos.',
                ],
            },
            {
                h: 'Seus arquivos',
                body: [
                    'Quando você usa uma ferramenta, o navegador lê os arquivos que você seleciona e os processa localmente com JavaScript. Nós nunca recebemos, armazenamos, copiamos nem temos acesso a esses arquivos ou aos resultados. Enquanto você trabalha, os arquivos ficam na memória do seu dispositivo e são descartados quando você fecha ou recarrega a página. Os arquivos que você baixa são salvos pelo navegador no seu dispositivo, sob o seu controle.',
                    'Você mesmo pode conferir: abra as ferramentas de desenvolvedor do navegador, vá à aba Rede e processe um arquivo. Nenhum dado do arquivo é enviado.',
                ],
            },
            {
                h: 'Dados que tratamos',
                body: [
                    '- Dados técnicos quando você visita o site (por exemplo, endereço IP, tipo de navegador, página solicitada, data e hora). Eles são tratados pelo nosso provedor de hospedagem em registros do servidor para entregar o site, mantê-lo seguro e protegê-lo contra abusos. Não os usamos para identificar você.',
                    '- Seu país aproximado (por exemplo, “PE”), que nosso provedor de hospedagem deduz do seu endereço IP quando uma página é carregada. Usamos apenas para decidir se oferecemos análise e não o guardamos.',
                    '- Dados de análise, somente se você aceitar: identificadores pseudonimizados guardados em cookies, páginas visualizadas, localização aproximada derivada do seu endereço IP, tipo de dispositivo e navegador, a página de origem e eventos como concluir uma ferramenta (qual ferramenta e quantos arquivos). Nunca enviamos nomes nem conteúdo de arquivos.',
                    '- Mensagens que você nos enviar (por exemplo, por e-mail). Usamos apenas para responder.',
                    '- Sua escolha sobre cookies, guardada no seu navegador (veja abaixo).',
                    'Não coletamos nomes, e-mails, dados de pagamento nem informações de conta por meio das ferramentas.',
                ],
            },
            {
                h: 'Cookies e armazenamento local',
                body: [
                    'Para visitantes de fora da zona europeia, isto é tudo o que o site pode guardar no seu dispositivo:',
                    '- foldyo_consent (armazenamento local, nosso): registra se você aceitou ou recusou a análise para não perguntarmos de novo. Não contém dados pessoais. É necessário para respeitar sua escolha e permanece até você alterá-la ou limpar os dados do navegador.',
                    '- _ga (cookie do Google Analytics, somente se você aceitar): distingue usuários. Expira em 2 anos.',
                    '- _ga_<ID> (cookie do Google Analytics, somente se você aceitar): mantém o estado da sessão. Expira em 2 anos.',
                    'Não usamos cookies de publicidade e desativamos os sinais do Google e a personalização de anúncios no Google Analytics.',
                    'Você pode aceitar ou recusar a análise no banner de cookies e mudar de ideia a qualquer momento pelo link “Configurações de cookies” no final de cada página. Retirar o consentimento interrompe a análise e apaga os cookies de análise definidos por este site. Você também pode apagar cookies nas configurações do navegador. Recusar não limita seu acesso ao site nem às ferramentas. Visitantes da zona europeia não veem o banner de cookies e nada desta lista é guardado para eles.',
                ],
            },
            {
                h: 'Prestadores de serviço',
                body: [
                    '- Hospedagem e distribuição de conteúdo: Cloudflare, Inc., que trata dados técnicos em nosso nome para servir as páginas.',
                    '- E-mail: Cloudflare (recebe as mensagens enviadas para {email} e as encaminha) e Google (Gmail, a caixa de entrada onde as lemos).',
                    '- Google (Google Analytics): trata dados de análise em nosso nome, somente se você aceitar. A política de privacidade do Google se aplica ao tratamento que o Google faz desses dados.',
                    'Não vendemos dados pessoais nem os compartilhamos para fins publicitários.',
                ],
            },
            {
                h: 'Por que tratamos dados (bases legais)',
                body: [
                    '- Análise e os cookies que ela usa: seu consentimento, conforme exigido pelas leis de proteção de dados que se apliquem a você (por exemplo, no Brasil, o art. 7º, I, da LGPD; a Lei de Proteção de Dados Pessoais da Indonésia ou a Lei nº 29.733 do Peru). Você pode retirá-lo a qualquer momento, sem afetar o tratamento anterior.',
                    '- Registros do servidor e segurança do site: nosso legítimo interesse em operar e proteger o site (art. 6, 1, “f”, do GDPR; art. 7º, IX, da LGPD).',
                    '- Mensagens que você nos envia: nosso legítimo interesse em atender ao seu pedido.',
                    '- Lembrar sua escolha sobre cookies: é estritamente necessário para respeitar essa escolha.',
                    'Não oferecemos análise a visitantes localizados na zona europeia. Fornecer dados de análise é opcional: você pode usar todas as ferramentas sem aceitar. Não tomamos decisões automatizadas sobre você nem criamos perfis.',
                ],
            },
            {
                h: 'Por quanto tempo guardamos os dados',
                body: [
                    '- Registros do servidor: mantidos pela Cloudflare pelo prazo definido em suas próprias políticas.',
                    '- Google Analytics: dados em nível de evento e de usuário são mantidos por 2 meses; estatísticas agregadas, que não identificam você, podem ser mantidas por mais tempo. Os cookies de análise duram até 2 anos, a menos que você os apague ou retire o consentimento.',
                    '- Sua escolha sobre cookies: até você alterá-la ou limpar os dados do navegador.',
                    '- E-mails: apenas pelo tempo necessário para responder e registrar a conversa.',
                ],
            },
            {
                h: 'Transferências internacionais',
                body: [
                    'O Google e a Cloudflare podem tratar dados em países diferentes do seu, incluindo os Estados Unidos. Quando exigido, essas transferências contam com salvaguardas adequadas, como cláusulas contratuais padrão ou um marco de adequação. Você pode perguntar sobre elas em {email}.',
                ],
            },
            {
                h: 'Seus direitos',
                body: [
                    'Dependendo de onde você mora (por exemplo, nos termos da LGPD, do GDPR da UE e do Reino Unido, da Lei de Proteção de Dados Pessoais da Indonésia ou da Lei nº 29.733 do Peru), você pode ter direito de confirmar se tratamos seus dados, de acessá-los, corrigi-los, eliminá-los, limitar ou se opor ao tratamento, à portabilidade, de ser informado de que pode negar o consentimento e das consequências disso, de revogar o consentimento a qualquer momento e de reclamar à autoridade de proteção de dados (no Brasil, a ANPD; no Peru, a Autoridade Nacional de Proteção de Dados Pessoais do Ministério da Justiça e Direitos Humanos). Como os dados de análise são pseudonimizados, talvez precisemos do identificador guardado no seu cookie _ga para localizá-los. Para exercer seus direitos, escreva para {email}; respondemos o quanto antes e sempre dentro do prazo legal aplicável a você (por exemplo, um mês no GDPR e de 8 a 20 dias no Peru, conforme o direito).',
                ],
            },
            {
                h: 'Crianças',
                body: [
                    'O Foldyo é uma ferramenta de uso geral e não é direcionado a crianças. Não coletamos intencionalmente dados pessoais de crianças.',
                ],
            },
            {
                h: 'Alterações nesta política',
                body: [
                    'Podemos atualizar esta política. A data da última atualização aparece no início desta página. Se uma alteração afetar o uso de cookies ou de análise, pediremos seu consentimento novamente quando a lei exigir.',
                ],
            },
            { h: 'Contato', body: ['Dúvidas sobre privacidade: {email}.'] },
        ],
    },

    id: {
        slug: 'kebijakan-privasi',
        name: 'Kebijakan Privasi',
        title: 'Kebijakan Privasi | Foldyo',
        description:
            'Cara Foldyo memperlakukan data Anda: file diproses di browser dan tidak pernah diunggah; analitik bersifat opsional dan hanya dengan persetujuan Anda.',
        h1: 'Kebijakan Privasi',
        sections: [
            {
                h: 'Siapa yang bertanggung jawab',
                body: [
                    'Foldyo (“kami”) dioperasikan oleh {operator}, beralamat di {address}. Anda dapat menghubungi kami di {email}.',
                    'Data pribadi yang dijelaskan dalam kebijakan ini termasuk dalam bank data pribadi “Pengguna situs web”, yang terdaftar di Registro Nacional de Protección de Datos Personales Peru dengan kode PN-2026-374.',
                ],
            },
            {
                h: 'Ringkasan',
                body: [
                    '- File Anda diproses di perangkat Anda sendiri. File tidak pernah diunggah kepada kami atau ke server mana pun.',
                    '- Anda tidak memerlukan akun, dan alat-alatnya tidak meminta data pribadi.',
                    '- Kami menggunakan Google Analytics untuk memahami cara situs digunakan, tetapi hanya untuk pengunjung yang berada di luar Wilayah Ekonomi Eropa (EEA), Inggris Raya, Swiss, Gibraltar, Jersey, Guernsey, dan Isle of Man (bersama-sama disebut “wilayah Eropa”), dan hanya jika mereka menyetujuinya di banner cookie. Jika Anda berada di wilayah Eropa, atau jika Anda menolak, tidak ada yang dimuat dari Google dan tidak ada cookie analitik yang dipasang. Alat-alatnya bekerja sama saja pada kedua kasus.',
                ],
            },
            {
                h: 'File Anda',
                body: [
                    'Saat Anda menggunakan alat, browser membaca file yang Anda pilih dan memprosesnya secara lokal dengan JavaScript. Kami tidak pernah menerima, menyimpan, menyalin, atau memiliki akses ke file tersebut maupun hasilnya. Selama Anda bekerja, file berada di memori perangkat Anda dan dibuang saat Anda menutup atau memuat ulang halaman. File yang Anda unduh disimpan oleh browser di perangkat Anda, di bawah kendali Anda.',
                    'Anda dapat memeriksanya sendiri: buka alat pengembang browser, masuk ke tab Network, lalu proses sebuah file. Tidak ada data file yang dikirim.',
                ],
            },
            {
                h: 'Data yang kami proses',
                body: [
                    '- Data teknis saat Anda mengunjungi situs (misalnya alamat IP, jenis browser, halaman yang diminta, tanggal dan waktu). Data ini diproses oleh penyedia hosting kami dalam log server agar situs dapat disajikan, tetap aman, dan terlindungi dari penyalahgunaan. Kami tidak menggunakannya untuk mengidentifikasi Anda.',
                    '- Perkiraan negara Anda (misalnya “PE”), yang diperoleh penyedia hosting kami dari alamat IP Anda saat halaman dimuat. Kami hanya menggunakannya untuk memutuskan apakah akan menawarkan analitik, dan tidak menyimpannya.',
                    '- Data analitik, hanya jika Anda setuju: pengenal pseudonim yang disimpan di cookie, halaman yang dilihat, perkiraan lokasi dari alamat IP Anda, jenis perangkat dan browser, halaman perujuk, serta kejadian seperti menyelesaikan sebuah alat (alat mana dan berapa file). Kami tidak pernah mengirim nama atau isi file.',
                    '- Pesan yang Anda kirim kepada kami (misalnya lewat email). Kami hanya menggunakannya untuk membalas Anda.',
                    '- Pilihan cookie Anda, disimpan di browser Anda (lihat di bawah).',
                    'Kami tidak mengumpulkan nama, alamat email, data pembayaran, atau informasi akun melalui alat-alatnya.',
                ],
            },
            {
                h: 'Cookie dan penyimpanan lokal',
                body: [
                    'Untuk pengunjung di luar wilayah Eropa, berikut semua yang dapat disimpan situs di perangkat Anda:',
                    '- foldyo_consent (penyimpanan lokal, milik kami): mencatat apakah Anda menerima atau menolak analitik agar kami tidak bertanya lagi. Tidak berisi data pribadi. Diperlukan untuk menghormati pilihan Anda dan tersimpan sampai Anda mengubahnya atau menghapus data browser.',
                    '- _ga (cookie Google Analytics, hanya jika Anda setuju): membedakan pengguna. Kedaluwarsa setelah 2 tahun.',
                    '- _ga_<ID> (cookie Google Analytics, hanya jika Anda setuju): menyimpan status sesi. Kedaluwarsa setelah 2 tahun.',
                    'Kami tidak menggunakan cookie iklan, dan kami telah menonaktifkan sinyal Google serta personalisasi iklan di Google Analytics.',
                    'Anda dapat menerima atau menolak analitik di banner cookie dan mengubah pilihan kapan saja melalui tautan “Pengaturan cookie” di bagian bawah setiap halaman. Menarik persetujuan menghentikan analitik dan menghapus cookie analitik yang dipasang situs ini. Anda juga dapat menghapus cookie di pengaturan browser. Menolak tidak membatasi akses Anda ke situs maupun alat-alatnya. Pengunjung di wilayah Eropa tidak melihat banner cookie dan tidak ada yang dari daftar ini disimpan untuk mereka.',
                ],
            },
            {
                h: 'Penyedia layanan',
                body: [
                    '- Hosting dan pengiriman konten: Cloudflare, Inc., yang memproses data teknis atas nama kami untuk menayangkan halaman.',
                    '- Email: Cloudflare (menerima pesan yang dikirim ke {email} dan meneruskannya) dan Google (Gmail, kotak surat tempat kami membacanya).',
                    '- Google (Google Analytics): memproses data analitik atas nama kami, hanya jika Anda setuju. Kebijakan privasi Google berlaku untuk penanganan data tersebut oleh Google.',
                    'Kami tidak menjual data pribadi dan tidak membagikannya untuk tujuan iklan.',
                ],
            },
            {
                h: 'Dasar hukum pemrosesan',
                body: [
                    '- Analitik dan cookie yang digunakannya: persetujuan Anda, sebagaimana diwajibkan oleh undang-undang pelindungan data yang berlaku bagi Anda (misalnya UU Pelindungan Data Pribadi Indonesia, LGPD Brasil, atau UU No. 29733 Peru). Anda dapat menariknya kapan saja tanpa memengaruhi pemrosesan sebelumnya.',
                    '- Log server dan keamanan situs: kepentingan sah kami untuk mengoperasikan dan melindungi situs (Pasal 6(1)(f) GDPR).',
                    '- Pesan yang Anda kirim: kepentingan sah kami untuk menanggapi permintaan Anda.',
                    '- Mengingat pilihan cookie Anda: sangat diperlukan untuk menghormati pilihan tersebut.',
                    'Kami tidak menawarkan analitik kepada pengunjung yang berada di wilayah Eropa. Memberikan data analitik bersifat opsional: Anda dapat menggunakan semua alat tanpa menyetujuinya. Kami tidak membuat keputusan otomatis tentang Anda dan tidak melakukan pembuatan profil.',
                ],
            },
            {
                h: 'Berapa lama data disimpan',
                body: [
                    '- Log server: disimpan oleh Cloudflare selama jangka waktu yang ditetapkan kebijakan mereka sendiri.',
                    '- Google Analytics: data tingkat kejadian dan tingkat pengguna disimpan selama 2 bulan; statistik agregat, yang tidak mengidentifikasi Anda, dapat disimpan lebih lama. Cookie analitik bertahan hingga 2 tahun kecuali Anda menghapusnya atau menarik persetujuan.',
                    '- Pilihan cookie Anda: sampai Anda mengubahnya atau menghapus data browser.',
                    '- Email: hanya selama diperlukan untuk menjawab Anda dan mencatat percakapan.',
                ],
            },
            {
                h: 'Transfer internasional',
                body: [
                    'Google dan Cloudflare dapat memproses data di negara selain negara Anda, termasuk Amerika Serikat. Bila diwajibkan, transfer tersebut didasarkan pada perlindungan yang memadai, seperti klausul kontrak standar atau kerangka kecukupan. Anda dapat menanyakannya kepada kami di {email}.',
                ],
            },
            {
                h: 'Hak Anda',
                body: [
                    'Tergantung tempat tinggal Anda (misalnya berdasarkan GDPR UE/Inggris, UU Pelindungan Data Pribadi Indonesia (UU No. 27 Tahun 2022), LGPD Brasil, atau UU No. 29733 Peru), Anda dapat memiliki hak untuk memastikan apakah kami memproses data Anda, mengaksesnya, memperbaikinya, menghapusnya, membatasi atau menolak pemrosesannya, portabilitas data, diberi tahu bahwa Anda dapat menolak memberikan persetujuan beserta akibatnya, menarik persetujuan kapan saja, serta mengajukan keluhan kepada otoritas pelindungan data (di Peru, Otoritas Nasional Pelindungan Data Pribadi pada Kementerian Kehakiman dan Hak Asasi Manusia; di Brasil, ANPD). Karena data analitik bersifat pseudonim, kami mungkin memerlukan pengenal yang tersimpan di cookie _ga Anda untuk menemukannya. Untuk menggunakan hak Anda, tulis ke {email}; kami membalas secepat mungkin dan selalu dalam batas waktu hukum yang berlaku bagi Anda (misalnya satu bulan menurut GDPR dan 8 sampai 20 hari di Peru tergantung haknya).',
                ],
            },
            {
                h: 'Anak-anak',
                body: [
                    'Foldyo adalah alat serbaguna dan tidak ditujukan bagi anak-anak. Kami tidak dengan sengaja mengumpulkan data pribadi anak-anak.',
                ],
            },
            {
                h: 'Perubahan kebijakan ini',
                body: [
                    'Kami dapat memperbarui kebijakan ini. Tanggal pembaruan terakhir tercantum di bagian atas halaman ini. Jika perubahan memengaruhi penggunaan cookie atau analitik, kami akan meminta persetujuan Anda lagi bila hukum mewajibkan.',
                ],
            },
            { h: 'Kontak', body: ['Pertanyaan tentang privasi: {email}.'] },
        ],
    },
};
