#!/bin/bash
# Baut EchoPhysio.exe (Windows, 64 Bit) aus dist/web. Aufruf: bash windows/build.sh [ziel.exe]
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-$PWD/out/EchoPhysio.exe}"
python3 tool/build_web.py >/dev/null
rm -rf windows/web && cp -r dist/web windows/web
mkdir -p "$(dirname "$OUT")"
(cd windows && GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags "-s -w -H windowsgui" -o "$OUT" .)
rm -rf windows/web
ls -la "$OUT"
