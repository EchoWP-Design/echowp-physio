# Inhalte von EchoPhysio selbst schreiben

Alle Aufgaben stehen hier als einfache Textdateien. Du brauchst nur einen Browser und dein GitHub-Konto.

## Aufbau

```
inhalte/
  anatomie/  physiologie/  physiotherapie/  osteopathie/
    zweig.md        Name, Beschreibung, Abzeichen und Level des Bereichs
    1-01-....md     ein Modul = eine Datei (Reihenfolge nach Dateiname)
  VORLAGE.md        Vorlage mit allen Aufgabenarten
```

## Regeln in Kurzform

- Oben im Modul: `# Name`, darunter `Kürzel:`, `Untertitel:`, `Level:`. Das Kürzel nie nachträglich ändern.
- Jede Aufgabe beginnt mit `## Frage`, `## Reihenfolge`, `## Zuordnen` oder `## Befund`.
- Jede Zeile hat die Form `Schlüssel: Text`. Erklärungen in einer Zeile schreiben.
- Antworten: `+ richtig` (genau eine) und `- falsch`. Die App mischt.
- Schwierigkeit: `Basis`, `Fortgeschritten` oder `Experte`.
- `Quelle:` erscheint unter der Erklärung. Bei Leitlinien immer mit Empfehlungsnummer.
- Links eine Infotafel: `Info-Titel:`, `Info:` und/oder `Tabelle: Links = Rechts; Links = Rechts`.
- Zuordnen: 3 bis 6 Zeilen `Links = Rechts`, alle rechten Seiten verschieden.
- Befund: `Patient:`, `Geschichte:`, Untersuchungen als `Bereich | Knopf | Befund`. Ein `*` vor dem Bereich markiert eine wichtige Untersuchung (alle wichtigen gemacht = +3 Punkte).
- Neue Aufgaben in einem Modul hinten anfügen, damit der Fehlerstapel der Spieler stimmt.

Prüfen: `node tool/inhalte.js`. Medizinisch prüft das Skript nichts.
