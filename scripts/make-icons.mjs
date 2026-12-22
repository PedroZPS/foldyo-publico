// Genera los iconos del sitio desde el logo maestro (design/logo/*.svg) con sharp (incluido con Astro).
//   public/favicon.svg          copia del logo (lo usan la cabecera y los navegadores modernos)
//   public/favicon.ico          16, 32 y 48 px (Google pide múltiplos de 48 px y /favicon.ico es el lugar por defecto)
//   public/icon-192.png         192 px (Android/Chrome y favicon grande)
//   public/apple-touch-icon.png 180 px, a sangre y sin transparencia (iOS pone negro donde hay transparente)
import sharp from 'sharp';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';

const logo = readFileSync('design/logo/foldyo.svg');
const square = readFileSync('design/logo/foldyo-square.svg');
const png = (svg, size) => sharp(svg, { density: 600 }).resize(size, size).png().toBuffer();

copyFileSync('design/logo/foldyo.svg', 'public/favicon.svg');
writeFileSync('public/icon-192.png', await png(logo, 192));
writeFileSync(
    'public/apple-touch-icon.png',
    await sharp(await png(square, 180))
        .flatten({ background: '#a855f7' })
        .removeAlpha()
        .png()
        .toBuffer(),
);

// ICO con PNG incrustados (válido desde Windows Vista y en todos los navegadores).
const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map((s) => png(logo, s)));
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let offset = head.length;
sizes.forEach((s, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(s, e);
    head.writeUInt8(s, e + 1);
    head.writeUInt16LE(1, e + 4);
    head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(images[i].length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += images[i].length;
});
writeFileSync('public/favicon.ico', Buffer.concat([head, ...images]));
console.log('iconos generados: favicon.svg, favicon.ico (16/32/48), icon-192.png, apple-touch-icon.png');
