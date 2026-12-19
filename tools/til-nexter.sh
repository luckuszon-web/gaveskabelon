#!/usr/bin/env bash
# Kopierer Hemmelig Afgang ind i Nexter-repoet som undersiden nexter.dk/hemmelig-afgang/.
# Brug: bash tools/til-nexter.sh [sti til nexter-repo]   (standard: ../nexter)
# Kør tools/version.py først. Filerne i Nexter må ikke rettes direkte: ret her, og kør scriptet igen.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 tools/version.py --check
NEXTER="${1:-../nexter}"
[ -f "$NEXTER/CNAME" ] || { echo "Finder ikke Nexter-repoet i $NEXTER"; exit 1; }
DEST="$NEXTER/hemmelig-afgang"
rm -rf "$DEST"
mkdir -p "$DEST"
cp ./*.html "$DEST/"
cp -r assets "$DEST/"
echo "Kopieret til $DEST ($(find "$DEST" -type f | wc -l) filer)"
