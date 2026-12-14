#!/bin/bash
# Baut die iOS-App (unsigniert, .ipa) auf einem macOS-Runner.
# Aufruf: ios/build.sh <version> <build> <ausgabe.ipa>
set -euo pipefail
VER="$1"; BN="$2"; OUT="$3"
cd "$(dirname "$0")"
python3 ../tool/build_web.py ../dist/web
command -v xcodegen >/dev/null || brew install xcodegen
xcodegen generate --spec project.yml
xcodebuild -project EchoPhysio.xcodeproj -scheme EchoPhysio -configuration Release -sdk iphoneos \
  -destination 'generic/platform=iOS' -derivedDataPath build \
  MARKETING_VERSION="$VER" CURRENT_PROJECT_VERSION="$BN" \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" build | tail -40
APP=build/Build/Products/Release-iphoneos/EchoPhysio.app
test -f "$APP/web/index.html" || { echo "web/index.html fehlt im App-Paket"; exit 1; }
rm -rf Payload && mkdir Payload && cp -R "$APP" Payload/
rm -f "$OUT" && zip -qry "$OUT" Payload
ls -la "$OUT"
