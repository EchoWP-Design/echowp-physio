# Hinweise für Claude

- Alles auf Deutsch. Jan ist kein Entwickler: Anleitungen Schritt für Schritt.
- Vorbild und Schwester-App: EchoVital (`EchoWP-Design/echowp-vital`). Gleiches Corporate Design (Skill `echowp-corporate-design`): hell = schwarze Akzente, Kopfleiste Schwarz mit Gelb; dunkel = Gelb auf Schwarz; nie Gelb auf Weiß.
- Inhalte fachlich korrekt und leitliniengetreu (Jan: „leitliniengetreu und sorgfältig“). Jede Leitlinienaussage mit `Quelle:` und Empfehlungsnummer. Gültigkeit der Leitlinien prüfen (AWMF-Register), abgelaufene als solche kennzeichnen.
- App-Logik nur in `web/index.html`, keine Netzverweise (offline). Inhalte nur in `inhalte/`.
- Fortschritt im localStorage unter `echophysio-v1`: Schlüssel nicht ändern. Modul-Kürzel nie ändern (daran hängen Sterne und Fehlerstapel; Aufgaben werden per Kürzel#Position gemerkt, neue Aufgaben deshalb hinten anfügen).
- Neue Version: `const APP_VERSION` in `web/index.html` und **Aktuelle Version** plus Versionsverlauf in README.md.
- Tests: `bash tool/check.sh`; Oberfläche mit Playwright (hell, dunkel, 390 px) und Durchspielen aller Module.
- Windows: `windows/` (Go) wird in `build.yml` bei jedem Build als `EchoPhysio.exe` mitgebaut und ans Release gehängt. Beibehalten (Jan, 17.12.2026).
