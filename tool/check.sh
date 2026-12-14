#!/bin/bash
# Prüfungen vor dem Bauen (CI und lokal): Inhalte, JavaScript-Syntax, Version, keine Netzverweise.
set -euo pipefail
cd "$(dirname "$0")/.."
node tool/inhalte.js
T=$(mktemp -d)
python3 - "$T" <<'PY'
import re, sys
src = open("web/index.html", encoding="utf-8").read()
scripts = re.findall(r"<script>(.*?)</script>", src, re.S)
assert scripts, "kein Skript gefunden"
for i, s in enumerate(scripts):
    open(f"{sys.argv[1]}/s{i}.js", "w", encoding="utf-8").write(s)
PY
for f in "$T"/*.js; do node --check "$f"; done
V=$(sed -nE 's/^const APP_VERSION = "([0-9]+\.[0-9]+\.[0-9]+)";/\1/p' web/index.html)
[ -n "$V" ] || { echo "APP_VERSION fehlt oder hat kein Format X.Y.Z"; exit 1; }
echo "Version $V"
python3 tool/build_web.py "$T/web" >/dev/null
# Skript der fertigen Seite (mit eingesetzten Inhalten) nochmals auf Syntax prüfen
python3 - "$T" <<'PY'
import re, sys
src = open(f"{sys.argv[1]}/web/index.html", encoding="utf-8").read()
open(f"{sys.argv[1]}/gebaut.js", "w", encoding="utf-8").write("\n".join(re.findall(r"<script>(.*?)</script>", src, re.S)))
PY
node --check "$T/gebaut.js"
if grep -nE 'https?://' "$T/web/index.html" | grep -v 'http://www.w3.org/'; then
  echo "Netzverweis in der App gefunden (App muss offline laufen)"; exit 1
fi
test -f "$T/web/fonts/Inter-latin.woff2"
rm -rf "$T"
echo "Prüfungen ok"
