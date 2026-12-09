<div align="center">

<h1>AURUM</h1>

<p><strong>Dein privates Wettjournal.</strong><br>Jede Wette. Jedes Ergebnis.</p>

<p><code>Windows · 64 Bit</code> &nbsp; <code>Deutsch / English</code> &nbsp; <code>Open Source · MIT</code></p>

<p>
  <a href="#schnellstart"><strong>Erste Schritte</strong></a>
  &nbsp; · &nbsp;
  <a href="./AURUM.exe?raw=true">AURUM.exe herunterladen</a>
  &nbsp; · &nbsp;
  <a href="./AURUM-Quellcode.zip?raw=true">Quellcode herunterladen</a>
</p>

<p><sub>Aktuelle Version: 4.8.0 Beta 8</sub></p>

</div>

---

## Deine Wetten. Dein Überblick.

AURUM ist ein lokales Wettjournal für Windows. Erfasse Einzel- und Kombiwetten,
verfolge deine Bilanz und sieh im Kalender, wie sich einzelne Tage, Monate und
das gesamte Jahr entwickelt haben.

Eine ruhige Oberfläche, anpassbare Akzentfarben und klar gegliederte Ansichten
halten deine Ergebnisse im Mittelpunkt. Das Journal funktioniert ohne eigenes
AURUM-Konto und ohne laufenden Server.

## Funktionen

| Bereich | Was du damit machen kannst |
| :--- | :--- |
| **Übersicht** | Anzahl deiner Wetten, W–L-Bilanz, Trefferquote, Nettoprofit und offene Wetten auf einen Blick. |
| **Einzel- & Kombiwetten** | Wetten erfassen, bearbeiten und duplizieren. Kombis mit 2–20 Tipps und automatischer Gesamtquote anlegen. |
| **Schnelle Ergebnisse** | Offene Einzelwetten und Kombitipps per **W**, **L** oder **S** abrechnen. Bestehende Ergebnisse über „Bearbeiten“ korrigieren. |
| **Kalender** | Tagesergebnisse, Monatsbilanz, Winning Days und Jahresübersicht ansehen. Einen Tag anklicken, um seine Wetten zu öffnen. |
| **Profitverlauf** | Eine interaktive Gewinnkurve mit Tageswerten und Gesamtstand öffnen. Der Chart hat einen eigenen Zeitraumfilter. |
| **Filter** | Nach Suchbegriff, Sportart, Ergebnis und Zeitraum filtern. Aktive Filter einzeln über ihre Labels entfernen. |
| **Exporte & Backups** | Kalender als PNG oder PDF und Wettdaten als CSV exportieren. Das Journal über JSON sichern oder wiederherstellen. |
| **Personalisierung** | Zwischen Deutsch und Englisch wechseln sowie aus 14 Akzentfarben und 10 Währungen wählen. |
| **Analysen** | Analyseseiten in eigenen Tabs öffnen, Tabs umsortieren und persönliche Webseiten ergänzen. |

**Die Kennzahlen der Übersicht folgen deinen aktiven Wettfiltern.** Der
Profitverlauf verwendet seine eigene Auswahl und startet bei jedem Öffnen mit
„Gesamter Zeitraum“.

## Schnellstart

### Voraussetzungen

- **Windows 10 oder Windows 11 mit 64 Bit**
- **Microsoft Edge WebView2 Runtime**

Falls die Runtime fehlt, zeigt AURUM beim Start einen Hinweis und bietet die
[offizielle Microsoft-Downloadseite](https://developer.microsoft.com/microsoft-edge/webview2/) an.

### AURUM starten

1. Lade dieses Repository als ZIP herunter und entpacke es vollständig. So bleiben
   die EXE, die LICENSE-Datei und der Lizenzen-Ordner zusammen.
2. Öffne den entpackten Ordner und starte **AURUM.exe**.
3. Wähle bei der Ersteinrichtung deine **Sprache, Akzentfarbe und Währung**.
4. Klicke auf **„Neue Wette“** und lege deinen ersten Eintrag an.

Eine Installation von AURUM ist nicht erforderlich. Starte die EXE aus dem
entpackten Ordner, nicht direkt im ZIP. Möchtest du die Oberfläche zuerst
ausprobieren, findest du in den Einstellungen eine Demo mit separaten
Beispieldaten.

> [!IMPORTANT]
> **AURUM befindet sich in der Beta.** Die EXE ist nicht digital signiert.
> Frühere Antivirusmeldungen sind noch nicht abschließend geklärt; für diese
> Version liegt keine unabhängige Malware-Freigabe vor. Automatisierte Tests
> ersetzen keinen Sicherheitscheck. Die native Windows-/WebView2-Praxisabnahme
> steht ebenfalls noch aus. Schutzprogramme bitte nicht zur Umgehung von
> Warnungen abschalten.

## So funktioniert dein Journal

### Wetten eintragen und abrechnen

Erfasse Datum, Sportart, Spieler oder Match, Wettmarkt, deinen konkreten Tipp,
Quote und Einsatz. Bei einer Kombi hat jeder Tipp seine eigenen Angaben; der
Schein verwendet einen gemeinsamen Einsatz.

| Kürzel | Bedeutung |
| :---: | :--- |
| **W** | Gewonnen |
| **L** | Verloren |
| **S** | Storniert / Push — Einsatz zurück |

Bei einem Cashout oder einem abweichenden Ergebnis kannst du über
**„Profit Override“** den tatsächlichen **Nettoprofit nach Einsatz** erfassen.
Trage dort nicht die gesamte Auszahlung ein.

### Zahlen richtig einordnen

- **Gewonnen:** Einsatz × (Quote − 1)
- **Verloren:** −Einsatz
- **Offen oder storniert:** kein realisierter Profit
- **Trefferquote:** Gewinne ÷ (Gewinne + Verluste) × 100

Die Trefferquote beschreibt vergangene Ergebnisse. Sie ist keine Vorhersage
für die nächste Wette. Ein Wechsel der Journalwährung rechnet vorhandene Beträge
nicht um; er ändert ihre Währungskennzeichnung und Darstellung.

## Daten, Backups & Updates

### Wo liegen meine Daten?

Dein Journal wird lokal in deinem Windows-Benutzerkonto gespeichert:

```text
%LOCALAPPDATA%\AURUM-Desktop\Daten\journal.json
```

Über **Einstellungen → Datenordner öffnen** erreichst du den Speicherort direkt.
Die Datendatei liegt getrennt von der EXE. Sie wird nicht durch das Kopieren oder
Verschieben des Programmordners übertragen und ist nicht verschlüsselt.

### Wie sichere ich mein Journal?

AURUM legt bei gespeicherten Änderungen automatische lokale Sicherungen an.
Eine zusätzliche JSON-Datei kannst du über die Einstellungen exportieren und
später über **„Backup hochladen“** wieder einlesen. Bewahre gelegentlich eine
Kopie auf einem anderen Datenträger auf: Sicherungen auf derselben Festplatte
schützen nicht vor deren Ausfall.

### Wie spiele ich ein Update ein?

1. Exportiere vor dem Update ein JSON-Backup.
2. Schließe AURUM vollständig.
3. Verwende die neue EXE und behalte die mitgelieferten Lizenzdateien dabei.
4. Starte AURUM erneut.

Auf demselben Windows-Benutzerkonto wird das vorhandene Journal wiederverwendet.
Das gilt auch beim Wechsel von einer früheren Setup-Version zur Version ohne
Setup. Für einen anderen PC überträgst du dein JSON-Backup separat.

**Es gibt keine eingebaute Cloud-Synchronisation.** Das Journal funktioniert
offline; geöffnete Analyseseiten nutzen dagegen das Internet und das lokale
Browserprofil von WebView2.

## Analyseseiten

Neue Einrichtungen beginnen mit diesen fünf Anbietern:

**Flashscore · OddsFilter · RotoWire · StatIQ · Backed By Stats**

Über **„Analysen verwalten“** kannst du eigene öffentliche HTTPS-Webseiten
hinzufügen, Namen und Adressen bearbeiten sowie die Reihenfolge ändern.
Gespeicherte persönliche Listen bleiben bei Updates erhalten. Outlier gehört
nicht mehr zur neuen Standardliste, kann aber weiterhin manuell ergänzt werden.

Die Webseiten sind unabhängige Angebote ihrer jeweiligen Betreiber. Ein Link
oder eine manuell ergänzte Seite bedeutet keine Partnerschaft oder Genehmigung
des Anbieters. Dessen Zugangs- und Nutzungsbedingungen gelten weiterhin.

## Fehler melden

Wenn du einen Fehler findest, beschreibe ihn möglichst konkret:

- Verwendete AURUM-Version und Windows-Version
- Schritte, mit denen sich der Fehler nachstellen lässt
- Erwartetes und tatsächlich beobachtetes Verhalten
- Falls hilfreich: ein Screenshot mit unkenntlich gemachten persönlichen Angaben

Nutze dafür den **Issues-Bereich dieses Repositorys**, sofern er aktiviert ist.
Bitte lade keine vollständigen Journaldateien, Backups, Browserprofile,
Zugangsdaten oder unbearbeiteten Protokolle öffentlich hoch.

## Quellcode & Lizenz

Der vollständige Quellcode wird in diesem Repository als
[AURUM-Quellcode.zip](./AURUM-Quellcode.zip?raw=true) bereitgestellt. Nach dem
Entpacken findest du dort die Hinweise zum Bauen und Prüfen der Anwendung.

Der eigene AURUM-Code steht unter der **[MIT-Lizenz](./LICENSE)**.
Verwendete Fremdkomponenten behalten ihre jeweiligen Lizenzen und
Copyright-Hinweise im **[Lizenzen-Ordner](./Lizenzen)**. Bitte belasse diese
Hinweise beim Programm, wenn du es weitergibst.

---

<div align="center">
<strong>AURUM</strong><br>
<sub>Jede Wette. Jedes Ergebnis.</sub>
</div>
