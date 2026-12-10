<p align="center"><a href="README.md">English</a> · <strong>Deutsch</strong></p>

<p align="center"><img src="docs/assets/aurum-logo.svg" width="48" height="48" alt="AURUM-Logo"></p>
<h1 align="center">AURUM</h1>
<p align="center"><strong>Dein privates Wettjournal für Windows.</strong><br>Jede Wette. Jedes Ergebnis.</p>
<p align="center">Windows 10/11 · Lokale Speicherung · Kostenlos &amp; Open Source</p>
<p align="center"><a href="https://github.com/RhypeDE/AURUM-Bet-Tracker/releases">Versionen</a> · <a href="docs/GUIDE.de.md">Anleitung</a> · <a href="RELEASE_NOTES.md">Änderungen</a> · <a href="https://github.com/RhypeDE/AURUM-Bet-Tracker/issues">Feedback</a></p>

![AURUM-Übersicht mit Wettbilanz, Profit und Filtern](docs/assets/aurum-overview.png)

<p align="center"><sub>Originale AURUM-Oberfläche · Integrierte Beispieldaten · Englische Ansicht</sub></p>

## Erfassen. Auswerten. Teilen.

| Deine Wetten | Deine Ergebnisse | Dein Content |
| :--- | :--- | :--- |
| Einzel- und Kombiwetten eintragen, abrechnen, bearbeiten und filtern. | Bilanz, Profitverlauf und Kalender auf einen Blick. | Mit AURUM Studio Ergebnisgrafiken als Beitrag oder Story gestalten. |

## In drei Schritten starten

1. **[Versionen](https://github.com/RhypeDE/AURUM-Bet-Tracker/releases)** öffnen und eine Version auswählen.
2. **AURUM.exe** herunterladen und starten. Kein Setup erforderlich.
3. Sprache, Währung und Akzent wählen und die erste Wette eintragen.

Benötigt **Windows 10/11 mit 64 Bit** und die **Microsoft Edge WebView2 Runtime**. Die Beta ist nicht signiert.

<details>
<summary><strong>Weitere Funktionen & Einblicke</strong></summary>

- Einzelne Tipps und ausgewertete Scheine als hochwertige PNG-Karten teilen.
- Getrennte Spiel-/Spielereingabe mit passenden Spielermärkten, auch für Kombis.
- Analyseseiten in Tabs, auch mit eigenen Links und Beschreibungen.
- Deutsch und Englisch, Akzentfarben und persönliche Einsatzfavoriten.
- Kalender als PNG/PDF, Wettdaten als CSV und JSON-Sicherungen.
- Getrennte Demo zum Ausprobieren, ohne das eigene Journal zu verändern.

**Kalender** — Tagesergebnisse, Gewinntage und das Jahr im Überblick.

![AURUM-Kalender mit beispielhaften Tagesergebnissen](docs/assets/aurum-calendar.png)

**Studio** — Kalender, Profitkurve oder Bilanz als PNG; quadratisch oder als 9:16-Story.

![AURUM Studio mit einer Ergebnisgrafik im Story-Format](docs/assets/aurum-studio.png)

Die Bilder zeigen die originale Oberfläche mit fiktiven Demodaten, aufgenommen in einer Browservorschau. Sie sind kein Nachweis tatsächlicher Wettergebnisse.

</details>

<details>
<summary><strong>Deine Daten & Updates</strong></summary>

Dein Journal liegt lokal, getrennt von der Programmdatei:

```text
%LOCALAPPDATA%\AURUM . Wettjournal\Daten\journal.json
```

Kein AURUM-Konto und keine Cloud-Synchronisation. Das Journal funktioniert offline; Analyseseiten benötigen Internet. Die lokale Datei ist unverschlüsselt. Automatische lokale Sicherungen und JSON-Export/-Wiederherstellung sind vorhanden.

Vor einem Update ein JSON-Backup exportieren, AURUM schließen und die EXE ersetzen. Beta 5 verwendet den bisherigen Datenordner und das Journalformat 5 weiter; optionale Heim-/Auswärtsfelder kommen hinzu. Details zu Währungen, Testlabor und Updates stehen in der [Anleitung](docs/GUIDE.de.md).

</details>

[MIT-Lizenz](LICENSE) · [Fremdkomponenten](Lizenzen) · Vollständiger Quellcode in `AURUM-Quellcode.zip`

