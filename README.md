<p align="center"><strong>English</strong> &nbsp;·&nbsp; <a href="docs/README.de.md">Deutsch</a></p>

<p align="center"><img src="docs/assets/aurum-readme-hero-en.svg" width="100%" alt="AURUM — Your betting record. Without spreadsheets."></p>

<p align="center"><strong>AURUM is a free bet tracker for Windows.</strong><br>Log singles and accumulators. Get your net profit, a daily results calendar<br>and post-ready bet images for Telegram, X or Instagram.</p>

<p align="center"><strong>No AURUM account &nbsp;·&nbsp; No subscription &nbsp;·&nbsp; Stored locally</strong></p>

<p align="center"><a href="https://github.com/RhypeDE/AURUM-Bet-Tracker/releases/download/v0.1.0-beta.6/AURUM.exe"><img src="docs/assets/download-windows-en.svg" width="300" height="57" alt="Download AURUM.exe for Windows"></a></p>
<p align="center"><sub>v0.1.0-beta.6 &nbsp;·&nbsp; Windows 10/11 &nbsp;·&nbsp; 64-bit &nbsp;·&nbsp; No installer</sub></p>
<p align="center"><a href="https://github.com/RhypeDE/AURUM-Bet-Tracker/releases">All releases</a> &nbsp;·&nbsp; <a href="docs/GUIDE.en.md">Getting started</a> &nbsp;·&nbsp; <a href="https://github.com/RhypeDE/AURUM-Bet-Tracker/issues">Feedback &amp; issues</a></p>

[![AURUM Bet Tracker: individual bets, daily records and filtered totals](docs/assets/aurum-overview.png)](docs/assets/aurum-overview.png)

<sub>Illustrative picks and stakes on historical December 2024 fixtures, including losing days. This is a product example, not verified betting performance. <a href="docs/EXAMPLE_DATA.md">About the examples</a> · Click the screenshot to enlarge.</sub>

## Your bet. Ready to post.

**Turn an entry into a shareable image with one click on the share icon.** No screenshot cropping or separate design tool needed. Save the PNG, then post it to your channel, group or feed.

- **Before the result:** a clean pick card with the matchup or player, date, selection, odds and stake.
- **After settlement:** a distinct result card with the outcome and net profit or loss.
- **Singles and accumulators:** all legs, individual odds, total odds and the shared stake stay together.

<p align="center"><a href="docs/assets/share-pick-en.png"><img align="top" src="docs/assets/share-pick-en.png" width="48%" alt="Example pick card before settlement: Chelsea against Aston Villa, Chelsea to win, odds 1.70 and a €40 stake"></a> <a href="docs/assets/share-result-en.png"><img align="top" src="docs/assets/share-result-en.png" width="48%" alt="Example settled card for the same pick: won, with €28 net profit"></a></p>

<sub>Left: pick card · Right: settled result card. Same historical example, illustrative stake. Both are PNGs from AURUM’s actual exporter. Click either to enlarge.</sub>

**New in Beta 6:** click a match, player or accumulator title to preview the exact card and download it from the preview. Editing stays on the pencil; closing returns you to the same scroll position.

**Your journal’s accent, currency and language carry through.** AURUM branding is included. For daily, weekly or monthly recaps, Studio also creates square posts and 9:16 stories.

## Record. Review. Share.

| Enter your bets | Understand your results | Create your graphics |
| :--- | :--- | :--- |
| Match or player bets, your pick, odds and stake. Combine 2–20 legs with automatic total odds. | Set a win, loss or void. Your W–L record, net profit, calendar and interactive profit curve update automatically. | Export a pick card before settlement or a result card with net profit/loss. Use Studio for square posts and 9:16 stories. |

**Also included:** filters, research tabs with your own links, stake favorites, accent themes, English/German, currency selection, calendar PNG/PDF, bet CSV and JSON backups.

## Open the app. Make your first entry.

1. **[Download AURUM.exe](https://github.com/RhypeDE/AURUM-Bet-Tracker/releases/download/v0.1.0-beta.6/AURUM.exe)** and save it on your PC.
2. Open it, then choose your language, currency and accent. No AURUM setup or account is required.
3. Add a bet and enter its result when settled. A separate demo in Settings lets you explore with sample data.

**Requirements:** Windows 10/11, 64-bit, and Microsoft Edge WebView2 Runtime, the Microsoft component that displays the interface. **Public beta · Currently unsigned.** [Startup help and Windows messages](docs/GUIDE.en.md#get-started).

<details>
<summary><strong>See the calendar and AURUM Studio</strong></summary>

**Your month, day by day.** Inspect daily profit/loss, winning days and the monthly record. Click a date to see its bets.

![AURUM calendar with profitable and losing days](docs/assets/aurum-calendar.png)

**A graphic from your own record.** Studio creates calendar, profit-curve or record graphics for a day, week or month. Choose a square post or a 9:16 story; hide money amounts if you prefer.

![AURUM Studio creating a story-format graphic](docs/assets/aurum-studio.png)

All screenshots use the same illustrative journal. They demonstrate the software, not betting advice.

</details>

<details>
<summary><strong>Your data, backups and app updates</strong></summary>

Your journal is stored separately from AURUM.exe:

```text
%LOCALAPPDATA%\AURUM . Wettjournal\Daten\journal.json
```

The journal works offline and is not uploaded to an AURUM cloud. External research sites need internet access and use their own accounts and privacy policies. The local journal file is **not encrypted**: anyone who can access that file can read it.

Automatic local backups and manual JSON export/restore are available. Keep a separate backup outside this folder if you want protection against device loss.

To update, export a JSON backup, fully close AURUM and replace the executable. Your journal stays in its data folder. [Data and update guide](docs/GUIDE.en.md#data-and-updates).

</details>

---

Built by [RhypeDE](https://github.com/RhypeDE) · [Release notes](RELEASE_NOTES.md) · [Source code](app) · [MIT license](LICENSE) · [Third-party notices](Lizenzen)

AURUM records your bets; it does not place them or predict future wins. Historical win rate describes past results.
