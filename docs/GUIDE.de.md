[English](GUIDE.en.md) · **Deutsch** · [Zur Startseite](../README.de.md)

# AURUM · Anleitung

**Dein privates Wettjournal.**
Jede Wette. Jedes Ergebnis.

Windows 10/11 · 64 Bit · Deutsch / English · Kostenlos · Open Source (MIT)

**Version v0.1.0-beta.4** · [Versionshinweise](../RELEASE_NOTES.md)

AURUM ist ein lokales Wettjournal für Einzel- und Kombiwetten. Erfasse deine Tipps, behalte die Bilanz im Blick und sieh im Kalender, wie sich Tage, Monate und dein Jahr entwickelt haben.

## Neu: AURUM Studio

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

## Funktionen

- **Übersicht:** Wetten, W–L-Bilanz, Trefferquote, Nettoprofit und offene Wetten. Die Kennzahlen folgen deinen Wettfiltern.
- **Einzel- und Kombiwetten:** Erfassen, bearbeiten, duplizieren und Ergebnisse eintragen. Kombis mit 2–20 Tipps und automatischer Gesamtquote.
- **Kalender:** Tagesergebnisse, Monatsbilanz, Gewinntage und Jahresübersicht. Ein Klick öffnet die Wetten des Tages.
- **Profitverlauf:** Interaktive Kurve mit eigenem Zeitraumfilter und Tageswerten beim Überfahren.
- **Studio:** Eigene Ergebnisgrafiken als PNG erstellen.
- **Personalisierung:** Deutsch/Englisch, Akzentfarben, Journalwährung und eigene Einsatzfavoriten.
- **Analysen:** Eigene Webseiten mit Beschreibung, Tabs und anpassbarer Reihenfolge.
- **Exporte und Sicherungen:** Kalender als PNG/PDF, CSV-Export sowie JSON-Backups und Wiederherstellung.

## Starten

1. Unter **[Releases](https://github.com/RhypeDE/AURUM/releases)** eine Version auswählen und **AURUM.exe** herunterladen. Ein gegebenenfalls angebotenes ZIP zuerst entpacken.
2. **AURUM.exe** starten; ein Setup ist nicht erforderlich.
3. Sprache, Akzent und Währung wählen und dein Journal beginnen.

Microsoft Edge WebView2 Runtime muss installiert sein. Ohne Journal erscheint die Ersteinrichtung. Die Demo in den Einstellungen verwendet getrennte Beispieldaten. Das Journal funktioniert offline; externe Analyseseiten benötigen Internet. Die Beta ist nicht digital signiert.

## Daten und Updates

Das normale Journal liegt getrennt von der EXE unter:

```text
%LOCALAPPDATA%\AURUM . Wettjournal\Daten\journal.json
```

Vor dem Austausch der EXE ein JSON-Backup exportieren und AURUM schließen. **Beta 4 verwendet denselben Datenordner und dasselbe Journalformat wie Beta 3.** Berechnungen, lokale Speicherung und native Analysesteuerung bleiben gegenüber Beta 3 unverändert. Studio-Vorschau und PNG-Export schreiben keine Wetten. Exporte aus dem Demo-Modus werden als Beispieldaten gekennzeichnet.

Bisherige Testlabor-Daten unter `%LOCALAPPDATA%\AURUM Testlabor` bleiben getrennt. Diese Fassung übernimmt sie nicht automatisch. Bei Bedarf dort eine JSON-Sicherung exportieren und bewusst in das normale Journal einlesen.

Die Datei ist lokal und nicht verschlüsselt. Automatische lokale Sicherungen sowie JSON-Export/-Import sind vorhanden. Es gibt keine Cloud-Synchronisierung und kein eigenes AURUM-Konto. Die Journalwährung bezeichnet die Beträge; ein Währungswechsel rechnet Zahlenwerte nicht um.

## Entwicklung und Lizenz

Der vollständige Quellcode mit verwendeten Abhängigkeiten liegt im Quellcodepaket. Bau- und Prüfhinweise stehen in DEVELOPMENT.md und TESTBERICHT.txt. Der Windows-x64-Build und automatisierte Prüfungen ersetzen keine praktische Abnahme auf deinem Windows-/WebView2-System.

AURUM-Code: MIT-Lizenz in LICENSE. Fremdkomponenten und lokale Anpassungen: Lizenzen und vendor im Quellcode. Externe Analyseseiten werden von unabhängigen Anbietern betrieben.

## Abbildungen

Die Bilder im Repository zeigen die unveränderte Oberfläche der Beta 4 mit ihrer integrierten Demo. Aufgenommen wurde eine Browservorschau mit isolierter Schnittstelle im Arbeitsspeicher, keine Ausführung der Windows-EXE. Es wurde kein persönliches Journal gelesen.
