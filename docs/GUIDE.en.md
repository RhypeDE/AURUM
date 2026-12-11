**English** · [Deutsch](GUIDE.de.md) · [Back to overview](../README.md)

# AURUM · User guide

**Your private betting journal.**
Every bet. Every result.

Windows 10/11 · 64-bit · Deutsch / English · Free · Open source (MIT)

**Version v0.1.0-beta.5** · [Release notes](../RELEASE_NOTES.md)

AURUM is a local journal for singles and accumulators. Record your selections, review your results and use the calendar to see how individual days, months and the year have developed.

## AURUM Studio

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

## Match and player entry

Choose **Match bet** to enter home and away teams separately. AURUM builds `Home - Away`; exported cards align the separator above the selection. Choose **Player bet** for one name and the available player statistics for that sport. Enter Over/Under and a line for statistical picks. Match-result markets are labeled **1x2**.

Each accumulator leg has its own match/player setting. Compatible picks survive sport changes, and separate drafts are restored on role changes. The automatic accumulator quote is rounded to two decimal places for new slips. AURUM retains historical precision when an old slip is left unchanged.

Use the Share action in a bet row for a PNG of the individual pick. Settled bets use a distinct result layout with net profit or loss. The action exports the recorded data; it does not change the journal or post to a social account.

## Bet slip preview · Beta 6

Click a match, player or accumulator title in the tracker to preview its exact
shareable card, then choose **Download PNG**. Pending and settled slips retain
their separate designs. The pencil edits; the share icon saves directly; the
separate tips button expands accumulators. Close with the button, Escape or the
background to restore your scroll position and focus. Preview/export do not
modify your bets. Save the PNG and upload it yourself to your channel or feed.

## Features

- **Overview:** Bet count, W–L record, win rate, net profit and pending bets. Metrics follow your bet-list filters.
- **Singles and accumulators:** Add, edit, share and settle entries. Accumulators support 2–20 legs and automatic total odds.
- **Calendar:** Daily results, monthly record, winning days and annual summary. Select a day to open its bets.
- **Profit history:** Interactive curve with its own date filter and daily hover values.
- **Studio:** Create result graphics as PNG files.
- **Personalization:** German/English, accent colors, journal currency and custom stake favorites.
- **Research:** Personal websites with descriptions, retained tabs and adjustable order.
- **Exports and backups:** Calendar PNG/PDF, CSV export and JSON backup/restore.

## Get started

1. Open **[Releases](https://github.com/RhypeDE/AURUM-Bet-Tracker/releases)**, select a version and download **AURUM.exe**. If supplied as a ZIP, extract it first.
2. Run **AURUM.exe**; no installer is needed.
3. Choose your language, accent and currency, then start your journal.

Microsoft Edge WebView2 Runtime must be installed. It is the Microsoft component that displays the app interface. If it is missing, use the [official Microsoft download page](https://developer.microsoft.com/en-us/microsoft-edge/webview2/#download-section). New users see onboarding. Demo mode in Settings uses separate example data. The journal works offline; external research websites require internet access. This beta is unsigned.

<details>
<summary>Setup and first-bet screenshots</summary>

![AURUM first-run preferences](assets/start-setup.png)

![AURUM match entry with separate home and away teams](assets/start-entry.png)

These are example screens from the app interface, not Windows security dialogs.

</details>

### Windows messages and checksums

The beta is currently unsigned. Review any Windows or antivirus warning before continuing and report the exact message through [Issues](https://github.com/RhypeDE/AURUM-Bet-Tracker/issues) if you need help. Do not treat either a warning or a clean scan as conclusive proof about a file. When a release provides a checksum, matching it confirms that your file has the published bytes; it does not certify safety.

## Data and updates

The normal journal is stored separately from the executable:

```text
%LOCALAPPDATA%\AURUM . Wettjournal\Daten\journal.json
```

Export a JSON backup and close AURUM before replacing the executable. **Beta 6 retains the existing data folder and version-5 journal format.** Existing entries remain readable; ambiguous legacy descriptions are not blindly split. Studio previews and PNG exports do not write bets. Exports from demo mode are labeled as example data.

Previous test-lab data under `%LOCALAPPDATA%\AURUM Testlabor` remains separate. This build does not automatically adopt it. If needed, export a JSON backup there and deliberately import it into the normal journal.

The local file is not encrypted. Automatic local backups and JSON export/import are available. There is no cloud synchronization or dedicated AURUM account. The selected currency labels the amounts; changing currency does not convert numeric values.

## Development and license

The full source and included dependencies are available under [app/](../app). See [DEVELOPMENT.md](../app/DEVELOPMENT.md) and [TESTBERICHT.txt](../app/TESTBERICHT.txt) for build and verification details. Windows x64 builds and automated checks do not replace practical acceptance on your Windows/WebView2 system.

Original AURUM code: [MIT license](../LICENSE). Third-party components and local changes: [Lizenzen](../Lizenzen) and [vendor](../app/vendor). Research websites are operated by independent providers.

## Screenshots

The updated documentation images show the Beta 5 interface with historical December 2024 fixtures and illustrative picks and stakes. [Details and sources](EXAMPLE_DATA.md). They were captured in a browser preview with an isolated in-memory bridge, not by running the Windows executable. No personal journal was read.

