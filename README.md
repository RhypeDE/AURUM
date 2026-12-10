<p align="center"><strong>English</strong> · <a href="docs/README.de.md">Deutsch</a></p>

<p align="center"><img src="docs/assets/aurum-logo.svg" width="44" height="44" alt="AURUM logo"></p>
<h1 align="center">AURUM</h1>
<p align="center"><strong>Your betting record. Without spreadsheets.</strong></p>

Log singles and accumulators. AURUM calculates your net profit or loss, builds your calendar and turns your entries into graphics you can share.

**Free for Windows · No AURUM account · No subscription · Stored locally**

<p><a href="https://github.com/RhypeDE/AURUM-Bet-Tracker/releases"><strong>View releases</strong></a> &nbsp;·&nbsp; <a href="docs/GUIDE.en.md">Getting started</a> &nbsp;·&nbsp; <a href="RELEASE_NOTES.md">What's new</a> &nbsp;·&nbsp; <a href="https://github.com/RhypeDE/AURUM-Bet-Tracker/issues">Report an issue</a></p>

![AURUM showing individual picks, losing days and a modest positive example record](docs/assets/aurum-overview.png)

<sub>Beta 5 interface · Historical December 2024 fixtures and archived odds · Picks and stakes are illustrative, not verified personal results. <a href="docs/EXAMPLE_DATA.md">About the examples</a></sub>

## From entry to export

| 1. Record your bet | 2. Set the result | 3. Use your record |
| :--- | :--- | :--- |
| Choose a match or player, then enter your pick, odds and stake. Combine 2–20 legs when needed. | Mark a win, loss or void. AURUM calculates net profit and updates the relevant totals. | Check your calendar or interactive profit curve. Export a pick card or Studio graphic as PNG. |

You enter the bets and outcomes. AURUM handles the calculations, daily summaries and layout—there are no spreadsheet formulas to maintain.

## Start in three steps

1. Open **[Releases](https://github.com/RhypeDE/AURUM-Bet-Tracker/releases)** and download **AURUM.exe** from the version you want.
2. Run the file; no AURUM installer is needed. Extract it first if you downloaded a ZIP.
3. Choose your language, currency and accent, then add your first bet. A separate sample-data mode is available in Settings.

**Requirements:** Windows 10/11, 64-bit, and Microsoft Edge WebView2 Runtime—the Microsoft component used to display the app interface. AURUM is a public beta and is currently unsigned. [Startup help and Windows messages](docs/GUIDE.en.md#get-started).

<details>
<summary><strong>Explore the features</strong></summary>

- **Singles and accumulators:** separate match/player entry, sport-specific player markets and automatic accumulator odds.
- **Filtered totals:** bet count, W–L record, historical win rate, net profit and pending bets follow your overview filters.
- **Calendar and curve:** daily, monthly and yearly results, including losing days; an interactive profit curve with its own date range.
- **Shareable cards:** export an individual pick before settlement or a distinct result card after settlement.
- **AURUM Studio:** calendar, profit curve or record graphics as square posts or 9:16 stories.
- **Research tabs:** open your analysis websites, reorder tabs and add personal links with descriptions.
- **Your preferences:** English/German, accent themes, currency labels and custom stake favorites.
- **Exports:** calendar PNG/PDF, bet CSV and JSON backup/restore.

**Calendar — see individual days in the context of the month.**

![AURUM calendar with both profitable and losing days in December 2024](docs/assets/aurum-calendar.png)

**Studio — create a graphic from the period you choose.**

![AURUM Studio showing the same example journal in a story-format graphic](docs/assets/aurum-studio.png)

All screenshots use the same illustrative journal. They demonstrate the software, not betting advice or independently verified performance.

</details>

<details>
<summary><strong>Your data and future updates</strong></summary>

Your journal is stored separately from the executable:

```text
%LOCALAPPDATA%\AURUM . Wettjournal\Daten\journal.json
```

AURUM does not require an account or upload the journal to an AURUM cloud. The journal works offline; external research websites require internet access and have their own accounts and privacy policies.

The local file is **not encrypted**. Someone with access to that file can read it. Automatic local backups and manual JSON export/restore are available; a backup in the same folder does not protect against losing the whole device.

Before updating, export a JSON backup, close AURUM and replace the executable. Your journal remains in its data folder. Check the release notes for any version-specific migration instructions.

[Read the data and update guide](docs/GUIDE.en.md#data-and-updates).

</details>

## Built in the open

Developed by [RhypeDE](https://github.com/RhypeDE). AURUM is a public beta: follow the [releases and changes](https://github.com/RhypeDE/AURUM-Bet-Tracker/releases), inspect the [source in app/](app), or [report a problem](https://github.com/RhypeDE/AURUM-Bet-Tracker/issues) with your version and steps to reproduce it. Please leave private journal data out of public reports.

[MIT license](LICENSE) · [Third-party notices](Lizenzen) · [Build and verification notes](app/DEVELOPMENT.md)
