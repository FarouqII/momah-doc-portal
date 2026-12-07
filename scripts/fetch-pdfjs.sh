#!/usr/bin/env bash
# Downloads the official PDF.js prebuilt viewer into site/vendor/pdfjs (one-time, developer machine only).
# The result is committed to git so the deployed site has no external dependency.
set -euo pipefail

VERSION="4.10.38"
URL="https://github.com/mozilla/pdf.js/releases/download/v${VERSION}/pdfjs-${VERSION}-dist.zip"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/site/vendor/pdfjs"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

command -v curl >/dev/null || { echo "curl is required (sudo apt install curl)"; exit 1; }
command -v unzip >/dev/null || { echo "unzip is required (sudo apt install unzip)"; exit 1; }

echo "Downloading PDF.js ${VERSION}…"
curl -fL --retry 3 -o "$TMP/pdfjs.zip" "$URL" || {
  echo "Download failed. Open https://github.com/mozilla/pdf.js/releases, download the file named"
  echo "pdfjs-<version>-dist.zip manually, and unzip it into site/vendor/pdfjs (so that"
  echo "site/vendor/pdfjs/web/viewer.html exists)."
  exit 1
}

rm -rf "$DEST"
mkdir -p "$DEST"
unzip -q "$TMP/pdfjs.zip" -d "$DEST"

# Remove the demo PDF and source maps to keep the repo small.
rm -f "$DEST/web/compressed.tracemonkey-pldi-09.pdf"
find "$DEST" -name '*.map' -delete

[ -f "$DEST/web/viewer.html" ] || { echo "viewer.html not found after unzip - unexpected archive layout."; exit 1; }
echo "Done: site/vendor/pdfjs/web/viewer.html is ready."
