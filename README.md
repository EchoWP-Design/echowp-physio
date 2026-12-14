# EchoPhysio

Lernspiel für Auszubildende in Physiotherapie und Osteopathie. Vier Bereiche führen mit steigendem Schwierigkeitsgrad durch Anatomie, Physiologie, die Behandlungskonzepte der Physiotherapie und die Osteopathie. Aufgebaut wie EchoVital: Lernpfad mit Leveln, Sternen und Abzeichen, sofortige Erklärung mit Quelle nach jeder Aufgabe.

**Aktuelle Version: 0.1.0 (erster Entwurf)**

## Herunterladen

Neueste Version: [Releases → Latest](../../releases/latest)

| Gerät | Datei | Installation |
|---|---|---|
| Android-Handy oder -Tablet (ab Android 7) | `EchoPhysio.apk` | Datei auf dem Gerät öffnen, Installation aus dieser Quelle erlauben, bei Play Protect „Trotzdem installieren“ |
| iPhone / iPad (ab iOS 15) | `EchoPhysio-iOS.ipa` | unsigniert: mit [Sideloadly](https://sideloadly.io) und eigener Apple-ID installieren |

Die App läuft komplett offline. Der Fortschritt bleibt auf dem Gerät gespeichert, bis die App gelöscht wird.

## Inhalte

| Bereich | Level | Module |
|---|---|---|
| Anatomie | 1 Grundlagen · 2 Obere Extremität · 3 Untere Extremität · 4 Rumpf und Nervensystem | Orientierung, Gelenke, Schulter, Arm und Hand, Hüfte und Knie, Fuß, Wirbelsäule, Segmente |
| Physiologie | 1 Nerv und Muskel · 2 Belastung und Training · 3 Heilung und Schmerz | Erregung, Muskelarbeit, Belastung, Trainingslehre, Wundheilung, Schmerz |
| Physiotherapie | 1 Behandlungskonzepte · 2 Befund und Sicherheit · 3 Nach Leitlinie behandeln | PNF/Bobath/Vojta, Manuelle Konzepte, Befund, Warnzeichen, Befundfälle, Kreuzschmerz, Gonarthrose, Schlaganfall |
| Osteopathie | 1 Prinzipien und Techniken · 2 Sicherheit und Evidenz | Prinzipien, Techniken, Sicherheit, Evidenz und Befundfälle |

26 Module, 129 Aufgaben. Aufgabenarten: Frage, Reihenfolge, Zuordnen, Befund (selbst untersuchen, dann entscheiden).

## Motivation

- Lernpfad: Ein Level öffnet sich, wenn jedes Modul davor mindestens einen Stern hat.
- Sterne (ab 50/70/90 %), Punkte, Serie richtiger Antworten im Modul.
- Tagesziel (60 Punkte) und Lernserie in Tagen.
- Fehlerstapel: Falsch beantwortete Aufgaben landen in „Wiederholen“ und verschwinden, sobald sie sitzen.
- 12 Abzeichen, darunter je eins pro bestandenem Bereich.

## Quellen

NVL Nicht-spezifischer Kreuzschmerz (2. Auflage 2017; Gültigkeit abgelaufen, Überarbeitung läuft), S3-Leitlinie Prävention und Therapie der Gonarthrose (DGOU, AWMF 187-050, 2024), S2e-Leitlinie ReMoS (DGNR 2015, Überarbeitung als TheMoS), S3-Leitlinie Rehabilitation der oberen Extremität nach Schlaganfall (DGNR 2020), WHO-Bewegungsempfehlungen 2020, WHO Benchmarks for Training in Osteopathy (2010), IFOMPT-Rahmenkonzept HWS (2020), IASP-Schmerzdefinition 2020. Anatomie und Physiologie nach gängigen Lehrbüchern. **EchoPhysio ist ein Lernspiel, kein Medizinprodukt.**

## Aufbau

| Pfad | Inhalt |
|---|---|
| `inhalte/` | alle Aufgaben als Textdateien, je Bereich ein Ordner (Format in `inhalte/README.md`) |
| `web/index.html` | die App (HTML, CSS, JavaScript in einer Datei) |
| `tool/inhalte.js` | prüft `inhalte/` (Fehler auf Deutsch) und liefert die Daten für den Bau |
| `tool/build_web.py` | baut `dist/web/` (zum Ausprobieren `dist/web/index.html` öffnen) |
| `tool/check.sh` | Prüfungen vor dem Bauen |
| `web/fonts/` | Schriften lokal (offline) |
| `android/` | Android-Hülle (Java, WebView, ohne Gradle), `build.sh` |
| `ios/` | iOS-Hülle (Swift, WKWebView, XcodeGen), `build.sh` |
| `branding/symbol/` | App-Symbol (Elefant mit Wirbelsäule), `tool/make_icons.js` erzeugt alle Größen |

Jeder Push auf `main` prüft, baut APK und App-Bundle, legt ein Release `v<Version>-build-<Nr>` an und hängt die iOS-IPA an. Pull Requests prüfen die Inhalte und liefern eine Browser-Vorschau.

## Signatur (Android)

Ohne Secrets baut die CI mit einem Testschlüssel, dann muss vor jedem Update deinstalliert werden. Secrets unter *Settings → Secrets and variables → Actions*: `ECHOPHYSIO_KEYSTORE_B64` und `ECHOPHYSIO_KEYSTORE_PASSWORD`.

## Versionsverlauf

- **0.1.0**: erster Entwurf: vier Bereiche, 26 Module, 129 Aufgaben, neue Aufgabenart Zuordnen, Befundfälle, Tagesziel, Lernserie und Fehlerstapel.
