<p align="center"><a href="../README.md">English</a> · <strong>Deutsch</strong></p>

<p align="center"><img src="assets/aurum-logo.svg" width="44" height="44" alt="AURUM-Logo"></p>
<h1 align="center">AURUM</h1>
<p align="center"><strong>Deine Wettbilanz. Ohne Tabellenpflege.</strong></p>

Erfasse Einzelwetten und Kombis. AURUM berechnet deinen Gewinn oder Verlust, erstellt deinen Ergebniskalender und macht aus deinen Einträgen Grafiken zum Teilen.

**Kostenlos für Windows · Kein AURUM-Konto · Kein Abo · Lokal gespeichert**

<p><a href="https://github.com/RhypeDE/AURUM-Bet-Tracker/releases"><strong>Zu den Versionen</strong></a> &nbsp;·&nbsp; <a href="GUIDE.de.md">Erste Schritte</a> &nbsp;·&nbsp; <a href="../RELEASE_NOTES.md">Änderungen</a> &nbsp;·&nbsp; <a href="https://github.com/RhypeDE/AURUM-Bet-Tracker/issues">Fehler melden</a></p>

![AURUM mit einzelnen Tipps, Verlusttagen und einer moderat positiven Beispielbilanz](assets/aurum-overview.png)

<sub>Oberfläche der Beta 5 · Historische Spiele und archivierte Quoten aus Dezember 2024 · Tipps und Einsätze sind Beispiele, kein Nachweis persönlicher Wettergebnisse. <a href="EXAMPLE_DATA.md">Zu den Beispieldaten</a></sub>

## Vom Eintrag zur Grafik

| 1. Wette erfassen | 2. Ergebnis eintragen | 3. Auswertung nutzen |
| :--- | :--- | :--- |
| Spiel oder Spieler wählen, Tipp, Quote und Einsatz eintragen. Bei Bedarf 2–20 Tipps kombinieren. | Gewinn, Verlust oder Storno markieren. AURUM berechnet den Nettoprofit und aktualisiert die zugehörigen Kennzahlen. | Kalender oder interaktiven Profitverlauf ansehen. Einen Wettschein oder eine Studio-Grafik als PNG exportieren. |

Du trägst die Wetten und Ergebnisse ein. AURUM übernimmt Berechnungen, Tagesbilanzen und die Gestaltung der Grafiken. Eigene Tabellenformeln brauchst du dafür nicht.

## In drei Schritten starten

1. **[Versionen](https://github.com/RhypeDE/AURUM-Bet-Tracker/releases)** öffnen und **AURUM.exe** bei der gewünschten Version herunterladen.
2. Die Datei starten; ein AURUM-Setup ist nicht erforderlich. Ein heruntergeladenes ZIP zuerst entpacken.
3. Sprache, Währung und Akzent wählen und die erste Wette erfassen. Ein getrennter Modus mit Beispieldaten ist in den Einstellungen verfügbar.

**Voraussetzungen:** Windows 10/11 mit 64 Bit und Microsoft Edge WebView2 Runtime – die Microsoft-Komponente zur Darstellung der Programmoberfläche. AURUM ist eine öffentliche Beta und derzeit nicht digital signiert. [Starthilfe und Windows-Meldungen](GUIDE.de.md#starten).

<details>
<summary><strong>Die Funktionen ansehen</strong></summary>

- **Einzelwetten und Kombis:** getrennte Spiel-/Spielereingabe, passende Spielermärkte und automatische Kombiquote.
- **Gefilterte Kennzahlen:** Wetten, W–L-Bilanz, bisherige Trefferquote, Nettoprofit und offene Wetten folgen deinen Filtern in der Übersicht.
- **Kalender und Kurve:** Tages-, Monats- und Jahresergebnisse einschließlich Verlusttagen; ein interaktiver Profitverlauf mit eigenem Zeitraum.
- **Wettscheine teilen:** einzelne Tipps vor der Abrechnung oder ein eigenes Ergebnisdesign nach der Abrechnung exportieren.
- **AURUM Studio:** Kalender, Profitkurve oder Bilanz als quadratischen Beitrag oder 9:16-Story gestalten.
- **Analyse-Tabs:** Analyseseiten öffnen, Tabs sortieren und eigene Links mit Beschreibung ergänzen.
- **Deine Einstellungen:** Deutsch/Englisch, Akzentfarben, Währungsanzeige und eigene Einsatzfavoriten.
- **Exporte:** Kalender als PNG/PDF, Wettdaten als CSV sowie JSON-Sicherungen und Wiederherstellung.

**Kalender – einzelne Tage im Zusammenhang mit dem Monat sehen.**

![AURUM-Kalender mit Gewinn- und Verlusttagen im Dezember 2024](assets/aurum-calendar.png)

**Studio – eine Grafik für deinen gewählten Zeitraum erstellen.**

![AURUM Studio mit demselben Beispieljournal als Grafik im Story-Format](assets/aurum-studio.png)

Alle Abbildungen verwenden dasselbe Beispieljournal. Sie zeigen die Software, keine Wettempfehlungen und keinen unabhängig geprüften Leistungsnachweis.

</details>

<details>
<summary><strong>Deine Daten und künftige Updates</strong></summary>

Dein Journal liegt getrennt von der Programmdatei:

```text
%LOCALAPPDATA%\AURUM . Wettjournal\Daten\journal.json
```

AURUM benötigt kein Konto und lädt dein Journal nicht in eine AURUM-Cloud hoch. Das Journal funktioniert offline. Externe Analyseseiten benötigen Internet und haben eigene Konten und Datenschutzregeln.

Die lokale Datei ist **nicht verschlüsselt**. Wer Zugriff auf diese Datei hat, kann sie lesen. Automatische lokale Sicherungen sowie manuelle JSON-Backups und Wiederherstellung sind vorhanden. Eine Sicherung im selben Ordner schützt nicht vor dem Verlust des gesamten Geräts.

Vor einem Update ein JSON-Backup exportieren, AURUM schließen und die Programmdatei ersetzen. Dein Journal bleibt im Datenordner. Beachte mögliche versionsbezogene Hinweise in den Patchnotes.

[Zur Anleitung für Daten und Updates](GUIDE.de.md#daten-und-updates).

</details>

## Offen entwickelt

Entwickelt von [RhypeDE](https://github.com/RhypeDE). AURUM ist eine öffentliche Beta: Verfolge [Versionen und Änderungen](https://github.com/RhypeDE/AURUM-Bet-Tracker/releases), sieh dir den [Quellcode unter app/](../app) an oder [melde ein Problem](https://github.com/RhypeDE/AURUM-Bet-Tracker/issues) mit Versionsnummer und Schritten zum Nachstellen. Persönliche Journaldaten gehören nicht in öffentliche Fehlermeldungen.

[MIT-Lizenz](../LICENSE) · [Fremdkomponenten](../Lizenzen) · [Build- und Prüfhinweise](../app/DEVELOPMENT.md)
