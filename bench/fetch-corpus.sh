#!/usr/bin/env bash
# Descarga el corpus público de revision/corpus-web/ (libros anteriores a 1925 de archive.org, dominio público).
# Requiere: curl, unzip, ImageMagick (convert, con soporte JPEG2000) y node.
set -euo pipefail
cd "$(dirname "$0")/.." && mkdir -p revision/corpus-web && cd revision/corpus-web
get() { [ -f "$2" ] || curl -sL -m 300 -o "$2" "https://archive.org/download/$1/$2"; }
for id in americasforeignp00howl fromhillsofshawf00banc; do
  get "$id" "$id.pdf"                 # PDF original de archive.org (JPEG2000 + máscara JBIG2)
  get "$id" "${id}_jp2.zip"           # páginas JPEG2000, para simular un escaneo en JPEG
  mkdir -p "jp2-$id" "pages-$id"; unzip -q -o "${id}_jp2.zip" -d "jp2-$id"
done
for i in 04 05 06 07 08 09; do convert jp2-americasforeignp00howl/*/americasforeignp00howl_00$i.jp2 -quality 90 pages-americasforeignp00howl/q$i.jpg; done
for i in 04 05 06 07 08 09 10 11; do convert jp2-fromhillsofshawf00banc/*/fromhillsofshawf00banc_00$i.jp2 -quality 90 pages-fromhillsofshawf00banc/p$i.jpg; done
node ../../bench/tools/pdf-de-jpegs.mts libro-texto-escaneo-jpeg.pdf pages-americasforeignp00howl/*.jpg
node ../../bench/tools/pdf-de-jpegs.mts libro-escaneo-jpeg.pdf pages-fromhillsofshawf00banc/*.jpg
node ../../bench/tools/proto-jpx2.mts libro-escaneo-jpx.pdf jp2-americasforeignp00howl/*/americasforeignp00howl_000[4-9].jp2 >/dev/null  # PDF con JPEG2000 a página completa
echo "Corpus listo en revision/corpus-web/"
