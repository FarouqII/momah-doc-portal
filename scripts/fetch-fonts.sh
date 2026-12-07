#!/usr/bin/env bash
# Copies the IBM Plex Sans Arabic web fonts (SIL Open Font License) into site/fonts so the
# deployed site is self-contained (no Google Fonts / CDN). Developer machine only.
#   npm install --save-dev @ibm/plex-sans-arabic
#   npm run fonts
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/node_modules/@ibm/plex-sans-arabic"
DEST="$ROOT/site/fonts"

[ -d "$SRC" ] || { echo "Package not installed. Run: npm install --save-dev @ibm/plex-sans-arabic"; exit 1; }
mkdir -p "$DEST"

for weight in Regular Medium SemiBold Bold; do
  file="$(find "$SRC" -name "IBMPlexSansArabic-${weight}.woff2" | head -n 1)"
  [ -n "$file" ] || { echo "IBMPlexSansArabic-${weight}.woff2 not found inside $SRC"; echo "Download the font from https://github.com/IBM/plex/releases and copy the .woff2 files into site/fonts manually."; exit 1; }
  cp "$file" "$DEST/"
done

license="$(find "$SRC" -iname 'LICENSE*' | head -n 1 || true)"
[ -n "$license" ] && cp "$license" "$DEST/LICENSE-IBM-Plex-OFL.txt" || true
echo "Fonts copied to site/fonts:"; ls "$DEST"