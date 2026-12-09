<div align="center">

<h1>AURUM</h1>

<p><strong>Dein privates Wettjournal.</strong><br>Jede Wette. Jedes Ergebnis.</p>

<p><code>Windows · 64 Bit</code> &nbsp; <code>Deutsch / English</code> &nbsp; <code>Open Source · MIT</code></p>

<p>
  <a href="#schnellstart"><strong>Erste Schritte</strong></a>
  &nbsp; · &nbsp;
  <a href="#funktionen">Funktionen</a>
  &nbsp; · &nbsp;
  <a href="./RELEASE_NOTES.md">Versionshinweise</a>
</p>

<p><sub>Aktuelle Version: v0.1.0-beta.3</sub></p>

</div>

---

## Deine Wetten. Dein Überblick.

AURUM ist ein lokales Wettjournal für Windows. Erfasse Einzel- und Kombiwetten,
verfolge deine Bilanz und sieh im Kalender, wie sich einzelne Tage, Monate und
das gesamte Jahr entwickelt haben.

Eine ruhige Oberfläche, anpassbare Akzentfarben und klar gegliederte Ansichten
halten deine Ergebnisse im Mittelpunkt. Das Journal funktioniert ohne eigenes
AURUM-Konto und ohne laufenden Server.

## Neu in v0.1.0-beta.3

Moderne Auswahlmenüs, stabile Filter und flüssige Kennzahlen. Dazu kommen eigene
Datumswähler, kompaktere Einstellungen und eine klarere Gewinntage-Anzeige im
Kalender. Die Menüvorbereitung verbessert das erste Öffnen der Filter.

## Funktionen

| Bereich | Was du damit machen kannst |
| :--- | :--- |
| **Übersicht** | Anzahl deiner Wetten, W–L-Bilanz, Trefferquote, Nettoprofit und offene Wetten auf einen Blick. |
| **Einzel- & Kombiwetten** | Wetten erfassen, bearbeiten und duplizieren. Kombis mit 2–20 Tipps und automatischer Gesamtquote anlegen. |
| **Schnelle Ergebnisse** | Offene Einzelwetten und Kombitipps per **W**, **L** oder **S** abrechnen. Bestehende Ergebnisse über „Bearbeiten“ korrigieren. |
| **Kalender** | Tagesergebnisse, Monatsbilanz, Gewinntage und Jahresübersicht ansehen. Einen Tag anklicken, um seine Wetten zu öffnen. |
| **Profitverlauf** | Eine interaktive Gewinnkurve mit Tageswerten und Gesamtstand öffnen. Der Chart hat einen eigenen Zeitraumfilter. |
| **Filter** | Ab drei Zeichen nach Suchbegriff sowie nach Sportart, Ergebnis und Zeitraum filtern. Aktive Filter einzeln über ihre Labels entfernen. |
| **Exporte & Backups** | Kalender als PNG oder PDF und Wettdaten als CSV exportieren. Das Journal über JSON sichern oder wiederherstellen. |
| **Personalisierung** | Deutsch und Englisch, 14 Akzentfarben im Karussell, 10 Währungen und kompakte, frei anpassbare Einsatzfavoriten. |
| **Analysen** | Analyseseiten in Tabs öffnen, umsortieren und persönliche Webseiten mit eigener Beschreibung ergänzen. |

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

1. Lade das vollständige Programmpaket der gewünschten Version im Bereich **Releases**
   herunter und entpacke es vollständig. So bleiben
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

### Deine Einsatzfavoriten

Unter **Einstellungen → Deine Einsatzfavoriten** passt du die gesamte Zeile
mit den Schnellbeträgen an: hinzufügen, bearbeiten, entfernen und umsortieren.
Bis zu zwölf verschiedene Beträge sind möglich, auch mit Nachkommastellen.
Eine leere Liste blendet die Zeile aus. **„Vorlage verwenden“** lädt die neun
vorgegebenen Beträge; **„Favoriten speichern“** übernimmt die Änderungen.
Die Favoriten bleiben lokal gespeichert und sind im JSON-Backup enthalten.

Unter **„Über AURUM“** findest du die installierte Version, Lizenz und die
Versionshinweise direkt in der Anwendung.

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
%LOCALAPPDATA%\AURUM . Wettjournal\Daten\journal.json
```

Über **Einstellungen → Datenordner öffnen** erreichst du den Speicherort direkt.
Die Datendatei liegt getrennt von der EXE. Sie wird nicht durch das Kopieren oder
Verschieben des Programmordners übertragen und ist nicht verschlüsselt.

### Datenordner beim Update auf Beta 2

Beim ersten Start von v0.1.0-beta.3 wird der bisherige Ordner
`%LOCALAPPDATA%\AURUM-Desktop` vollständig in **AURUM . Wettjournal** umbenannt.
Journal, Backups, gespeicherte Analysen und lokale Browserprofile werden
übernommen. Es werden keine zwei befüllten Ordner automatisch zusammengeführt.
Falls beide bereits Daten enthalten oder der Umzug scheitert, stoppt AURUM mit
einem Hinweis und überschreibt die vorhandenen Daten nicht.

Exportiere vor dem Wechsel ein JSON-Backup, schließe alle AURUM-Fenster und
verwende nach der Übernahme ausschließlich die neue EXE. Ältere EXEs kennen
nur den alten Speicherort. Der Umzug muss noch unter Windows mit einem echten
Profil praktisch geprüft werden; die automatisierten Migrationstests bestehen.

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
hinzufügen, Namen und Adressen bearbeiten sowie die Reihenfolge ändern sowie eigene Beschreibungen mit bis zu 160 Zeichen
hinterlegen. Eigene Beschreibungen bleiben beim Sprachwechsel unverändert.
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
`AURUM-Quellcode.zip` bereitgestellt. Nach dem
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
