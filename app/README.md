<p align="center"><strong>English</strong> · <a href="README.de.md">Deutsch</a></p>

<p align="center"><img src="docs/assets/aurum-logo.svg" width="48" height="48" alt="AURUM logo"></p>
<h1 align="center">AURUM</h1>
<p align="center"><strong>Your private betting journal for Windows.</strong><br>Every bet. Every result.</p>
<p align="center">Windows 10/11 · Local storage · Free &amp; open source</p>
<p align="center"><a href="https://github.com/RhypeDE/AURUM-Bet-Tracker/releases">Releases</a> · <a href="docs/GUIDE.en.md">User guide</a> · <a href="RELEASE_NOTES.md">What's new</a> · <a href="https://github.com/RhypeDE/AURUM-Bet-Tracker/issues">Feedback</a></p>

![AURUM overview with bet records, profit and filters](docs/assets/aurum-overview.png)

<p align="center"><sub>Original AURUM interface · Built-in demo data</sub></p>

## Track. Review. Share.

| Your bets | Your results | Your content |
| :--- | :--- | :--- |
| Log singles and accumulators. Settle, edit and filter your entries. | See your record, profit curve and calendar at a glance. | Turn results into square posts and stories with AURUM Studio. |

## Get started

1. Open **[Releases](https://github.com/RhypeDE/AURUM-Bet-Tracker/releases)** and choose a version.
2. Download **AURUM.exe** and run it. No installer needed.
3. Choose your language, currency and accent, then add your first bet.

Requires **Windows 10/11, 64-bit**, and **Microsoft Edge WebView2 Runtime**. The beta is unsigned.

<details>
<summary><strong>More features & screenshots</strong></summary>

- Share individual picks and settled results as clean PNG cards.
- Separate match/player entry with sport-specific player markets, also in accumulators.
- Research websites in tabs, including your own links and descriptions.
- German and English, accent themes and personal stake favorites.
- Calendar PNG/PDF, bet CSV and JSON backup/restore.
- A separate demo to explore the app without changing your journal.

**Calendar** — daily results, winning days and the year at a glance.

![AURUM calendar with sample daily results](docs/assets/aurum-calendar.png)

**Studio** — calendar, profit curve or record graphics as PNG; square or 9:16 story.

![AURUM Studio with a story-format result graphic](docs/assets/aurum-studio.png)

Screenshots show the original app interface with fictional demo data, captured in a browser preview. They are not verified betting results.

</details>

<details>
<summary><strong>Your data & updates</strong></summary>

Your journal is stored locally, separately from the executable:

```text
%LOCALAPPDATA%\AURUM . Wettjournal\Daten\journal.json
```

No AURUM account or cloud sync. Journal entries work offline; research websites need internet. The local file is unencrypted. Automatic local backups and JSON export/restore are available.

Before updating, export a JSON backup, close AURUM and replace the executable. Beta 5 keeps the existing data folder and version-5 journal format, with optional home/away participant fields. See the [user guide](docs/GUIDE.en.md) for currency, test-lab and update details.

</details>

[MIT license](LICENSE) · [Third-party notices](Lizenzen) · Full source included in `AURUM-Quellcode.zip`

