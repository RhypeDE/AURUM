[English](GUIDE.en.md) · **Deutsch** · [Zur Startseite](README.de.md)

# AURUM · Anleitung

**Dein privates Wettjournal.**
Jede Wette. Jedes Ergebnis.

Windows 10/11 · 64 Bit · Deutsch / English · Kostenlos · Open Source (MIT)

**Version v0.1.0-beta.5** · [Versionshinweise](../RELEASE_NOTES.md)

AURUM ist ein lokales Wettjournal für Einzel- und Kombiwetten. Erfasse deine Tipps, behalte die Bilanz im Blick und sieh im Kalender, wie sich Tage, Monate und dein Jahr entwickelt haben.

## AURUM Studio

Mit **Studio** unter den Kennzahlen gestaltest du eine teilbare Ergebnisgrafik:

| Auswahl | Möglichkeiten |
| :--- | :--- |
| Vorlage | Kalender, Profitkurve oder Bilanz |
| Zeitraum | Tag, Montag–Sonntag oder Monat; unabhängig von den Filtern der Übersicht |
| Format | Beitrag 1080 × 1080 oder Story 1080 × 1920 |
| Darstellung | Journal-Akzent, W grün / L rot / P gelb; Geldbeträge auf Wunsch ausgeblendet |
| Export | Lokale PNG-Datei mit festem AURUM-Branding |

Die Story-Vorlagen haben eigene Layouts mit großen Kennzahlen, lesbaren Karten und einem begrenzten Diagrammbereich. Die Wochenansicht zeigt vollständige deutsche Datumsbereiche, z. B. **07.12.2026 – 13.12.2026**. Die Kurve endet am letzten erfassten Ergebnis im gewählten Zeitraum; der übrige Monat wird nicht künstlich verlängert. „Einpassen“ und „100 %“ helfen beim Prüfen der Vorschau.

Die Bilanzvorlage zeigt zusätzlich die bereits vorhandene ROI-Berechnung: Nettoprofit im Verhältnis zum entschiedenen Einsatz. Ohne entschiedenen Einsatz steht dort ein Strich. Die Grafiken enthalten manuell erfasste Ergebnisse, keinen unabhängigen Leistungsnachweis und keine Prognose.

## Spiel- und Spielerwetten erfassen

Bei **Spielwette** trägst du Heim- und Auswärtsmannschaft getrennt ein. AURUM setzt `Heim - Auswärts` zusammen; auf Exportbildern steht der Bindestrich mittig über dem Tipp. Bei **Spielerwette** gibt es ein einzelnes Namensfeld und passende Spielerstatistiken je Sportart. Für statistische Tipps wählst du Über/Unter und eine Linie. Ergebniswetten heißen **1x2**.

Jeder Tipp einer Kombi hat seine eigene Spiel-/Spielerauswahl. Kompatible Tipps bleiben beim Sportwechsel bestehen; getrennte Entwürfe werden beim Wechsel des Wettbezugs wiederhergestellt. Neue automatische Kombiquoten werden auf zwei Nachkommastellen gerundet. Bei unveränderten alten Scheinen bleibt die historische Genauigkeit erhalten.

Mit der Teilen-Aktion an einer Wette exportierst du einen einzelnen Tipp als PNG. Ausgewertete Wetten haben ein eigenes Ergebnisdesign mit Nettoprofit oder Nettoverlust. Der Export verändert dein Journal nicht und veröffentlicht nichts auf einem sozialen Konto.

## Wettschein-Vorschau · Beta 6

Ein Klick auf Spiel-, Spielername oder Kombititel in der Übersicht öffnet die
teilbare Grafik. **PNG herunterladen** speichert genau dieses Bild. Offene und
abgerechnete Wetten behalten ihre jeweiligen Designs. Der Stift öffnet die
Bearbeitung, das Teilen-Symbol speichert direkt und der separate Tipps-Button
klappt Kombis auf. Schließen per Button, Escape oder Hintergrundklick erhält
Scrollposition und Fokus. Vorschau und Bildexport ändern keine Wettdaten.
Das gespeicherte PNG kannst du selbst in deinem Kanal oder Feed hochladen.

## Funktionen

- **Übersicht:** Wetten, W–L-Bilanz, Trefferquote, Nettoprofit und offene Wetten. Die Kennzahlen folgen deinen Wettfiltern.
- **Einzel- und Kombiwetten:** Erfassen, bearbeiten, teilen und Ergebnisse eintragen. Kombis mit 2–20 Tipps und automatischer Gesamtquote.
- **Kalender:** Tagesergebnisse, Monatsbilanz, Gewinntage und Jahresübersicht. Ein Klick öffnet die Wetten des Tages.
- **Profitverlauf:** Interaktive Kurve mit eigenem Zeitraumfilter und Tageswerten beim Überfahren.
- **Studio:** Eigene Ergebnisgrafiken als PNG erstellen.
- **Personalisierung:** Deutsch/Englisch, Akzentfarben, Journalwährung und eigene Einsatzfavoriten.
- **Analysen:** Eigene Webseiten mit Beschreibung, Tabs und anpassbarer Reihenfolge.
- **Exporte und Sicherungen:** Kalender als PNG/PDF, CSV-Export sowie JSON-Backups und Wiederherstellung.

## Starten

1. Unter **[Releases](https://github.com/RhypeDE/AURUM-Bet-Tracker/releases)** eine Version auswählen und **AURUM.exe** herunterladen. Ein gegebenenfalls angebotenes ZIP zuerst entpacken.
2. **AURUM.exe** starten; ein Setup ist nicht erforderlich.
3. Sprache, Akzent und Währung wählen und dein Journal beginnen.

Microsoft Edge WebView2 Runtime muss installiert sein. Diese Microsoft-Komponente stellt die Programmoberfläche dar. Falls sie fehlt, verwende die [offizielle Microsoft-Downloadseite](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download-section). Ohne Journal erscheint die Ersteinrichtung. Die Demo in den Einstellungen verwendet getrennte Beispieldaten. Das Journal funktioniert offline; externe Analyseseiten benötigen Internet. Die Beta ist nicht digital signiert.

<details>
<summary>Abbildungen zur Einrichtung und ersten Wette</summary>

![AURUM-Ersteinrichtung mit Sprache, Währung und Akzent](assets/start-setup.png)

![AURUM-Wettformular mit getrennten Mannschaftsfeldern](assets/start-entry.png)

Die Beispiele zeigen die englische Programmoberfläche, keine Windows-Sicherheitsdialoge.

</details>

### Windows-Meldungen und Prüfsummen

Die Beta ist derzeit nicht signiert. Prüfe Windows- oder Virenschutzmeldungen vor dem Fortfahren und melde die genaue Nachricht bei Bedarf unter [Issues](https://github.com/RhypeDE/AURUM-Bet-Tracker/issues). Weder eine Warnung noch ein unauffälliger Scan beweist allein die Sicherheit oder Gefährlichkeit einer Datei. Falls eine Version eine Prüfsumme bereitstellt, bestätigt ein übereinstimmender Wert lediglich die Dateigleichheit; er ist kein Sicherheitszertifikat.

## Daten und Updates

Das normale Journal liegt getrennt von der EXE unter:

```text
%LOCALAPPDATA%\AURUM . Wettjournal\Daten\journal.json
```

Vor dem Austausch der EXE ein JSON-Backup exportieren und AURUM schließen. **Beta 6 verwendet den bisherigen Datenordner und das Journalformat 5 weiter.** Bestehende Einträge bleiben lesbar; uneindeutige alte Beschreibungen werden nicht blind aufgeteilt. Studio-Vorschau und PNG-Export schreiben keine Wetten. Exporte aus dem Demo-Modus werden als Beispieldaten gekennzeichnet.

Bisherige Testlabor-Daten unter `%LOCALAPPDATA%\AURUM Testlabor` bleiben getrennt. Diese Fassung übernimmt sie nicht automatisch. Bei Bedarf dort eine JSON-Sicherung exportieren und bewusst in das normale Journal einlesen.

Die Datei ist lokal und nicht verschlüsselt. Automatische lokale Sicherungen sowie JSON-Export/-Import sind vorhanden. Es gibt keine Cloud-Synchronisierung und kein eigenes AURUM-Konto. Die Journalwährung bezeichnet die Beträge; ein Währungswechsel rechnet Zahlenwerte nicht um.

## Entwicklung und Lizenz

Der vollständige Quellcode mit verwendeten Abhängigkeiten liegt unter [app/](../app). Bau- und Prüfhinweise stehen in [DEVELOPMENT.md](../app/DEVELOPMENT.md) und [TESTBERICHT.txt](../app/TESTBERICHT.txt). Der Windows-x64-Build und automatisierte Prüfungen ersetzen keine praktische Abnahme auf deinem Windows-/WebView2-System.

AURUM-Code: [MIT-Lizenz](../LICENSE). Fremdkomponenten und lokale Anpassungen: [Lizenzen](../Lizenzen) und [vendor](../app/vendor). Externe Analyseseiten werden von unabhängigen Anbietern betrieben.

## Abbildungen

Die aktualisierten Dokumentationsbilder zeigen die Oberfläche der Beta 5 mit historischen Spielen aus Dezember 2024 und beispielhaften Tipps und Einsätzen. [Details und Quellen](EXAMPLE_DATA.md). Aufgenommen wurde eine Browservorschau mit isolierter Schnittstelle im Arbeitsspeicher, keine Ausführung der Windows-EXE. Es wurde kein persönliches Journal gelesen.

