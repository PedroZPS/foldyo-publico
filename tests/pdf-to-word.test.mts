// Pruebas del motor PDF → Word (sin navegador; pdf.js "legacy" en Node). Ejecutar con: npm test
import { PDFDocument, StandardFonts, degrees, rgb, setCharacterSpacing } from 'pdf-lib';
import sharp, { type PngOptions } from 'sharp';
import { unzipSync, strFromU8 } from 'fflate';
import { createPdfToWord, wordFont, classifyFont, isGarbled } from '../src/tools/pdf-to-word/engine.ts';
import { nodePlatform } from './helpers/node-platform.mts';
import { check } from './helpers/check.mts';

const libs = async () => ({ pdfjs: await import('pdfjs-dist/legacy/build/pdf.mjs'), docx: await import('docx') });
const runPlain = createPdfToWord(libs, { encodeImage: nodePlatform.encodeImage }); // sin OCR
const runOcr = createPdfToWord(libs, nodePlatform); // con OCR real (datos locales)

const ab = (b: Uint8Array) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
async function convert(bytes: Uint8Array, name = 'doc.pdf', run = runPlain, options: Record<string, string> = {}) {
    const [out] = await run([{ name, type: 'application/pdf', buffer: ab(bytes) }], options, () => {});
    const zip = unzipSync(new Uint8Array(out.buffer));
    const media = Object.keys(zip).filter((k) => k.startsWith('word/media/') && !k.endsWith('/'));
    const xml = strFromU8(zip['word/document.xml']);
    // Texto real de cada párrafo: se concatenan los <w:t> sin separadores añadidos
    const paras = xml.split('</w:p>').map((p) => [...p.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(''));
    const text = paras.join(' ');
    const part = (re: RegExp) =>
        Object.keys(zip)
            .filter((k) => re.test(k))
            .map((k) => strFromU8(zip[k]))
            .join('\n');
    const hf = (xml0: string) => [...xml0.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join(' ');
    return {
        out,
        xml,
        text,
        paras,
        media,
        headers: part(/^word\/header\d+\.xml$/),
        footers: part(/^word\/footer\d+\.xml$/),
        headerText: hf(part(/^word\/header\d+\.xml$/)),
        footerText: hf(part(/^word\/footer\d+\.xml$/)),
    };
}
const count = (s: string, re: RegExp) => (s.match(re) || []).length;

async function fonts(d: PDFDocument) {
    return {
        f: await d.embedFont(StandardFonts.Helvetica),
        b: await d.embedFont(StandardFonts.HelveticaBold),
        i: await d.embedFont(StandardFonts.TimesRomanItalic),
    };
}

// 1) Documento limpio: título, párrafo en 2 líneas, subtítulos, viñetas, tabla
{
    const d = await PDFDocument.create();
    const { f, b } = await fonts(d);
    const p = d.addPage([595, 842]);
    let y = 780;
    const line = (t: string, size = 11, font = f, x = 50) => {
        p.drawText(t, { x, y, size, font });
        y -= size * 1.5;
    };
    line('Informe de ejemplo', 24, b);
    y -= 10;
    line('Este es el primer parrafo del documento. Contiene varias lineas de texto');
    line('que deben unirse en un solo parrafo dentro del archivo de Word.');
    y -= 10;
    line('Resumen de puntos', 15, b);
    line('- Primer punto de la lista', 11, f, 60);
    line('- Segundo punto de la lista', 11, f, 60);
    y -= 10;
    line('Ventas por trimestre', 15, b);
    for (const r of [
        ['Trimestre', 'Ventas', 'Variacion'],
        ['T1', '1200', '5%'],
        ['T2', '1500', '25%'],
        ['T3', '1100', '-27%'],
    ]) {
        line(r[0], 11, f, 50);
        y += 16.5;
        line(r[1], 11, f, 250);
        y += 16.5;
        line(r[2], 11, f, 400);
    }
    const r = await convert(await d.save(), 'informe.pdf');
    check('[limpio] nombre .docx', r.out.name, 'informe.docx');
    check('[limpio] 1 título (Heading1)', count(r.xml, /w:val="Heading1"/g), 1);
    check('[limpio] 2 subtítulos (Heading2)', count(r.xml, /w:val="Heading2"/g), 2);
    check('[limpio] 1 tabla de 4 filas', [count(r.xml, /<w:tbl>/g), count(r.xml, /<w:tr>/g)], [1, 4]);
    check('[limpio] 2 viñetas reales', count(r.xml, /<w:numPr>/g), 2);
    check(
        '[limpio] párrafo de 2 líneas unido',
        r.paras.some((p) => p.includes('primer parrafo') && p.includes('un solo parrafo')),
        true,
    );
    check(
        '[limpio] el texto de la viñeta no conserva el guion',
        r.text.includes('Primer punto de la lista') && !r.text.includes('- Primer punto'),
        true,
    );
    check(
        '[limpio] datos de la tabla conservados',
        ['Trimestre', '1500', '-27%', '25%'].every((s) => r.text.includes(s)),
        true,
    );
}

// 2) Varias páginas con cabecera, pie y números de página repetidos
{
    const d = await PDFDocument.create();
    const { f } = await fonts(d);
    for (let n = 1; n <= 4; n++) {
        const p = d.addPage([595, 842]);
        p.drawText('Informe confidencial', { x: 50, y: 815, size: 10, font: f });
        p.drawText(`Pagina ${n}`, { x: 270, y: 25, size: 10, font: f });
        p.drawText(`Contenido de la pagina numero ${n} con texto suficiente para el analisis.`, { x: 50, y: 700, size: 11, font: f });
    }
    const r = await convert(await d.save());
    check('[multipágina] la cabecera repetida no está en el cuerpo', r.text.includes('Informe confidencial'), false);
    check('[multipágina] la cabecera va a la cabecera de Word', r.headerText.includes('Informe confidencial'), true);
    check('[multipágina] el número de página no está en el cuerpo', /Pagina \d/.test(r.text), false);
    check(
        '[multipágina] el pie conserva "Pagina" y el número es un campo de Word',
        [r.footerText.includes('Pagina'), /<w:instrText[^>]*>\s*PAGE\s*<\/w:instrText>|w:fldSimple[^>]*PAGE/.test(r.footers)],
        [true, true],
    );
    check('[multipágina] solo se define una vez (las demás secciones la heredan)', count(r.xml, /<w:headerReference/g), 1);
    check(
        '[multipágina] contenido de las 4 páginas conservado',
        [1, 2, 3, 4].every((n) => r.text.includes(`numero ${n} `)),
        true,
    );
    check('[multipágina] una sección por página', count(r.xml, /<w:sectPr/g), 4);
    check('[multipágina] tamaño de página A4 conservado (11906 x 16838 twips aprox.)', /w:w="119\d\d" w:h="168\d\d"/.test(r.xml), true);
}

// 2a) Una fecha fija en la cabecera ("1/24/11") no es un número de página aunque su "1" coincida con la página 1
{
    const d = await PDFDocument.create();
    const { f } = await fonts(d);
    for (let n = 1; n <= 3; n++) {
        const p = d.addPage([595, 842]);
        p.drawText('Physics 122    1/24/11', { x: 50, y: 815, size: 10, font: f });
        p.drawText(`Contenido de la pagina numero ${n} con texto suficiente para el analisis.`, { x: 50, y: 700, size: 11, font: f });
        p.drawText(`${n}`, { x: 290, y: 25, size: 10, font: f });
    }
    const r = await convert(await d.save());
    check('[fecha] la fecha de la cabecera queda como texto', [r.headerText.includes('1/24/11'), /PAGE/.test(r.headers)], [true, false]);
    check('[fecha] el número del pie sí es campo de página', /PAGE/.test(r.footers), true);
}

// 2b) Color del texto y fondo de celda/párrafo
{
    const d = await PDFDocument.create();
    const { f, b } = await fonts(d);
    const p = d.addPage([595, 842]);
    p.drawRectangle({ x: 50, y: 640, width: 495, height: 24, color: rgb(0.1, 0.2, 0.6) });
    p.drawText('Cabecera sobre fondo azul', { x: 56, y: 647, size: 12, font: b, color: rgb(1, 1, 1) });
    p.drawText('Texto rojo de aviso importante para el lector', { x: 50, y: 600, size: 11, font: f, color: rgb(0.8, 0, 0) });
    p.drawText('Texto normal en negro del documento de prueba', { x: 50, y: 580, size: 11, font: f });
    p.drawText('Texto blanco sobre papel blanco no debe quedar invisible', { x: 50, y: 560, size: 11, font: f, color: rgb(1, 1, 1) });
    const r = await convert(await d.save());
    check('[color] el texto rojo conserva su color', /w:color w:val="CC0000"/.test(r.xml), true);
    check('[color] el texto blanco sobre fondo azul se conserva blanco', /w:color w:val="FFFFFF"/.test(r.xml), true);
    check('[color] el fondo azul pasa al párrafo', /w:shd [^>]*w:fill="1A3399"/.test(r.xml), true);
    const white = r.xml.split('</w:p>').find((x) => x.includes('papel blanco')) ?? '';
    check('[color] el blanco sobre papel blanco se descarta', /w:color w:val="FFFFFF"/.test(white), false);
    const black = r.xml.split('</w:p>').find((x) => x.includes('Texto normal')) ?? '';
    {
        // Etiqueta pequeña (blanco sobre negro) al principio de una línea larga: fondo de la palabra, no del párrafo entero
        const d2 = await PDFDocument.create();
        const f2 = await fonts(d2);
        const p2 = d2.addPage([595, 842]);
        p2.drawRectangle({ x: 50, y: 497, width: 40, height: 10, color: rgb(0, 0, 0) });
        p2.drawText('AVISO', { x: 53, y: 499, size: 7, font: f2.b, color: rgb(1, 1, 1) });
        p2.drawText('Texto largo que sigue a la etiqueta y no debe quedar sobre fondo negro en el documento.', {
            x: 96,
            y: 499,
            size: 10,
            font: f2.f,
        });
        const r2 = await convert(await d2.save());
        const para = r2.xml.split('</w:p>').find((x) => x.includes('AVISO')) ?? '';
        const pPr = para.split('<w:r>')[0];
        check(
            '[color] etiqueta pequeña: sin fondo de párrafo, con fondo en la palabra',
            [
                /w:fill="000000"/.test(pPr),
                /<w:rPr>(?:(?!<\/w:rPr>).)*w:fill="000000"(?:(?!<\/w:rPr>).)*<\/w:rPr><w:t[^>]*>AVISO/s.test(para),
            ],
            [false, true],
        );
    }
    check('[color] el negro no añade color', /w:color w:val="(?!000000)/.test(black), false);
}

// 2c) Filetes (cabecera, pie y separador del cuerpo) y espacio real entre párrafos
{
    const d = await PDFDocument.create();
    const { f, b } = await fonts(d);
    for (let n = 1; n <= 3; n++) {
        const p = d.addPage([595, 842]);
        p.drawText('Boletin oficial', { x: 50, y: 810, size: 10, font: f });
        p.drawLine({ start: { x: 50, y: 800 }, end: { x: 545, y: 800 }, thickness: 1, color: rgb(0, 0.27, 0.48) });
        p.drawLine({ start: { x: 50, y: 40 }, end: { x: 545, y: 40 }, thickness: 1, color: rgb(0, 0.27, 0.48) });
        p.drawText(`Pagina ${n}`, { x: 270, y: 25, size: 10, font: f });
        p.drawText('Primer parrafo del cuerpo del documento.', { x: 50, y: 700, size: 11, font: f });
        p.drawText('Segundo parrafo mucho mas abajo del primero.', { x: 50, y: 600, size: 11, font: f });
        p.drawText('Seccion despues del filete', { x: 50, y: 500, size: 12, font: b });
        p.drawLine({ start: { x: 50, y: 520 }, end: { x: 300, y: 520 }, thickness: 0.5, color: rgb(0, 0, 0) });
    }
    const r = await convert(await d.save());
    check(
        '[filete] la cabecera lleva su borde inferior con el color del PDF',
        /<w:pBdr>[\s\S]*<w:bottom [^>]*w:color="00457A"/i.test(r.headers),
        true,
    );
    check('[filete] el pie lleva su borde superior', /<w:pBdr>[\s\S]*<w:top /.test(r.footers), true);
    check('[filete] el separador del cuerpo es un párrafo con borde', /<w:pBdr>[\s\S]*<w:bottom /.test(r.xml), true);
    const sp = [...r.xml.matchAll(/<w:spacing [^>]*w:before="(\d+)"/g)].map((m) => +m[1]);
    check(
        '[espacio] el hueco de 100 pt entre párrafos se conserva (> 1000 twips)',
        sp.some((v) => v > 1000),
        true,
    );
}

// 2d) Fuente real y cabecera de la primera hoja
{
    check(
        '[fuente] subconjunto + estilo → fuente de Word',
        [
            wordFont('ABCDEF+Calibri-Bold'),
            wordFont('Carlito'),
            wordFont('TimesNewRomanPS-BoldMT'),
            wordFont('ArialNarrow'),
            wordFont('Helvetica-Oblique'),
        ],
        ['Calibri', 'Calibri', 'Times New Roman', 'Arial Narrow', 'Arial'],
    );
    check(
        '[fuente] sufijos abreviados de Adobe (Blk, BdOu, BdIt, Cn)',
        [
            classifyFont('KFHEUY+HelveticaNeueLTStd-Blk').bold,
            classifyFont('HelveticaNeueLTStd-BdOu').bold,
            classifyFont('HelveticaNeueLTStd-BdIt').italic,
            classifyFont('HelveticaNeueLTStd-Roman').bold,
            wordFont('NMVWKS+HelveticaNeueLTStd-BlkCn'),
            wordFont('HelveticaNeueLTStd-Roman'),
        ],
        [true, true, true, false, 'Arial Narrow', 'Arial'],
    );
    check(
        '[ilegible] símbolos sueltos sí, texto normal e índice de puntos no',
        [
            isGarbled('-./01(<=*><%&+'.repeat(20)),
            isGarbled('\u0003\u0011\u0012'.repeat(150) + 'System Features'),
            isGarbled('Texto normal de un documento con palabras. '.repeat(10)),
            isGarbled('TÍTULO I . . . . . . . . . . . . 4 '.repeat(12)),
        ],
        [true, true, false, false],
    );
    check(
        '[fuente] una fuente desconocida no inventa nombre',
        [wordFont('XYZUnknown-Regular'), wordFont(undefined)],
        [undefined, undefined],
    );
    const d = await PDFDocument.create();
    const { f, b } = await fonts(d);
    const ink = rgb(0, 0.27, 0.48);
    for (let n = 1; n <= 3; n++) {
        const p = d.addPage([595, 842]);
        if (n === 1) {
            p.drawText('PORTADA DEL DOCUMENTO', { x: 150, y: 790, size: 14, font: b, color: ink });
            p.drawLine({ start: { x: 50, y: 770 }, end: { x: 545, y: 770 }, thickness: 1, color: ink });
        } else {
            p.drawText('Cabecera interior', { x: 50, y: 815, size: 10, font: f, color: ink });
            p.drawLine({ start: { x: 50, y: 800 }, end: { x: 545, y: 800 }, thickness: 1, color: ink });
        }
        p.drawText(`Texto del cuerpo de la pagina ${n} con contenido suficiente para el analisis.`, { x: 50, y: 650, size: 11, font: f });
    }
    const r = await convert(await d.save());
    check(
        '[portada] el bloque sobre el filete va a la cabecera de la primera página',
        [r.headerText.includes('PORTADA'), r.text.includes('PORTADA')],
        [true, false],
    );
    check(
        '[portada] la cabecera interior sigue en el resto y la portada tiene su propia cabecera',
        [r.headerText.includes('Cabecera interior'), /<w:titlePg\/?>/.test(r.xml)],
        [true, true],
    );
    check(
        '[portada] el cuerpo conserva las 3 páginas',
        [1, 2, 3].every((n) => r.text.includes(`pagina ${n} `)),
        true,
    );
    check('[fuente] Helvetica sale como Arial', /w:ascii="Arial"/.test(r.xml), true);
}

// 2e) Modo "mismas líneas": cada línea termina con un salto manual y el guion de partición se conserva
{
    const d = await PDFDocument.create();
    const { f } = await fonts(d);
    const p = d.addPage([595, 842]);
    const ls = [
        'Primera linea de un parrafo largo que sigue en la siguiente y tiene una pala-',
        'bra partida con guion al final de la linea anterior y continua aqui mismo',
        'hasta terminar.',
    ];
    ls.forEach((t, i) => p.drawText(t, { x: 50, y: 700 - i * 14, size: 11, font: f }));
    const flow = await convert(await d.save());
    const exact = await convert(await d.save(), 'doc.pdf', runPlain, { layout: 'exact' });
    check(
        '[líneas] fluido: un párrafo sin saltos y la palabra unida',
        [count(flow.xml, /<w:br\/>/g), flow.text.includes('palabra')],
        [0, true],
    );
    check(
        '[líneas] exacto: un salto por línea y el guion conservado',
        [count(exact.xml, /<w:br\/>/g), exact.text.includes('pala-bra')],
        [2, true],
    );
}

// 2f) Página con recuadros (formulario): en modo "mismas líneas" va en marcos con posición absoluta; en modo fluido no
{
    const d = await PDFDocument.create();
    const { f } = await fonts(d);
    const p = d.addPage([595, 842]);
    for (let r = 0; r < 4; r++)
        for (let c = 0; c < 4; c++) {
            p.drawRectangle({ x: 50 + c * 120, y: 600 - r * 30, width: 120, height: 30, borderWidth: 0.5, borderColor: rgb(0, 0, 0) });
            p.drawText(`Casilla ${r}-${c}`, { x: 54 + c * 120, y: 610 - r * 30, size: 9, font: f });
        }
    p.drawRectangle({ x: 410, y: 400, width: 60, height: 80, color: rgb(0.75, 0.75, 0.75) });
    const flow = await convert(await d.save());
    const exact = await convert(await d.save(), 'doc.pdf', runPlain, { layout: 'exact' });
    check('[marcos] fluido: sin marcos', count(flow.xml, /<w:framePr/g), 0);
    const framed = exact.xml.split('</w:p>').filter((x) => x.includes('<w:framePr'));
    check(
        '[marcos] exacto: cada texto en un marco anclado a la página',
        [
            framed.filter((x) => /Casilla \d-\d/.test(x)).length,
            /w:hAnchor="page"[^>]*w:vAnchor="page"|w:vAnchor="page"[^>]*w:hAnchor="page"/.test(framed[0] ?? ''),
        ],
        [16, true],
    );
    check(
        '[marcos] exacto: bordes de las casillas y fondo gris en marcos',
        [framed.filter((x) => /<w:pBdr>/.test(x)).length >= 20, framed.some((x) => /w:fill="BFBFBF"/.test(x))],
        [true, true],
    );
}

// 3) Negrita y cursiva dentro de una línea
{
    const d = await PDFDocument.create();
    const { f, b, i } = await fonts(d);
    const p = d.addPage([595, 842]);
    p.drawText('Texto normal y mas texto de relleno para tener cuerpo suficiente en el documento de prueba.', {
        x: 50,
        y: 700,
        size: 11,
        font: f,
    });
    p.drawText('Normal ', { x: 50, y: 660, size: 11, font: f });
    p.drawText('Negrita', { x: 90, y: 660, size: 11, font: b });
    p.drawText(' Cursiva', { x: 140, y: 660, size: 11, font: i });
    const r = await convert(await d.save());
    check('[estilos] hay negrita', r.xml.includes('<w:b/>') || r.xml.includes('<w:b '), true);
    check('[estilos] hay cursiva', r.xml.includes('<w:i/>') || r.xml.includes('<w:i '), true);
    check(
        '[estilos] texto conservado',
        ['Negrita', 'Cursiva'].every((s) => r.text.includes(s)),
        true,
    );
}

// 4) Título centrado
{
    const d = await PDFDocument.create();
    const { f, b } = await fonts(d);
    const p = d.addPage([595, 842]);
    const t = 'Titulo centrado';
    const w = b.widthOfTextAtSize(t, 22);
    p.drawText(t, { x: 297.5 - w / 2, y: 780, size: 22, font: b });
    for (let k = 0; k < 4; k++)
        p.drawText('Linea de cuerpo numero ' + k + ' con texto de relleno para fijar el tamaño base.', {
            x: 50,
            y: 700 - k * 16,
            size: 11,
            font: f,
        });
    const r = await convert(await d.save());
    check('[centrado] el título lleva alineación centrada', r.xml.includes('w:val="center"'), true);
}

// 5) Palabra partida con guion al final de línea, y dos párrafos separados
{
    const d = await PDFDocument.create();
    const { f } = await fonts(d);
    const p = d.addPage([595, 842]);
    p.drawText('Esta es una explica-', { x: 50, y: 760, size: 11, font: f });
    p.drawText('cion de prueba que continua en la linea siguiente del parrafo.', { x: 50, y: 745, size: 11, font: f });
    p.drawText('Este es el segundo parrafo, separado por un espacio vertical grande.', { x: 50, y: 700, size: 11, font: f });
    const r = await convert(await d.save());
    check('[guion] palabra reconstruida sin guion', r.text.includes('explicacion de prueba'), true);
    const a = r.paras.findIndex((x) => x.includes('explicacion')),
        bI = r.paras.findIndex((x) => x.includes('segundo parrafo'));
    check('[párrafos] el espacio vertical grande crea otro párrafo', a >= 0 && bI >= 0 && a !== bI, true);
}

// 5b) Guion de palabra compuesta partida: se conserva; el de partición tipográfica se quita
{
    const d = await PDFDocument.create();
    const { f } = await fonts(d);
    const p = d.addPage([595, 842]);
    p.drawText('Resultados para la tarea English-', { x: 50, y: 760, size: 11, font: f });
    p.drawText('to-German de traduccion y mas texto en el parrafo.', { x: 50, y: 745, size: 11, font: f });
    p.drawText('Los modelos recurrent-', { x: 50, y: 700, size: 11, font: f });
    p.drawText('mente evaluados usan sequence-', { x: 50, y: 685, size: 11, font: f });
    p.drawText('aligned como se indica en otra parte: sequence-aligned.', { x: 50, y: 670, size: 11, font: f });
    const r = await convert(await d.save());
    check('[guion compuesto] "English-to-German" conserva el guion', r.text.includes('English-to-German'), true);
    check(
        '[guion compuesto] compuesta vista en otra parte del documento conserva el guion',
        r.text.includes('sequence-aligned como'),
        true,
    );
    check('[guion compuesto] partición tipográfica se une', r.text.includes('recurrentmente'), true);
}

// 5c) Sello vertical en el margen (arXiv): no debe colarse en el texto
{
    const d = await PDFDocument.create();
    const { f } = await fonts(d);
    const p = d.addPage([595, 842]);
    p.drawText('Primera linea del resumen con texto suficiente para el analisis del documento.', { x: 72, y: 700, size: 11, font: f });
    p.drawText('arXiv:1706.03762v7 [cs.CL] 2 Aug 2023', { x: 20, y: 300, size: 20, font: f, rotate: degrees(90) });
    p.drawText('Segunda linea del resumen que sigue a la primera sin interrupciones.', { x: 72, y: 685, size: 11, font: f });
    p.drawText('Texto girado dentro del cuerpo se conserva.', { x: 300, y: 400, size: 11, font: f, rotate: degrees(90) });
    const r = await convert(await d.save());
    check('[sello] el sello vertical del margen se elimina', r.text.includes('arXiv'), false);
    check('[sello] el texto horizontal se conserva', r.text.includes('Primera linea') && r.text.includes('Segunda linea'), true);
    check('[sello] el texto girado fuera del margen se conserva', r.text.includes('Texto girado dentro del cuerpo'), true);
}

// 5d) Título numerado en otra fuente, cuerpo justificado, superíndice en su línea y flujo continuo entre páginas
{
    const d = await PDFDocument.create();
    const { f, b } = await fonts(d);
    const words = 'texto de ejemplo para el cuerpo del parrafo que debe quedar justificado en el documento';
    const mkPage = (withHeading: boolean) => {
        const p = d.addPage([595, 842]);
        let y = 780;
        if (withHeading) {
            p.drawText('2.1 Metodos', { x: 72, y, size: 11, font: b });
            y -= 24;
        }
        // 12 líneas de cuerpo llenas hasta la misma x derecha
        for (let i = 0; i < 12; i++) {
            const txt = `${words} ${i}`;
            const w = f.widthOfTextAtSize(txt, 11);
            // pdf-lib no tiene characterSpacing en drawText: se fija el espaciado (Tc) con un operador
            p.pushOperators(setCharacterSpacing((451 - 72 - w) / (txt.length - 1)));
            p.drawText(txt, { x: 72, y, size: 11, font: f });
            p.pushOperators(setCharacterSpacing(0));
            y -= 14;
        }
        p.drawText('Autor', { x: 72, y: y - 20, size: 11, font: f });
        p.drawText('*', { x: 105, y: y - 15, size: 7, font: f });
        // el pie de página queda cerca del fondo: página "llena"
        for (let k = 0, yy = 400; k < 8; k++, yy -= 14) p.drawText(`relleno ${k} ${words}`, { x: 72, y: yy, size: 11, font: f });
        for (let k = 0, yy = 250; k < 12; k++, yy -= 14) p.drawText(`mas ${k} ${words}`, { x: 72, y: yy, size: 11, font: f });
        p.drawText('ultima linea de la pagina', { x: 72, y: 60, size: 11, font: f });
    };
    mkPage(true);
    mkPage(false);
    const r = await convert(await d.save());
    check(
        '[título numerado] "2.1 Metodos" es Heading3',
        /w:val="Heading3"/.test(r.xml) && r.paras.some((x) => x.startsWith('2.1 Metodos')),
        true,
    );
    check('[justificado] hay párrafos justificados', r.xml.includes('w:val="both"'), true);
    check(
        '[superíndice] el asterisco queda en la línea de "Autor"',
        r.paras.some((x) => x.includes('Autor') && x.includes('*')),
        true,
    );
    check(
        '[flujo] la 2ª página continúa sin salto forzado',
        [count(r.xml, /<w:type w:val="continuous"/g), count(r.xml, /<w:sectPr/g)],
        [1, 2],
    );
}

// 5e) Caracteres de control en el PDF no deben invalidar el XML del .docx
{
    const d = await PDFDocument.create();
    const { f } = await fonts(d);
    const p = d.addPage([595, 842]);
    p.drawText('Linea con texto normal y suficiente para el analisis del documento de prueba.', { x: 72, y: 700, size: 11, font: f });
    p.drawText('Otra linea de prueba para el documento.', { x: 72, y: 680, size: 11, font: f });
    const r = await convert(await d.save());
    check('[xml] sin caracteres de control en document.xml', /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(r.xml), false);
    const { xmlSafe } = await import('../src/tools/pdf-to-word/engine.ts');
    check('[xml] xmlSafe quita controles y sustitutos sueltos, conserva emojis', xmlSafe('a\u0008b\u0001c\uD83Dd😀'), 'abcd😀');
}

// 5f) Dos columnas: se lee la izquierda completa y luego la derecha; un título de ancho completo queda arriba
{
    const d = await PDFDocument.create();
    const { f } = await fonts(d);
    const p = d.addPage([595, 842]);
    p.drawText('Titulo de ancho completo sobre las dos columnas del documento de prueba aqui', { x: 72, y: 780, size: 11, font: f });
    for (let i = 0; i < 20; i++) {
        p.drawText(`Izquierda linea ${String(i).padStart(2, '0')} con texto largo de columna`, {
            x: 72,
            y: 740 - i * 14,
            size: 10,
            font: f,
        });
        p.drawText(`Derecha linea ${String(i).padStart(2, '0')} con texto largo de columna`, {
            x: 320,
            y: 740 - i * 14,
            size: 10,
            font: f,
        });
    }
    const r = await convert(await d.save());
    const iL = r.text.indexOf('Izquierda linea 19'),
        iR = r.text.indexOf('Derecha linea 00'),
        iT = r.text.indexOf('Titulo de ancho');
    check('[columnas] el título de ancho completo va primero', iT >= 0 && iT < r.text.indexOf('Izquierda linea 00'), true);
    check('[columnas] la columna izquierda termina antes de empezar la derecha', iL >= 0 && iR > iL, true);
    check(
        '[columnas] secciones de Word: 1 columna para el título y 2 columnas para el texto',
        [/<w:cols [^>]*w:num="2"/.test(r.xml), count(r.xml, /<w:sectPr/g) >= 2],
        [true, true],
    );
    const rightStart = r.xml.split('</w:p>').find((x) => x.includes('Derecha linea 00')) ?? '';
    check(
        '[columnas] la columna derecha empieza con un salto de columna en su primer párrafo',
        /<w:br w:type="column"\/>/.test(rightStart),
        true,
    );
    const { detectGutter } = await import('../src/tools/pdf-to-word/engine.ts');
    const one = Array.from({ length: 40 }, (_, i) => ({
        s: 'x'.repeat(60),
        x: 72,
        y: 700 - i * 12,
        w: 450,
        size: 10,
        bold: false,
        italic: false,
        family: '',
        font: '',
    }));
    check('[columnas] una sola columna ancha no tiene calle', detectGutter(one as never, 595), null);
}

// 6) PDF escaneado (solo imagen, sin texto) → NO_TEXT
{
    const d = await PDFDocument.create();
    const jpg = await sharp(Buffer.alloc(200 * 200 * 3, 200), { raw: { width: 200, height: 200, channels: 3 } })
        .jpeg()
        .toBuffer();
    const img = await d.embedJpg(jpg);
    d.addPage([300, 300]).drawImage(img, { x: 0, y: 0, width: 300, height: 300 });
    let err = '';
    try {
        await convert(await d.save());
    } catch (e) {
        err = (e as Error).message;
    }
    check('[escaneado] sin texto → NO_TEXT', err, 'NO_TEXT');
}

// 7) Archivo que no es PDF
{
    let err = '';
    try {
        await convert(new TextEncoder().encode('no soy un pdf'));
    } catch (e) {
        err = (e as Error).name || 'error';
    }
    check('[inválido] lanza error', err.length > 0, true);
}

// 8) Imagen entre dos textos: se coloca en su sitio
{
    const d = await PDFDocument.create();
    const { f } = await fonts(d);
    const photo = await sharp(Buffer.alloc(600 * 400 * 3, 120), { raw: { width: 600, height: 400, channels: 3 } })
        .jpeg()
        .toBuffer();
    const img = await d.embedJpg(photo);
    const p = d.addPage([595, 842]);
    p.drawText('Antes de la imagen hay este texto de ejemplo para el documento.', { x: 50, y: 780, size: 11, font: f });
    p.drawImage(img, { x: 50, y: 520, width: 300, height: 200 });
    p.drawText('Despues de la imagen hay este otro texto de ejemplo del documento.', { x: 50, y: 480, size: 11, font: f });
    const r = await convert(await d.save());
    const iImg = r.xml.indexOf('<w:drawing'),
        iA = r.xml.indexOf('Antes de la imagen'),
        iB = r.xml.indexOf('Despues de la imagen');
    check('[imagen] hay 1 imagen en el documento (y el archivo en word/media)', [count(r.xml, /<w:drawing/g), r.media.length], [1, 1]);
    check('[imagen] queda entre los dos textos', iA >= 0 && iA < iImg && iImg < iB, true);
}

// 9) Logo repetido en la cabecera de todas las páginas: va a la cabecera de Word (una sola copia)
{
    const d = await PDFDocument.create();
    const { f } = await fonts(d);
    const logo = await d.embedPng(
        await sharp(Buffer.alloc(80 * 40 * 3, 60), { raw: { width: 80, height: 40, channels: 3 } })
            .png()
            .toBuffer(),
    );
    for (let n = 1; n <= 3; n++) {
        const p = d.addPage([595, 842]);
        p.drawImage(logo, { x: 50, y: 790, width: 80, height: 40 });
        p.drawText(`Contenido de la pagina ${n} con texto suficiente para que sea analizado.`, { x: 50, y: 600, size: 11, font: f });
    }
    const r = await convert(await d.save());
    check('[logo repetido] no está en el cuerpo', count(r.xml, /<w:drawing/g), 0);
    check('[logo repetido] está en la cabecera, una sola vez', [count(r.headers, /<w:drawing/g), r.media.length], [1, 1]);
}

// 10) Escaneo con capa de texto: no se duplica la imagen de fondo
{
    const d = await PDFDocument.create();
    const { f } = await fonts(d);
    const bg = await d.embedJpg(
        await sharp(Buffer.alloc(800 * 1130 * 3, 235), { raw: { width: 800, height: 1130, channels: 3 } })
            .jpeg()
            .toBuffer(),
    );
    const p = d.addPage([595, 842]);
    p.drawImage(bg, { x: 0, y: 0, width: 595, height: 842 });
    p.drawText('Este PDF escaneado ya trae su propia capa de texto reconocido.', { x: 50, y: 700, size: 11, font: f });
    const r = await convert(await d.save(), 'capa.pdf', runOcr);
    check(
        '[escaneo con capa de texto] texto usado y sin imagen duplicada',
        [r.text.includes('capa de texto'), count(r.xml, /<w:drawing/g), r.out.notice ?? null],
        [true, 0, null],
    );
}

// 11) Escaneo real: OCR (idioma español)
async function scanPage(oneBit = false) {
    const W = 1600,
        H = 2262;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="white"/>
<text x="120" y="220" font-size="84" font-weight="bold" font-family="sans-serif">Informe de ventas</text>
<text x="120" y="360" font-size="46" font-family="sans-serif">Este documento describe las ventas del trimestre.</text>
<text x="120" y="425" font-size="46" font-family="sans-serif">Los resultados fueron mejores de lo esperado.</text>
<text x="120" y="600" font-size="60" font-weight="bold" font-family="sans-serif">Conclusiones</text>
<text x="120" y="700" font-size="46" font-family="sans-serif">La empresa debe mantener la estrategia actual.</text></svg>`;
    const d = await PDFDocument.create();
    const img = oneBit
        ? await d.embedPng(
              await sharp(Buffer.from(svg))
                  .greyscale()
                  .threshold(140)
                  .png({ colours: 2, bitdepth: 1 } as PngOptions)
                  .toBuffer(),
          )
        : await d.embedJpg(await sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toBuffer());
    d.addPage([595, 842]).drawImage(img, { x: 0, y: 0, width: 595, height: 842 });
    return await d.save();
}
{
    const r = await convert(await scanPage(), 'escaneo.pdf', runOcr, { ocrLang: 'spa' });
    check('[OCR] aviso ocr-used', r.out.notice, 'ocr-used');
    check(
        '[OCR] texto reconocido',
        ['Informe de ventas', 'ventas del trimestre', 'mejores de lo esperado', 'Conclusiones', 'estrategia actual'].every((s) =>
            r.text.includes(s),
        ),
        true,
    );
    check('[OCR] el título grande sale como encabezado', count(r.xml, /w:val="Heading[123]"/g) >= 2, true);
    check(
        '[OCR] las dos líneas del párrafo se unen',
        r.paras.some((p) => p.includes('trimestre') && p.includes('esperado')),
        true,
    );
    check('[OCR] la imagen del escaneo no se duplica en el documento', count(r.xml, /<w:drawing/g), 0);
}
{
    const r = await convert(await scanPage(true), 'escaneo-bn.pdf', runOcr, { ocrLang: 'spa' });
    check(
        '[OCR blanco y negro 1 bit] texto reconocido',
        ['Informe de ventas', 'Conclusiones', 'estrategia actual'].every((s) => r.text.includes(s)),
        true,
    );
}
{
    let err = '';
    try {
        await convert(await scanPage(), 'sin-ocr.pdf', runPlain);
    } catch (e) {
        err = (e as Error).message;
    }
    check('[sin motor de OCR] el escaneo sigue dando NO_TEXT', err, 'NO_TEXT');
}
