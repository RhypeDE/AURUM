**English** · [Deutsch](GUIDE.de.md) · [Back to overview](../README.md)

# AURUM · User guide

**Your private betting journal.**
Every bet. Every result.

Windows 10/11 · 64-bit · Deutsch / English · Free · Open source (MIT)

**Version v0.1.0-beta.4** · [Release notes](../RELEASE_NOTES.md)

AURUM is a local journal for singles and accumulators. Record your selections, review your results and use the calendar to see how individual days, months and the year have developed.

## New: AURUM Studio

Open **Studio** below the overview metrics to design a shareable result graphic:

| Setting | Options |
| :--- | :--- |
| Template | Calendar, profit curve or record summary |
| Period | Day, Monday–Sunday week or month; independent of overview filters |
| Format | Square post at 1080 × 1080 or story at 1080 × 1920 |
| Appearance | Journal accent, green W / red L / yellow P; optional hidden monetary amounts |
| Export | Local PNG file with AURUM branding always included |

The story templates use dedicated layouts, large metrics, readable cards and a bounded chart area. Weekly ranges are localized, for example **07/12/2026 – 13/12/2026** in English. The curve ends at the last recorded result in the selected period rather than extending artificially through the rest of the month. “Fit” and “100 %” help you inspect the preview.

The record template also displays the existing ROI calculation: net profit relative to settled stake. It shows a dash when there is no settled stake. Graphics represent manually recorded results, not independently verified performance or a prediction.

## Features

- **Overview:** Bet count, W–L record, win rate, net profit and pending bets. Metrics follow your bet-list filters.
- **Singles and accumulators:** Add, edit, duplicate and settle entries. Accumulators support 2–20 legs and automatic total odds.
- **Calendar:** Daily results, monthly record, winning days and annual summary. Select a day to open its bets.
- **Profit history:** Interactive curve with its own date filter and daily hover values.
- **Studio:** Create result graphics as PNG files.
- **Personalization:** German/English, accent colors, journal currency and custom stake favorites.
- **Research:** Personal websites with descriptions, retained tabs and adjustable order.
- **Exports and backups:** Calendar PNG/PDF, CSV export and JSON backup/restore.

## Get started

1. Open **[Releases](https://github.com/RhypeDE/AURUM/releases)**, select a version and download **AURUM.exe**. If supplied as a ZIP, extract it first.
2. Run **AURUM.exe**; no installer is needed.
3. Choose your language, accent and currency, then start your journal.

Microsoft Edge WebView2 Runtime must be installed. New users see onboarding. Demo mode in Settings uses separate example data. The journal works offline; external research websites require internet access. This beta is unsigned.

## Data and updates

The normal journal is stored separately from the executable:

```text
%LOCALAPPDATA%\AURUM . Wettjournal\Daten\journal.json
```

Export a JSON backup and close AURUM before replacing the executable. **Beta 4 uses the same data folder and journal format as Beta 3.** Accounting, local storage and native research controls are unchanged from Beta 3. Studio previews and PNG exports do not write bets. Exports from demo mode are labeled as example data.

Previous test-lab data under `%LOCALAPPDATA%\AURUM Testlabor` remains separate. This build does not automatically adopt it. If needed, export a JSON backup there and deliberately import it into the normal journal.

The local file is not encrypted. Automatic local backups and JSON export/import are available. There is no cloud synchronization or dedicated AURUM account. The selected currency labels the amounts; changing currency does not convert numeric values.

## Development and license

The full source and included dependencies are provided in the source package. See DEVELOPMENT.md and TESTBERICHT.txt for build and verification details. Windows x64 builds and automated checks do not replace practical acceptance on your Windows/WebView2 system.

Original AURUM code: MIT license in LICENSE. Third-party components and local changes: Lizenzen and vendor in the source package. Research websites are operated by independent providers.

## Screenshots

The repository images use the unmodified Beta 4 interface and its built-in demo. They were captured in a browser preview with an isolated in-memory bridge, not by running the Windows executable. No personal journal was read.
