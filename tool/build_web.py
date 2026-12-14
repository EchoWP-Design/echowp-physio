#!/usr/bin/env python3
"""Baut aus web/index.html (Quelle) die App-Seite dist/web/index.html.

- vollständiges HTML-Dokument (Doctype, Sprache, Viewport)
- Google-Fonts-Link raus, Schriften lokal aus web/fonts (offline nutzbar)
- Grund-Reset (Rand 0, [hidden] verbirgt sicher)
- Inhalte aus inhalte/ (Textdateien, siehe inhalte/README.md) über tool/inhalte.js einsetzen
Aufruf: python3 tool/build_web.py [zielordner]
"""
import os
import re
import shutil
import subprocess
import sys

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(R, "dist", "web")

src = open(os.path.join(R, "web", "index.html"), encoding="utf-8").read()

# Inhalte aus inhalte/ (Textdateien) prüfen und einsetzen
res = subprocess.run(["node", os.path.join(R, "tool", "inhalte.js"), "--json"], capture_output=True, text=True, encoding="utf-8")
if res.returncode != 0:
    sys.stderr.write(res.stderr)
    sys.exit("Fehler: Die Inhalte in inhalte/ haben Fehler (siehe oben).")
MARK = "/*INHALTE*/null/*INHALTE-ENDE*/"
if MARK not in src:
    sys.exit("Fehler: Platzhalter für die Inhalte fehlt in web/index.html")
src = src.replace(MARK, res.stdout.replace("</", "<\\/"))
fonts = open(os.path.join(R, "web", "fonts", "fonts.css"), encoding="utf-8").read()

title = re.search(r"<title>(.*?)</title>", src, re.S).group(1).strip()
src = re.sub(r"<title>.*?</title>\s*", "", src, flags=re.S)
src = re.sub(r'<meta name="claude:[^>]*>\s*', "", src)
src = re.sub(r'<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\s*', "", src)
if "googleapis" in src or "gstatic" in src:
    sys.exit("Fehler: Verweis auf Google Fonts übrig")

styles = re.findall(r"<style>.*?</style>", src, re.S)
body = re.sub(r"<style>.*?</style>\s*", "", src, flags=re.S).strip()

reset = """<style>
html,body{margin:0}
body{background:var(--bg,#F1F1EE);-webkit-text-size-adjust:100%;-webkit-tap-highlight-color:transparent}
[hidden]{display:none!important}
</style>"""

doc = f"""<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>{title}</title>
<style>
{fonts}</style>
{chr(10).join(styles)}
{reset}
</head>
<body>
{body}
</body>
</html>
"""

shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(os.path.join(OUT, "fonts"))
for f in os.listdir(os.path.join(R, "web", "fonts")):
    if f.endswith(".woff2"):
        shutil.copy(os.path.join(R, "web", "fonts", f), os.path.join(OUT, "fonts", f))
open(os.path.join(OUT, "index.html"), "w", encoding="utf-8").write(doc)
print("Web-App gebaut:", OUT)
