#!/bin/bash
# Baut die EchoPhysio-APK ohne Gradle (läuft in GitHub Actions, Android-SDK des Runners).
# Aufruf: android/build.sh <version> <versionCode> <ausgabe.apk> [<ausgabe.aab>]
# Erwartet: dist/web/ (aus tool/build_web.py)
# Signatur: ECHOPHYSIO_KEYSTORE (Pfad), ECHOPHYSIO_KEYSTORE_PASSWORD; ohne → Testschlüssel
# App-Bundle (für Google Play, nur mit 4. Argument): BUNDLETOOL_JAR (Pfad zu bundletool-all.jar)
set -euo pipefail
VER="$1"; VC="$2"; OUT="$(realpath -m "$3")"; AAB="${4:+$(realpath -m "$4")}"
TARGET=36   # Google Play: neue Apps und Updates mit Ziel-API 36 (seit 31.08.2026)
cd "$(dirname "$0")"
WEB=../dist/web
test -f "$WEB/index.html" || { echo "dist/web fehlt – zuerst python3 tool/build_web.py"; exit 1; }
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
BT="$SDK/build-tools/$(ls "$SDK/build-tools" | sort -V | tail -1)"
# Plattform fest auf die Ziel-API, damit kein neueres oder Beta-SDK unbemerkt einfließt
PLAT="$SDK/platforms/android-$TARGET/android.jar"
test -f "$PLAT" || { echo "Plattform android-$TARGET fehlt im SDK ($SDK/platforms)"; exit 1; }
echo "build-tools: $BT"; echo "platform: $PLAT"
B=build; rm -rf "$B"; mkdir -p "$B/gen" "$B/classes" "$B/dex"
# GitHub-APK: Internet nur für den Update-Hinweis (src/.../Updater.java).
# Das Play-Bundle (AAB) nutzt das unveränderte Manifest und bleibt ohne Berechtigung.
sed 's#^    <application#    <uses-permission android:name="android.permission.INTERNET" />\n\n    <application#' \
  AndroidManifest.xml > "$B/AndroidManifest-apk.xml"
grep -q 'android.permission.INTERNET' "$B/AndroidManifest-apk.xml" || { echo "INTERNET fehlt im APK-Manifest"; exit 1; }

"$BT/aapt2" compile --dir res -o "$B/res.zip"
"$BT/aapt2" link -I "$PLAT" --manifest "$B/AndroidManifest-apk.xml" -o "$B/base.apk" "$B/res.zip" --java "$B/gen" \
  -A "$WEB" --min-sdk-version 24 --target-sdk-version "$TARGET" --version-code "$VC" --version-name "$VER"
javac -nowarn -encoding UTF-8 -source 8 -target 8 -bootclasspath "$PLAT" -classpath "$PLAT" -d "$B/classes" \
  $(find src "$B/gen" -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$PLAT" --output "$B/dex" $(find "$B/classes" -name '*.class')

cp "$B/base.apk" "$B/unsigned.apk"
(cd "$B/dex" && zip -q -j ../unsigned.apk classes.dex)
unzip -l "$B/unsigned.apk" | grep -q "assets/index.html" || { echo "assets/index.html fehlt in der APK"; exit 1; }
"$BT/zipalign" -p -f 4 "$B/unsigned.apk" "$B/aligned.apk"

KS="${ECHOPHYSIO_KEYSTORE:-}"; PW="${ECHOPHYSIO_KEYSTORE_PASSWORD:-}"
if [ -z "$KS" ] || [ ! -s "$KS" ]; then
  echo "::warning::Kein Signierschlüssel (Secret ECHOPHYSIO_KEYSTORE_B64) – Test-Signatur, Updates nur nach Neuinstallation"
  KS="$B/test.jks"; PW="testtest"
  keytool -genkeypair -keystore "$KS" -storepass "$PW" -keypass "$PW" -alias test -keyalg RSA -keysize 2048 \
    -validity 10000 -dname "CN=EchoPhysio Test" >/dev/null 2>&1
fi
ALIAS=$(keytool -list -keystore "$KS" -storepass "$PW" 2>/dev/null | grep -m1 -i "PrivateKeyEntry" | cut -d, -f1)
"$BT/apksigner" sign --v4-signing-enabled false --ks "$KS" --ks-pass "pass:$PW" --ks-key-alias "$ALIAS" --out "$OUT" "$B/aligned.apk"
"$BT/apksigner" verify --print-certs "$OUT" | head -3
ls -la "$OUT"

[ -n "$AAB" ] || exit 0
# ---------- App-Bundle (AAB) für Google Play ----------
BTJ="${BUNDLETOOL_JAR:-}"
test -s "$BTJ" || { echo "BUNDLETOOL_JAR fehlt (bundletool-all.jar)"; exit 1; }
# Ressourcen im Protobuf-Format, sonst wie oben (gleiche Eingaben → gleiche Ressourcen-IDs wie im Java-Code)
"$BT/aapt2" link --proto-format -I "$PLAT" --manifest AndroidManifest.xml -o "$B/proto.zip" "$B/res.zip" \
  -A "$WEB" --min-sdk-version 24 --target-sdk-version "$TARGET" --version-code "$VC" --version-name "$VER"
M="$B/base"; mkdir -p "$M/manifest" "$M/dex"
(cd "$M" && unzip -q ../proto.zip)
mv "$M/AndroidManifest.xml" "$M/manifest/AndroidManifest.xml"
cp "$B/dex/classes.dex" "$M/dex/"
(cd "$M" && zip -q -r ../base.zip .)
rm -f "$AAB"
java -jar "$BTJ" build-bundle --modules="$B/base.zip" --output="$AAB"
java -jar "$BTJ" validate --bundle="$AAB" >/dev/null
# AAB signieren (Upload-Schlüssel = derselbe Schlüssel wie die APK)
jarsigner -sigalg SHA256withRSA -digestalg SHA-256 -keystore "$KS" -storepass "$PW" "$AAB" "$ALIAS" >/dev/null
jarsigner -verify "$AAB" | grep -q "jar verified" || { echo "AAB-Signatur ungültig"; exit 1; }
for f in base/manifest/AndroidManifest.xml base/dex/classes.dex base/assets/index.html base/resources.pb; do
  unzip -l "$AAB" | grep -q " $f$" || { echo "$f fehlt im AAB"; exit 1; }
done
java -jar "$BTJ" dump manifest --bundle="$AAB" --xpath=/manifest/uses-sdk/@android:targetSdkVersion | grep -qx "$TARGET" \
  || { echo "targetSdkVersion im AAB ist nicht $TARGET"; exit 1; }
echo "AAB ok: signiert, targetSdk $TARGET"
# Gegenprobe: universelle APK aus dem Bundle muss die App-Seite enthalten
java -jar "$BTJ" build-apks --bundle="$AAB" --output="$B/test.apks" --mode=universal \
  --ks="$KS" --ks-pass="pass:$PW" --ks-key-alias="$ALIAS" >/dev/null
(cd "$B" && unzip -o -q test.apks universal.apk && unzip -l universal.apk | grep -q "assets/index.html") \
  || { echo "assets/index.html fehlt in der APK aus dem Bundle"; exit 1; }
ls -la "$AAB"
