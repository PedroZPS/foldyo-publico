// Genera public/og.png (1200x630) desde un SVG usando sharp (incluido con Astro).
import sharp from 'sharp';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f46e5"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <g transform="translate(110,150) scale(5.2)">
    <path d="M14 0h32l18 18v32a14 14 0 0 1-14 14H14A14 14 0 0 1 0 50V14A14 14 0 0 1 14 0z" fill="#fff" fill-opacity="0.18"/>
    <path d="M46 0v18h18z" fill="#fff" fill-opacity="0.45"/>
    <path d="M22 51V23h18M22 37h15" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <text x="480" y="262" font-family="Arial, Helvetica, sans-serif" font-size="112" font-weight="800" fill="#fff">Foldyo</text>
  <text x="480" y="334" font-family="Arial, Helvetica, sans-serif" font-size="38" fill="#e0e7ff">Free PDF tools.</text>
  <text x="480" y="382" font-family="Arial, Helvetica, sans-serif" font-size="38" fill="#e0e7ff">Your files never leave your device.</text>
  <text x="480" y="450" font-family="Arial, Helvetica, sans-serif" font-size="26" fill="#c7d2fe">Merge · Split · Compress · JPG to PDF · PDF to Word</text>
</svg>`;
await sharp(Buffer.from(svg)).png().toFile('public/og.png');
console.log('public/og.png generado');
