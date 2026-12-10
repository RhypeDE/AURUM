# AURUM v0.1.0-beta.4

AURUM Studio und zweisprachige Dokumentation / AURUM Studio and bilingual documentation

<details>
<summary>Deutsch</summary>

**Neu**

- AURUM Studio: Kalender, Profitkurve und Bilanz für Tag, Woche oder Monat als PNG exportieren.
- Eigener Zeitraum unabhängig von den Filtern der Übersicht.
- Beitragsformat 1080 × 1080 und überarbeitete Story-Layouts mit 1080 × 1920 Pixeln: große Kennzahlen, passende Kalenderfelder und kompakter Diagrammbereich.
- Deutsche Wochenbereiche mit TT.MM.JJJJ. W grün, L rot, P gelb.
- AURUM-Branding ist immer Bestandteil der Grafik; die Option zum Ausblenden entfällt. Geldbeträge können weiterhin verborgen werden.
- Die Kurve endet am letzten erfassten Ergebnis im gewählten Zeitraum. Höchster und tiefster Stand ergänzen die Darstellung.
- Vorschau einpassen oder in 100 % kontrollieren.
- README auf Deutsch und Englisch mit Sprachwechsel oben. Neue Versionshinweise ebenfalls zweisprachig.

**Update**

Ein JSON-Backup exportieren, AURUM schließen und die neue EXE verwenden. Der normale Datenordner, das Journalformat und die Berechnungen bleiben gegenüber Beta 3 unverändert. Testlabor-Journale bleiben separat und werden nicht automatisch übernommen.

**Prüfstand**

Automatisierte Funktions-, Export-, Sprach- und Layoutprüfungen sowie Windows-x64-Build durchgeführt. Praktische Windows-/WebView2-Abnahme bleibt offen. Kein Setup; weiterhin eine unsignierte Beta.

</details>

<details>
<summary>English</summary>

**New**

- AURUM Studio: export calendar, profit curve and record graphics for a day, week or month as PNG.
- Independent date range, unaffected by overview filters.
- Square posts at 1080 × 1080 and redesigned 1080 × 1920 story layouts with large metrics, properly sized calendar cells and a compact chart area.
- Localized weekly ranges. Green W, red L and yellow P.
- AURUM branding is included in every graphic; the hide-branding option is removed. Monetary amounts can still be hidden.
- Curves end at the last recorded result in the selected period. Highest and lowest balance cards complete the graphic.
- Fit the preview or inspect it at 100 %.
- German and English README files with language links at the top. New release notes are bilingual too.

**Update**

Export a JSON backup, close AURUM and use the new executable. The normal data folder, journal format and accounting remain unchanged from Beta 3. Test-lab journals remain separate and are not adopted automatically.

**Verification**

Automated function, export, language and layout checks and a Windows x64 build have been completed. Practical Windows/WebView2 acceptance remains open. No installer; still an unsigned beta.

</details>

---

# AURUM v0.1.0-beta.3

**Dritte öffentliche Beta · Windows 10/11 · 64 Bit · Ohne Setup**

Dieses Update verbessert die Bedienung von Filtern, Einstellungen und Kalender.
Die fünf Kennzahlen wechseln flüssig vom aktuellen zum neuen Wert.

## Neu und verbessert

- **Moderne Auswahlmenüs:** Einheitliche Menüs mit Akzentfarbe, Auswahlhäkchen,
  weicher Öffnungsanimation und Tastaturbedienung. Sichtbare Menüs werden vor
  dem ersten Klick vorbereitet; aufwendige Unschärfeeffekte entfallen.
- **Stabile Filter:** Suchfeld und Auswahlfelder behalten bei Filterwechseln
  ihre Position und Breite. Die Textsuche beginnt erst ab drei Zeichen.
- **Flüssige Kennzahlen:** Wetten, Bilanz, Trefferquote, Profit und offene Wetten
  wechseln in rund 0,4 Sekunden zum neuen Wert. Schnelle Änderungen setzen am
  sichtbaren Zwischenstand an. Reduzierte Bewegung wird berücksichtigt.
- **Weitere Bedienelemente:** Eigene Datums-/Monatswähler, Tooltips und Textmenüs
  sowie passende Suchfeld- und Zahlensteuerungen im AURUM-Design.
- **Kompaktere Einstellungen:** Akzentfarben als horizontales Karussell, bedienbar
  per Mausrad, Pfeilen und Tastatur. Einsatzfavoriten erscheinen als kompakte
  Liste; die Bearbeitung lässt sich aufklappen.
- **Klarer Einstieg:** „Zum Tracker“ ist die Hauptaktion am Ende der Einrichtung.
  Der Einstiegsabschnitt entfällt in den Einstellungen. Die Übersicht heißt
  jetzt „AURUM - Dein Tracker“.
- **Kalender:** „Winning Days“ heißt auf Deutsch „Gewinntage“. Das Verhältnis
  **X / X** steht in einer Zeile; der Zusatz „entschiedene Tage“ entfällt.
  PNG-/PDF-Exporte übernehmen die Anpassung.

Alle neuen Bedienelemente stehen auf Deutsch und Englisch zur Verfügung.
Windows-Fenstersteuerung, Dateidialoge und externe Analyseseiten behalten ihre
jeweilige System- bzw. Anbieteroberfläche.

## Update

1. Ein JSON-Backup in den Einstellungen exportieren.
2. AURUM vollständig schließen.
3. Das neue Paket entpacken und die neue **AURUM.exe** verwenden.

Dein vorhandenes Journal wird auf demselben Windows-Benutzerkonto weiterverwendet.
Datenpfad, Journalformat und Finanzberechnungen bleiben gegenüber Beta 2 gleich.
Von Beta 1 gilt weiterhin die in Beta 2 dokumentierte Übernahme des Datenordners.

## Prüfstatus

- Die freigegebene Testfassung besteht 31 JavaScript-Suites und Browserprüfungen.
  Der Release-Build erhält zusätzlich Versions-, Sprach- und Layoutprüfungen.
- Der Projektinhaber hat die Testfassung freigegeben. Eine umfassende native
  Windows-/WebView2-Abnahme bleibt separat offen.
- Weiterhin eine Beta ohne digitale Signatur; es liegt keine neue unabhängige
  Sicherheitsfreigabe vor. Keine Cloud-Synchronisation enthalten.

---

# AURUM v0.1.0-beta.2

**Zweite öffentliche Beta · Windows 10/11 · 64 Bit · Ohne Setup**

Dieses Update ergänzt persönliche Einsatzfavoriten, eigene Beschreibungen für
Analyseseiten und Versionsinformationen in den Einstellungen.

## Neu

- **Eigene Einsatzfavoriten:** Die komplette Schnellbetragszeile in den
  Einstellungen gestalten. Beträge hinzufügen, ändern, entfernen und umsortieren;
  bis zu zwölf verschiedene Beträge, auch mit Nachkommastellen. Die Liste kann
  vollständig ausgeblendet und die Vorlage jederzeit wiederhergestellt werden.
- **Kleinere Einsatzbeträge:** Die Vorlage enthält jetzt
  **5, 10, 15, 20, 25, 50, 100, 250 und 500** in der gewählten Journalwährung.
- **Beschreibung für Analyseseiten:** Unter „Analysen verwalten“ einen eigenen
  Text mit bis zu 160 Zeichen eintragen. Er erscheint direkt unter dem Namen
  der Seite. Das funktioniert auch bei bestehenden Einträgen. Eigene Texte
  bleiben beim Sprachwechsel unverändert.
- **Über AURUM:** Version, MIT-Lizenz und ausklappbare lokale Versionshinweise
  direkt in den Einstellungen. Alle neuen Bedienelemente sind auch auf Englisch
  verfügbar.

## Geändert

- Der lokale Datenordner heißt jetzt **AURUM . Wettjournal**.
- Bestehende Daten werden beim ersten Start aus dem bisherigen Ordner
  **AURUM-Desktop** übernommen, einschließlich Journal, Sicherungen,
  gespeicherter Analyseseiten und lokaler Browserprofile.
- Einsatzfavoriten bleiben nach einem Neustart erhalten und sind Bestandteil
  des JSON-Backups. Änderungen werden erst mit „Favoriten speichern“ übernommen.
- Änderungen an einer Analysebeschreibung erhalten bereits geöffnete Tabs.

## Update von v0.1.0-beta.1

1. In der bisherigen Version ein **JSON-Backup exportieren** und separat aufbewahren.
2. **Alle AURUM-Fenster schließen** und kurz warten, bis auch die Browserprozesse
   beendet sind.
3. Das vollständige neue Programmpaket entpacken und die neue **AURUM.exe** starten.
4. Wetten, Bilanz und Analyseseiten prüfen. Nach der Ordnerübernahme bitte nur noch
   die neue EXE verwenden; ältere Versionen kennen den neuen Datenpfad nicht.

Neuer Speicherort:

```text
%LOCALAPPDATA%\AURUM . Wettjournal\Daten\journal.json
```

Falls alter und neuer Ordner bereits Daten enthalten, führt AURUM sie nicht
zusammen und überschreibt nichts. Bei einem Fehler beim Umbenennen bleibt der
alte Datenbestand erhalten; der Start wird mit einem Hinweis abgebrochen.
**Keine Datenordner löschen, um eine solche Meldung zu umgehen.**

## Prüfstatus und bekannte Einschränkungen

- 26 JavaScript-Funktionssuites, native Go-Tests, Windows-x64-Build und die
  Browser-Layoutprüfungen in Deutsch und Englisch bestehen.
- Die praktische Übernahme mit einem echten Windows-/WebView2-Profil steht
  noch aus. Automatisierte Tests ersetzen diese Abnahme nicht.
- Weiterhin eine **Beta ohne digitale Signatur**. Frühere Antivirusmeldungen
  sind noch nicht abschließend geklärt; für diesen Build liegt keine unabhängige
  Malware-Freigabe vor.
- Das Journal bleibt lokal und unverschlüsselt; Cloud-Synchronisation ist nicht
  enthalten. Die Finanzberechnung und das Journalformat bleiben unverändert.

## Rückmeldungen

Bitte AURUM-Version, Windows-Version und die Schritte zum Nachstellen nennen.
Persönliche Angaben aus Screenshots entfernen und keine Journaldateien,
Backups, Browserprofile oder Zugangsdaten öffentlich hochladen.

---

# AURUM v0.1.0-beta.1

**Erste öffentliche Beta · Windows 10/11 · 64 Bit · Ohne Setup**

AURUM bündelt deine Wetten, Ergebnisse und Auswertungen in einem lokalen
Wettjournal. Mit dieser Veröffentlichung beginnt die öffentliche Versionsreihe
bei **v0.1.0-beta.1**.

## Enthaltene Funktionen

- **Deine Bilanz auf einen Blick:** Anzahl der Wetten, W–L-Bilanz, Trefferquote,
  Nettoprofit und offene Wetten. Die Kennzahlen passen sich den Wettfiltern an.
- **Einzel- und Kombiwetten:** Wetten erfassen, bearbeiten und duplizieren;
  Kombis mit 2–20 Tipps und automatischer Gesamtquote anlegen.
- **Schnelle Abrechnung:** Offene Einzelwetten und Kombitipps per W, L oder S
  entscheiden. Ergebnisse lassen sich im Bearbeiten-Fenster korrigieren.
- **Kalender und Jahresübersicht:** Tages- und Monatsprofit, Winning Days sowie
  die Bilanz aller Monate eines Jahres ansehen.
- **Interaktiver Profitverlauf:** Ein kompaktes Fenster mit eigenen Filtern für
  den gesamten Zeitraum, letzte 7/30 Tage, Monat, Jahr oder einen Von-bis-Bereich.
  Jedes Öffnen beginnt mit „Gesamter Zeitraum“.
- **Übersichtliche Filter:** Suche, Sportart, Ergebnis und Zeitraum kombinieren;
  aktive Filter über ihre Labels einzeln entfernen.
- **Exporte und Sicherungen:** Kalender als PNG/PDF, Wettdaten als CSV und das
  Journal als JSON-Backup exportieren. Automatische lokale Sicherungen bleiben
  zusätzlich verfügbar.
- **Persönliche Oberfläche:** Deutsch und Englisch, 14 Akzentfarben und
  10 auswählbare Währungen. Ein Währungswechsel rechnet Beträge nicht um.
- **Analyseseiten in Tabs:** Flashscore, OddsFilter, RotoWire, StatIQ und
  Backed By Stats als neue Standardliste; eigene HTTPS-Seiten ergänzen und
  Tabs umsortieren.
- **Open Source:** Der eigene AURUM-Code steht unter MIT. Die Lizenzhinweise
  der Fremdkomponenten sind weiterhin enthalten.

## Hinweise für bisherige Tester

- Die früheren Bezeichnungen wie „4.8 Beta 8“ waren interne Entwicklungsstände.
  Die neue öffentliche Versionsnummer setzt dein Journal nicht zurück.
- Bestehende Wetten, Einstellungen, Sicherungen und gespeicherte Analyselisten
  werden auf demselben Windows-Benutzerkonto weiterverwendet.
- Outlier ist kein Standardanbieter für neue Einrichtungen. Vorhandene
  gespeicherte Einträge bleiben erhalten; manuelles Hinzufügen ist möglich.
  Die Umstellung auf die öffentliche Versionsreihe fügt Outlier bei neuen
  Einrichtungen auch nach einem Neustart nicht automatisch hinzu.
- In der README gibt es keine direkten Download-Links zur EXE oder zum
  Quellcode-ZIP mehr.

## Voraussetzungen und Start

1. Windows 10 oder Windows 11 mit **64 Bit** und Microsoft Edge WebView2 Runtime
   verwenden.
2. Das Programmpaket vollständig entpacken und **AURUM.exe** starten. Ein
   AURUM-Setup ist nicht erforderlich.
3. Beim ersten Start ohne vorhandenes Journal Sprache, Akzentfarbe und Währung
   auswählen.

Für ein Update AURUM vorher schließen und vorsorglich ein JSON-Backup
exportieren. Die Datendatei liegt weiterhin getrennt von der EXE unter:

```text
%LOCALAPPDATA%\AURUM-Desktop\Daten\journal.json
```

## Bekannte Einschränkungen

- Dies ist eine **Beta**, keine abschließend abgenommene stabile Version.
- Die EXE ist **nicht digital signiert**. Scanmeldungen früherer Builds sind
  noch nicht abschließend geklärt. Für diesen Build liegt keine unabhängige
  Malware-Freigabe vor; Schutzprogramme nicht zur Umgehung von Warnungen abschalten.
- Die native Windows-/WebView2-Praxisabnahme steht noch aus. Automatisierte
  Funktions- und Layouttests ersetzen sie nicht.
- Das Journal bleibt lokal und ist nicht verschlüsselt. Eine Cloud- oder
  geräteübergreifende Synchronisation ist nicht enthalten.
- Analyseseiten benötigen Internet. Zugang, Anmeldung und unterstützte Funktionen
  richten sich nach dem jeweiligen Anbieter und dessen Nutzungsbedingungen.

## Rückmeldungen

Bitte nenne bei einem Fehler die AURUM-Version, deine Windows-Version und die
Schritte zum Nachstellen. Beschreibe, was du erwartet hast und was stattdessen
passiert ist. Entferne persönliche Angaben aus Screenshots und Protokollen und
veröffentliche keine Journaldateien, Backups oder Zugangsdaten.

## Prüfstatus

25 JavaScript-Funktionssuites, native Go-Tests, der Windows-x64-Build und die
Browser-Layoutprüfungen in Deutsch und Englisch wurden erfolgreich ausgeführt.
Die weiterhin offenen Praxis- und Sicherheitsprüfungen sind oben aufgeführt.
