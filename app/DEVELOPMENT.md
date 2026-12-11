# AURUM Desktop v0.1.0-beta.6

Windows x64, pure-Go WebView2 bindings, offline embedded HTML. No server/account.
The UI uses Segoe/system fonts, 14 accents, German/English and reduced motion.

## Build

Use a current supported Go compiler. Project dependencies are vendored. Rebuild
HTML after frontend edits and resources after manifest/icon changes:

```text
python build_ui.py
rsrc -arch amd64 -ico AURUM.ico -manifest AURUM.manifest -o resource_windows_amd64.syso
go build -buildvcs=false -mod=vendor -trimpath -ldflags "-H=windowsgui -s -w" -o AURUM.exe .
```

Resource generator: github.com/akavel/rsrc@v0.10.2. Linux cross-builds set
GOOS=windows GOARCH=amd64 CGO_ENABLED=0. Runtime: WebView2 Evergreen.

## Verification

```text
npm install --no-save jsdom@26.1.0
node core_test.cjs
node player_markets_test.cjs
node ui_test.cjs
node combo_ui_test.cjs
node pick_ui_test.cjs
node editor_ui_test.cjs
node filter_ui_test.cjs
node sport_change_ui_test.cjs
node profit_core_test.cjs
node profit_ui_test.cjs
node preferences_ui_test.cjs
node header_ui_test.cjs
node analysis_ui_test.cjs
node analysis_loading_ui_test.cjs
node analysis_geometry_ui_test.cjs
node analysis_tabs_ui_test.cjs
node analysis_manager_ui_test.cjs
node tab_motion_test.cjs
node examples_ui_test.cjs
node bridge_test.cjs
CGO_ENABLED=0 go test github.com/jchv/go-webview2/internal/ownership ./internal/...
```

JS tests mock the native bridge and forbid browser storage. They test persisted
ACK ordering, failed writes, old singles, leg settlement/undo, editor sync,
manual quotes/cashout, duplication, native exports, restart and restore. The
Go tests use real files, including schema-1 migration and dedicated snapshots.
core_test.cjs --fixtures regenerates testdata/combos.json from the JS engine;
Go validates those exact financial states and rejects inconsistent parent data.
No test emulates native Windows COM, system dialogs or visual rendering.

## Data schema and compatibility

Data path remains `%LOCALAPPDATA%\AURUM-Desktop\Daten\journal.json`. Do not change
it for an update. Browsercache and the exe are separate from the journal.

Schema 3 is written by 4.0–4.7; schemas 1, 2 and 3 can be loaded/imported/restored.
Core validates older schemas in memory while preserving known fields, IDs,
dates, selections, notes, manual profit and createdAt. Legacy NBA remains a valid
stored sport; its UI label/filter alias is Basketball. The new sport options are
Fußball, Basketball, Handball, Eishockey, Tennis, E-Sport and Sonstiges. Legacy
Kombi sport records remain readable. New enum values require schema 3 so older
apps reject the whole journal instead of risking unsupported records.
Any first native write crossing an older supported format to a newer one keeps
the original bytes in migration-v1/2-TIMESTAMP.json, in addition to normal backups.
Failed snapshot creation aborts the write. Unknown future versions are rejected.
Do not silently downgrade files. Old 2.x/3.x apps cannot read schema 3.

A single keeps its old accounting fields plus type single. Older records with
sport Kombi and no legs remain singles; they are not guessed or split.
A combo has type combo, 2–20 legs, oddsMode auto/manual, manualOdds (empty in
auto mode), settlementMode auto/cashout and the common parent accounting fields.
The parent sport/market are Kombi. Legs contain stable local IDs, event, sport,
selection, market, side, line, odds and status, without stakes or profits.
No nesting or duplicate IDs within a slip is allowed.

## Settlement and prices

Each parent counts once for stats/CSV/calendar, with one stake. Any lost leg
settles auto mode as lost, even with other legs pending. All void -> void/refund.
Otherwise any pending -> pending, then won. Voids contribute factor 1.00.
Auto prices multiply exact 1/10000 quote units using BigInt, rounding only the
final product to four decimals. Go verifies the same math with math/big. Money
rounds once to cents in Core.profit using exact integer arithmetic. Individual
and parent quotes retain the supported 1.00–1000.00 range.

Manual bookmaker prices are treated as the actual overall quote, not an inferred
boost multiplier. All-void still yields quote 1 and refund. A void quick action
on a manual-price slip opens an unsaved draft so the user can check the final
price before saving. Cashout requires explicit W/L plus integer net-profit cents
and remains independent of leg outcomes. Auto mode forbids parent manual profit.
Persisted auto parent status and price must agree with the legs in Go validation.

Quick leg actions apply only to pending legs in auto-settlement mode. Parent
combo W/L actions are forbidden. Decided states are display-only in the list;
corrections use the editor. Undo recalculates the current slip and refuses stale
leg/cashout state. An open editor receives settled leg statuses without wiping
other draft fields. Duplicate resets all leg statuses, cashout and manual profit,
regenerates IDs and saves only after explicit submission.

## Storage invariants

Await native save ACK before updating the rendered ledger or closing an editor.
Keep previous state/drafts on failure. Native storage flushes a temp file before
ReplaceFileW/MoveFileExW; there is no delete-then-rename fallback. SHA-256 revisions
block external changes and a named mutex blocks a second process. Missing main
files with backups and corrupt files require explicit restore. Keep prior state,
30 history, 30 daily starts and immutable migration/damaged-file snapshots.
Regular external JSON backups are still needed for device failures.

The bridge uses a random process token. Exports cannot overwrite the internal
data directory. CSP allows embedded assets only; no online fonts/scripts/API.
JSON includes complete legs and modes. CSV has one parent row plus a safely
escaped Kombi_Tipps_JSON column, so summing stake/profit does not double-count.

## UI and window

A wide inline form switches Einzel/Kombi. Leg cards share the single-market
choices and support Basketball props, including historical NBA entries. Expanded details preserve their open state during
renders. Search includes leg names/choices; sport filters can match a leg while
still showing/counting the complete parent. Date/status filters use the parent.
Day cards, themes, separate calendar, exports and manual single entries remain.

appearance_windows.go applies optional DWM dark caption, text and corner hints
without replacing native drag/resize/Snap controls. High contrast bypasses custom
frame colors. Unsupported DWM attributes only log cosmetic failures.
Reference: https://learn.microsoft.com/en-us/windows/win32/api/dwmapi/ne-dwmapi-dwmwindowattribute

Fixtures and demo records are fictional. Source contains no user journal data.

## Concrete picks (3.1)

Winner and handicap forms expose a conditional Dein Tipp input for singles and
legs. It contains only the team/choice; handicap line remains separate. The
selection string stores the complete choice (e.g. Hertha BSC or Hertha BSC +1,5), so no
new field or schema is introduced. chosenTip decodes only the exact known
handicap-line suffix and never guesses a team from the event. Generic older
Sieger/1X2/Handicap selections render Auswahl fehlt and remain editable/settleable.
Unchanged historical legs are allowed in editor saves; new/changed straight
selections require a concrete choice. Market is shown below the match, selected
choice in the accent column, consistently for singles and expanded combo legs.
Over/Under markers and accounting stay unchanged. Legacy field preservation,
name/handicap roundtrips, concrete draw selection, backfilling, CSV and restart
are covered by pick_ui_test.cjs. Core fixtures include actual selected teams and
are checked through native validation, migration snapshots and filesystem saves.

## External analysis views (3.2)

internal/analysis/sites.json is the single catalog, embedded by Go and build_ui.py.
It holds the approved provider URLs in the requested card order. No runtime bookmark data is added
to the journal or its schema. There is no scraping or journal-to-provider payload.

The local app never navigates to a remote page or weakens its frame-src CSP.
analysis_windows.go owns a second raw edge.Chromium controller, directly parented
to the main HWND with explicit controller-relative bounds, in a separate
Analyseprofil directory. It has no journal RPC/host objects and web messages are
disabled. The trusted local controller retains the session-token journal bridge.
Physical bounds are clamped to the client area. put_Bounds, put_IsVisible and
NotifyParentWindowPositionChanged return checked HRESULTs. The remote controller
is hidden until successful navigation, and whenever a dialog or another view is
shown. No opaque intermediate child window or separate message loop is used.
Return-to-view preserves the site's session and page state.

New controller initialization is scheduled with WebView.Dispatch AFTER the
WebMessageReceived callback returns, avoiding WebView2 reentrancy. native_bridge.js
correlates asynchronous completion by request ID with a bounded wait. Hide requests
and cancelled frontend generations cannot intentionally resurrect a stale view.
The browser adapter handles native navigation/source/history/completed/new-window
events, uses typed COM callback pointers and IUnknown/interface-specific QI, and
ignores stale navigation-completion IDs. Do not expose native filesystem methods
to this controller. Browser URLs permit ordinary public http(s) navigation, reject
local files/custom protocols/userinfo/local literals and numeric IPv4 tricks.
Only fixed catalog IDs can initiate a shortcut or its external-browser fallback.
Use ShellExecuteW with a URL argument, never shell command concatenation.

Popup links initiated by a user are routed to this control; automatic popups are
suppressed. This does not emulate window.opener-based OAuth popup flows; users
can use the normal browser for provider login restrictions. No account login was
performed during development. Cookie/profile persistence is runtime/provider-
controlled, independent of JSON backups. See VENDOR_PATCHES.md for provenance.

Tests cover exact shortcuts, URL/viewport gates, renderer state/cancellation,
DPI calculations, safe source display, settings visibility, native request/error
correlation, fallback after initialization failure, preserved drafts and zero
journal writes. Existing accounting, combos, picks and migration regressions pass.
The actual controller/COM integration and provider logins still need a Windows
live test. Linux/jsdom tests and cross-compilation do not establish that result.

## Entry and edit dialog (4.0)

New/duplicate entries remain in the inline host. Existing-record edits move that
same form node into bet-edit-dialog (no duplicate IDs/listeners) and use showModal.
The local body scroll is locked; the modal body scrolls independently. Date gets
initial focus without moving the page. closeEditor closes the dialog, hides and
returns the form to inline-editor-host, restores focus without scrolling, then
restores captured scrollX/Y. Escape is prevented during saving. A queued close
event from an older opening cannot close a newly reopened dialog. Successful
modal saves do not reset filters, month/day selection or pagination. Write errors
keep the dialog/draft open and reveal the error inside its own scroll container.

Visible notes inputs are removed. Save/duplicate use editorSource.notes, so existing
notes survive unchanged and new notes default empty. The form starts with date
and sport, then match/market and the remaining controls. Combo parent sport is
labeled as a default for newly added legs; changing it does not rewrite existing
leg sports. Sports/options use Core.sportOptions and Core.marketsFor. Native leg
validation accepts the matching new totals (Tennis games, E-Sport rounds). Old
NBA values remain stored until explicitly changed. Winner is still internally
Sieger but displayed as 1X2, including CSV; no outcome/settlement rule is changed.

Choice text uses a fixed 12px marker gutter with text in grid column 2 and row 1;
markers occupy column 1. This keeps Over/Under text aligned with non-directional
picks instead of adding an inconsistent left inset only to one type.
editor_ui_test.cjs checks modal ACK/error/Escape behavior, scroll restoration,
pagination preservation, notes, sport aliases, field order and new sports in a
combo. UI tests simulate dialogs/coordinates; an actual Windows visual run is
still required to verify native painting and real browser scroll anchoring.

## Filtered cards and PAR label (4.1)

renderList computes filteredBets once and passes its complete Core.stats result
to renderGlobal. Search, result, sport (including combo legs), month and calendar
day filters therefore use exactly the same parent records for the list and the
five cards. Pagination limits rows only. Calendar/month/year statistics and CSV
export scope are unchanged. Settlement/undo and all other list renders refresh
the cards through the same path; no parallel filter implementation exists.

Card nodes remain mounted. Only changed values crossfade/slide vertically by 7px
with a 280ms Web Animations transition and an 18ms per-card offset. Financial
values are final immediately (no intermediate invented counts or balances).
Outgoing layers are aria-hidden and absolutely positioned. Active animations
are cancelled and their layers removed on another change, leaving the tracker,
or enabling reduced motion. Unchanged values, initial load and unavailable WAAPI
use immediate updates. The stats region announces the final filtered values.

The legacy market key PRA remains stored to preserve schema-3 compatibility.
marketLabel renders it as PAR in both editors, single/combo rows and the CSV
market column. pickSelection generates new human selection text with PAR;
selectionLabel renders/exports existing PRA selection text as PAR without
mutating the original record or unrelated free text. Search accepts the stored
and displayed spelling. JSON backup/structured CSV leg JSON retain raw keys.
filter_ui_test.cjs covers filter intersections, empty/pending/void states,
combo parent counting, pagination, calendar independence, settle/undo and motion
cancellation/reduced motion with a simulated animation API. Actual Windows
animation smoothness still requires a live rendering check.

## Sport-switch drafts and Windows identity (4.2)

Core.marketForSport retains the current market if the destination sport supports
it. Both the single form and combo legs use this rule. Compatible switches keep
choice, side, line and the original selection/dirty state. A fallback to a different
market clears choice/line, sets its appropriate direction and regenerates the
draft selection. Match, quote, stake, date and result remain unchanged. Changing
the parent/default combo sport still affects newly added legs only. Cancel never
writes a draft; normal validation still requires a concrete new 1X2 choice.
sport_change_ui_test.cjs exercises new/existing singles and legs, signed handicap,
under/over goals, historical NBA props, incompatible transitions and save/cancel.

The native caption and document title are AURUM - Dein privates Wettjournal.
With rsrc v0.10.2 and this manifest+single-icon invocation, the manifest is resource
1 and the icon group is 2. applicationIconID uses that group (formerly 1 pointed
at the manifest). applyWindowIcons sets both WM_SETICON small and large handles
explicitly, selecting initial per-window-DPI sizes when supported. LR_SHARED
handles remain owned by the module. Unsupported cosmetic calls only log errors.

AURUM-logo.svg reuses the precise header-logo path with the gold accent and no
background. To regenerate the multi-resolution AURUM.ico with Inkscape/ImageMagick:

```text
inkscape AURUM-logo.svg --export-type=png --export-filename=logo-1024.png --export-width=1024 --export-height=1024
magick logo-1024.png -define icon:auto-resize=256,128,64,48,32,24,16 AURUM.ico
```

Rebuild .syso afterward. Release verification decodes PE resources, checks group
2, compares every embedded icon image against the .ico, and verifies transparent
corners in all sizes. This verifies asset embedding, not native live rendering.

## Profit curve and date bounds (4.3)

trackerRange and Core.rangeBounds provide one inclusive ISO-date predicate to
filteredBets. Modes are all, 7d, 30d, month (selected calendar month), year (current
local calendar year), and custom. Relative days include today and use UTC day
arithmetic to avoid DST drift. Invalid/missing custom endpoints fail closed with
visible feedback; they never quietly broaden the query. A calendar day overrides
the range until cleared; changing date controls clears that day. Filter edits
reset pagination. The calendar and existing all/month exports stay independent.
These are view settings; no journal format change or write is needed.

renderList sends the exact same complete selected array to Core.stats and
ProfitChart.render. Core.profitSeries groups only won/lost parents by their stored
date and accumulates exact Core.profit cents, including manual profit, without
mutating records or counting individual legs. Pending/void make no contribution.
The chart starts at zero in the selected range, not the lifetime bankroll. It
has a synthetic zero start and daily endpoint samples, connected by straight
segments (no spline overshoot or invented intermediate profits). The time axis
is proportional to dates. Large paths retain first/min/max/last per bucket while
the complete daily series remains available for exact pointer/keyboard lookup.

The local SVG component in ui/profit-chart.js uses no CDN/chart package/network.
Hover or touch picks the nearest sample with a binary search. A crosshair and
tooltip show its date, day profit, W/L and cumulative result. The focusable slider
supports arrows/Home/End/Escape and an exact aria-valuetext; pointer movement is
not a live region. ResizeObserver recalculates geometry, and a view switch triggers
a resize after the plot becomes visible. Empty/pending-only filters show an empty
state; a real zero-profit settled day remains a navigable zero series.

The P/L card has a neutral surface and separate green/red translucent pseudo
layers driven by data-result. The 300ms opacity fade follows sign independently
of Gold/Blue. Existing reduced-motion rules suppress the fade. SVG color above
zero is green and below zero red, with a neutral zero line and subtle area fill.
Unit/UI tests check period boundaries, totals, interactions, reset/day selection,
settlement/undo, invalid states, sign changes and a large sample. A standalone SVG
render was inspected, but native Windows rendering has not been live-tested.

## Language, palette and chart disclosure (4.4)

The profit chart is a native details/summary disclosure, initially closed. Filter,
locale and theme renders keep the element and its open state. Opening it repaints
the SVG using its actual dimensions. The initial closed state resets each launch.

Core.themes is the single whitelist for 14 IDs/labels/colours. validateBackup keeps
supported colours and language de/en; missing/unknown preferences fall back to
gold/de. Preferences remain optional schema-3 metadata; financial fields and keys
do not change. JSON includes preferences. Older apps can still read bet data but
may reset preferences they do not understand. The demo retains separate settings.

ui/i18n.js embeds the curated en.json and en-patterns.json catalogs. Its local DOM
adapter translates system text/labels and accessible UI messages. WeakMaps retain
original German text/attributes for bidirectional switching. A bounded mutation
observer processes added/changed nodes instead of rewriting the document. User
event titles, chosen picks, notes/paths/URLs and form values are excluded; dynamic
market subtitles are localised explicitly. All options have immutable storage
values before their labels translate. Sport/market keys and saved selections stay
compatible. Do not translate arbitrary user data or change values when adding keys.

Dates/numbers/currency formatting uses de-DE/en-GB. Currency remains EUR. Numeric
inputs accept both comma and dot. Chart formatters/signature change with locale;
its geometry and financial data do not. English CSV uses English headers, system
sport/market/result labels and decimal dots; the semicolon delimiter and structured
leg JSON remain stable. User text and raw leg keys are preserved. Canvas calendar
labels use the same catalog and palette before PNG/PDF creation. JSON is never
translated. Native language RPC accepts only de/en and changes the window caption
and save-dialog title, without changing the journal revision. Windows owns common
dialog button labels. External analysis pages are separate and are not translated.

Preference writes use the existing ACK/failure/backups flow. Changing language
does not recreate entry forms, reset filters or scroll. Core/storage/UI tests cover
all colours, restart/import metadata, draft/value preservation, raw user strings,
export labels, save rejection, and the collapsed chart. Full Windows visual and
provider-login testing remains outstanding.

## Stable header sizing (4.4.1)

The navigation uses three fixed 104×36px link cells. The right group reserves
74px for language flags, 40px for settings and 180px for status, plus two 10px
gaps. Status children may truncate within their slot; their text never changes
the hit areas to their left. The status slot explicitly remains visible below
the legacy 1150px hide breakpoint. The existing 1180px two-row layout is retained.
Only the viewport can change responsive layout; translated text cannot do so.
No preference, currency, storage or translation behavior changes in this patch.

header_ui_test.cjs verifies the fixed CSS sizes across language/status changes.
header_layout_test.cjs is an optional real-renderer test with Playwright and a
Chromium installation (npm install --no-save playwright; npx playwright install
chromium --only-shell; node header_layout_test.cjs). AURUM_CHROMIUM_PATH may point
to an existing Chrome/Chromium executable. It checks positions/sizes at six widths
from 760 through 1380px. This environment has no browser binary and its download
returned HTTP 403, so that test is supplied but has not passed here. AURUM itself
continues to require only its existing WebView2 runtime, not Playwright.

## Analysis rendering and examples (4.5)

The controller being constructed is not a loaded page. BrowserState.Loaded is
false until NavigationCompleted reports success. Starting a navigation resets
it immediately; old completions while waiting for the new NavigationStarting
are ignored. Host Ready additionally requires no error/loading and a safe actual
source URL. NavigateBrowser checks its HRESULT instead of ignoring failure.
The host uses the documented top-level-HWND controller layout alternative:
https://learn.microsoft.com/en-us/microsoft-edge/webview2/reference/win32/icorewebview2controller
The SDK header already pinned in VENDOR_PATCHES.md verifies the base controller
vtable, BOOL/RECT ABI and ProcessFailed handler IID.

ProcessFailed for a stopped/unresponsive main renderer produces an error. A dead
browser process marks the controller broken and retry recreates it using the
same isolated profile. No cache/profile deletion, UA spoofing, permission changes
or journal API is involved. Callbacks schedule visibility/state updates outside
the COM callback and ignore disposed controllers.

The frontend keeps its loading/error content visible until Ready. It clears a
30s navigation deadline on success or hide, ignores late success after failure,
and offers retry plus the existing exact browser shortcut. A stale open result
following a settings-dialog cycle schedules current layout instead of hiding a
fresh resumed view. Initialisation still uses the correlated async bridge with
its existing 45s limit. Tests simulate success/error/timeout/retry/tab cancellation
and confirm no journal writes. Actual provider rendering and sign-in still need
Windows verification; successful cross-compilation is not evidence of that.

New-entry and combo placeholders use Tatum, Hertha BSC - Bayern München, and
Hertha BSC as the selection in DE/EN. App-owned help/demo examples match. Stored
user names and existing wager records are never renamed.


## Non-overlapping analysis surfaces (4.5.1)

The reported failure is successful navigation followed by a blank grey/black
surface, with no loading indicator. The trusted controller previously retained
full-client bounds while the external controller occupied a rectangle within it.
The two native surfaces could therefore cover each other. This is a suspected
cause, not a confirmed diagnosis from a native reproduction.

When external content is loaded, Layout now first sets the trusted controller's
height to the remote rectangle's Y, then shows the remote controller below it.
They share no native pixels, regardless of controller Z-order. Hide, navigation,
loading, errors and dialogs restore the full trusted controller. Ready now also
requires the external surface to have been shown successfully. Navigation and
bridge isolation remain unchanged. No storage format or profile migration.

The vendored wrapper keeps this height restriction through WM_SIZE and reports
native client changes to the host, including height-only resizes that cannot
resize the top strip. The host derives remote height from GetClientRect, and
reports hostHeight in physical pixels. JavaScript uses that height/dpr instead
of the clipped renderer's innerHeight. FillViewport and the geometry UI suite
cover scaling, native height changes, feedback-loop prevention and dialog cycles.
Checked HRESULTs are used for both controllers' bounds. Visibility transitions
log dimensions only, without journal values or provider-page contents.

Windows manual verification remains required: open each analysis link; resize
width/height and maximize/restore; open/close settings and switch to tracker and
back; test reload/failure/retry. Confirm the toolbar stays usable, the remote
page is visible and scrollable, and journal data remains the same. Linux/jsdom
checks cannot establish actual WebView2 compositing or provider login support.


## Edge-to-edge analysis viewport (4.5.2)

The user confirmed that 4.5.1 renders the provider page. Their screenshot shows
an exposed strip to its left: the main renderer now ends at the toolbar, while
the remote one still retained the old horizontal padding and bottom inset. Those
uncovered native pixels are not painted by the journal CSS.

FillViewport now validates the toolbar origin and fills X=0, Width=clientWidth,
Height=clientHeight-Y. Native client dimensions are authoritative, including on
resize and fractional-DPI rounding. This leaves no host gutters below the toolbar
without restoring the overlapping full-window trusted renderer. The frontend
placeholder matches the edge-to-edge surface: no border, negative inline margins
to offset shell padding, no bottom inset or 1px coordinate adjustment. Toolbar
spacing, external browser isolation, profiles and journal storage are unchanged.

Regression coverage extends the existing analysis suites with old inset requests,
odd physical client dimensions, flush boundaries, and retained height-feedback
protection. Only the affected analysis suites, native tests, Windows vet/build and
archive/resource validation were rerun for this patch. Actual Windows rendering
of the new edge-to-edge bounds remains unverified here.


## Resume the resident analysis page (4.5.3)

The native host already retains its external controller while hidden. The frontend
now reuses analysisLayout/Resume when reopening that same provider from the catalog,
so it does not call analysisOpen/Navigate again. It retains the page's actual URL,
history and in-memory state, including an ongoing load. A different provider or a
previous failure clears eligibility and uses a fresh open. Explicit reload remains
a reload. No background preloading, hidden provider requests, profile changes or
additional controllers are introduced. A restart is a fresh first open as before.

analysis_ui_test checks no additional open call on same-site return, preserved URL
and history, navigation for a different provider, and fresh open when returning to
a provider displaced by another. Existing loading/error/retry/cancellation and
geometry suites remain applicable. This eliminates redundant navigation; it does
not benchmark or promise reduced first-load/network/provider latency.


## Independent analysis tabs (4.6)

internal/analysis/tabs.go owns up to one Page per catalog provider. Open activates
an existing controller without navigating; creation, explicit retry, load failure
or broken-controller recovery navigates to the fixed provider URL. Other pages
remain alive but hidden. Layout clips the trusted journal to the toolbar Y and
shows only the active remote page. Background callbacks may hide/update their
own page but must never resize or replace the foreground surface. Hide restores
the entire journal for dialogs, catalog and other app views. Closing one page
closes/releases only its controller; shutdown closes all. Dead browser-process
controllers are disposed before attempting visibility calls, permitting retry.

analysis_windows.go adapts the portable Page API to the existing edge adapter.
Every external controller has the same existing Analyseprofil, environment options
and permissions; the trusted journal retains its separate Browsercache and private
RPC. Multiple equally configured WebView2 environments share the browser process:
https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/process-model
No new native SDK interfaces or permission grants are introduced. Controller.Close
and IUnknown.Release balance the wrapper-owned references, including the legacy
extra WebView AddRef; guards cover late initialization and idempotent close.
https://learn.microsoft.com/en-us/microsoft-edge/webview2/reference/win32/icorewebview2controller

analysis-open now accepts a boolean fresh and still uses dispatch plus correlated
async completion, since creation cannot nest a message pump in WebMessageReceived.
analysis-close validates a catalog ID and closes that page. Other commands target
only the active page. Neither operation changes journal revision or data files.

The frontend tab bar uses stable DOM nodes and a tablist with keyboard navigation,
close controls and per-tab loading/error markers. The plus button opens the catalog;
opening an already open provider selects that tab instead of creating duplicates.
Closing the active tab selects its neighbor, or returns to the catalog if empty.
No providers are loaded before a click. Tab lifetimes are session-only; the existing
profile/cookies persist as before. More open sites naturally use more RAM/CPU.

The real portable lifecycle manager is tested with fake Page adapters on Linux,
including five pages and failures; this is not a mocked reimplementation of the
manager. jsdom checks the UI/bridge contract with independent provider states.
Native COM lifetime/compositing and provider logins still require Windows testing.


## Reordering and deferred tab close (4.6.1)

The user reports that closing any analysis tab exits AURUM, even with other tabs
open. No native reproduction is available. The 4.6 close RPC synchronously called
CloseTab from WebMessageReceived, unlike the already-dispatched open RPC. Native
controller.Close can pump messages. ScheduleClose now queues disposal outside
that callback on the owning UI thread; a correlated close-result event completes
the frontend promise after disposal returns. The UI cannot open a neighbor before
completion. Open and close share request IDs but reject the wrong result channel.
Portable tests execute the real scheduler/pool with a fake dispatcher and pages.

https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/threading-model
https://github.com/MicrosoftEdge/WebView2Feedback/issues/3140

The edge wrapper retains exactly the owned GetCoreWebView2 reference, removing
its redundant AddRef/double Release path. KeepAlive anchors Go callback storage
through native teardown; Close HRESULT and lifecycle phases are logged. A closed
or unused WebResourceRequested callback exits early; a request lookup error logs
and returns instead of terminating the process. Go debug.SetCrashOutput points
to the existing local AURUM.log, with versioned start/normal-stop markers. This
improves diagnostics but does not catch every native crash or force-termination.

HTML drag/drop changes only openTabs and reorders existing DOM nodes. Insertion
markers and Alt+Left/Right provide visual/keyboard control. It does not activate,
reload, close or recreate the moved page; background status updates keep order.
Order stays session-only, matching tab lifetimes, with no journal schema change.


## Settings lifetime defect and direct tab motion (4.6.2)

The supplied local log ends inside controller.Close, before later Release calls.
Code audit found TWO identical deferred settings.Release calls in the 4.6/4.6.1
ConfigureExternalBrowser getter scope. 4.5.3 had one. One acquired interface must
be released once; over-release can leave native owner state invalid until later
controller cleanup. This is a confirmed code defect consistent with the observed
failure, not a native reproduction proving no other fault exists.

The two raw defers are replaced with internal/ownership.Use. The actual helper
owns one release around configuration; its portable tests model a provider-held
reference plus the getter reference, including both setter errors and panic.
vendor/modules.txt includes this local package; preserve it on any re-vendoring.
No controller-retention/parking workaround was implemented: normal Close, balanced
COM references, deferred close RPC and existing profile/data paths are retained.
Reference: https://learn.microsoft.com/en-us/windows/win32/com/rules-for-managing-reference-counts

ui/tab-motion.js replaces HTML drag/drop with pointer capture on the stable list.
A 6px threshold preserves clicks. The dragged node follows the pointer by a
compositor transform; stable initial slot centers plus a 4px deadband select the
insertion point independently of moving neighbors. Reorders use existing DOM
nodes and FLIP transforms over 220ms; release settles to the slot. requestAnimationFrame
coalesces updates and scrolls the strip near its edges. Release flushes pending
movement before ending so very short drags still commit. Escape/cancel/lost capture,
window blur/resize or a failed capture restore the original order and stop frames.
A drag's generated click cannot activate a page. Reduced motion skips settle/FLIP.
No native navigation, controller creation or journal write occurs during sorting.

The production motion controller is tested in jsdom with simulated metrics/WAAPI
and a deterministic frame clock, including edge scroll, quick release and reversal.
This does not measure rendered fluidity. The local browser binary remains missing;
Windows/WebView2 rendering, drag capture and actual teardown need a live test.


## Backed By Stats and catalog order (4.6.3)

The shared catalog now contains Flashscore, OddsFilter, Outlier, RotoWire, StatIQ,
and Backed By Stats in that order. The new ID is backedbystats and its fixed URL
is https://backedbystats.com/nba/. The frontend renders the catalog order directly;
open-tab order still follows opening/manual sorting and is not reset by this list.
Both native and UI tests check exact catalog order and all six provider lifetimes.
Descriptions and help text are localized. No additional bridge operation, data
migration, permission, native lifetime or financial-engine change is introduced.
The provider's actual native Windows rendering remains unverified here.


## User-managed analysis catalog (4.7)

sites.json now seeds the default catalog. Runtime bookmarks live separately at
Analysen/seiten.json, schema 1; the financial journal stays schema 3. CatalogStore
normalizes public HTTPS start URLs, IDs, names and marks, caps the list at 50,
and owns its own SHA-256 revision and previous-file backup. It reads no journal
content. AtomicWrite is reused solely as a file replacement primitive. Invalid or
missing-with-backup config fails explicitly without overwriting it. Failed writes
keep both the old file and the old runtime registry. No encryption is introduced.
The existing financial JSON export/import does not include this separate file.

Tabs and deferred close receive a catalog lookup rather than assuming builtin IDs.
Catalog saves are dispatched outside WebMessageReceived, atomically persist first,
and then invalidate only removed bookmarks or changed destination URLs. Names and
order retain controllers, current page and history. Each added page still disables
web messages and host objects, retains public-web navigation checks and has no
journal RPC. New links are not fetched when edited/saved.

The native bridge tracks a distinct catalogRevision. Its load/save operations
cannot change the financial revision. Correlated catalog completion is separate
from open/close result channels. The editor keeps a draft until acknowledged;
failed save/cancel retains the previous cards. ↑/↓ change card order permanently;
open-tab order remains independent. User names are escaped and excluded from UI
translation. Descriptions/help/controls support DE/EN. A corrupt config only
blocks analysis operations; it does not prevent journal startup or saving.

New storage/lifecycle tests run against real files and the actual portable manager;
UI/bridge tests use jsdom and simulated pages. They cover custom URLs, persistence,
ACKs, failure, stale revisions, renamed tabs and invalidated URLs. Native Windows
WebView2/dialog behavior remains unverified. For data security, encryption and an
additional backup destination are design proposals, not features of this release.


## 4.8 Beta 1: setup, first run and UI verification

Production remains a single embedded offline WebView2 app; no npm/runtime server.
`installer/AURUM.nsi` builds an optional Unicode NSIS 3.11 per-user setup:

```text
makensis -DAURUM_EXE=C:\build\AURUM.exe -DOUTPUT=C:\build\AURUM-Setup-4.8-Beta.exe installer/AURUM.nsi
```

The setup uses HKCU (64-bit registry view), current-user shortcuts, a user-chosen
program folder defaulting to LocalAppData/Programs/AURUM, and an uninstall marker.
It holds the exact journal single-instance mutex used by the app while changing
program files. Finish releases that mutex before launching AURUM. It never writes
journal data, the analysis catalog or profile. Uninstall deletes only enumerated
installed files/shortcuts/keys; there is no recursive removal and personal data
is retained. Program-file copy failure attempts to restore the prior executable.
No signing certificate or Runtime download is bundled; the existing official
WebView2 download prompt remains available from the app. A real Windows setup/
uninstall/update test is an open release gate, not implied by compiler success.

`ui/onboarding.js` receives explicit state/save callbacks. A missing journal, after
successful loading, opens setup; existing/corrupt journals never auto-open it.
Preview language/accent are drafts. No automatic write occurs on open/cancel/back.
Finishing uses the regular acknowledged save path. New `defaultStakeCents` is an
optional preference (1..100000000 integer cents); null/absent clears it. Core's
backup loader preserves valid values. No financial record or calculation changes.
The existing schema remains 3. Older compatible app versions may omit that new
preference on their next save, but bets remain compatible. New bet forms prefill
it; existing/duplicated records retain their actual stake. Settings can reopen
setup; demo mode cannot change the real user's setup.

`ui/polish.js` provides dialog keyboard focus loops/return and blocks Escape during
acknowledged writes. `ui/beta.css` provides scoped responsive/focus rules, wrapped
calendar/year profits and nonessential reduced-motion-aware dialog entry.

New checks: `onboarding_ui_test.cjs` verifies draft/save/failure/restart/demo and
old/corrupt journal boundaries. `internal/analysis/stress_test.go` runs 200 repeated
six-provider host lifecycles with 20 switches each, loading/deferred-close/shutdown
and exactly-once disposal. Pages are fakes, not actual Windows COM controllers.
`beta_layout_test.cjs` uses real Chromium (playwright-core), fake native IPC,
DE/EN, long names/large profits, 1380..375px widths and 1/1.25/1.5/2 device scales.
Device scale/logical width checks approximate scaling impacts; actual Windows
PerMonitorV2 behavior is still in BETA_TESTPLAN.txt. No live provider/real account
is visited by those browser tests. `header_layout_test.cjs` additionally verifies
fixed header geometry through language/status changes.

Example renderer invocation (set an installed compatible Chromium path):

```text
npm install --no-save jsdom@26.1.0 playwright-core@1.58.2
AURUM_CHROMIUM_PATH=/path/to/chrome-headless-shell node beta_layout_test.cjs
```

The installer is not signed. This package is a candidate for a small beta test
circle; completion of BETA_TESTPLAN.txt is required before public distribution.


## 4.8 Beta 2: journal currency and per-leg sports

The new currency preference applies to the whole journal and all displays and
exports. Supported codes are EUR/USD/GBP/CHF/CAD/AUD/PLN/SEK/NOK/DKK, all with two
minor-unit decimals. Integers remain exact hundredths: no exchange rates or
per-bet mixed-currency totals. `I18n.setCurrency` precedes rendering and formatting;
chart signatures/axis formatters include currency. Form labels, presets, zero
amounts, calendar/year, preview, tooltip and canvas PNG/PDF follow the selection.
CSV uses currency-specific amount headers plus a Currency column; JSON stores the
currency. Unknown/missing schema4 currency is rejected by JS and native readers.

Schema 4 is intentional: older schema3 EXEs otherwise drop an unknown currency
preference and silently present foreign-currency values as EUR on the next save.
This release reads 1/2/3 (EUR) and 4, and writes 4. The existing migration-backup
routine now covers 3→4 too; no new backup policy or encryption was introduced.
`currency_test.go` tests all ten codes, rejection and real-file migration/restart/
explicit restoration, including exact preservation of the original version3 file.
Native record validation and accounting arithmetic remain unchanged.

Backup merge rejects different currencies when the destination contains bets.
An empty destination adopts the source currency. Explicit restore adopts all
source preferences/currency. Demo copies the real currency initially but keeps
any changes separate. Settings changes use the acknowledged save path and restore
the dropdown after write failure. No currency selection performs network access.

Setup now asks currency instead of default stake, with cancel/back/failure/retry
semantics unchanged. Previously chosen defaultStakeCents is preserved for backward
compatibility, but there is no new setup stake field. Settings has a direct
currency selector with a no-conversion explanation. Combo editors hide their
single-only top sport field; date and ticket name share the first row. A new leg
uses the last leg's sport (football for a fresh combo), independently editable.
`currency_ui_test.cjs` covers all formatted surfaces, exports, import boundaries,
failed writes/drafts, restart and demo; onboarding/editor/layout tests are updated.

Current NSIS command: set OUTPUT to AURUM-Setup-4.8-Beta-2.exe. Manifest version
4.8.0.1, runtime version 4.8.0-beta.2. Windows live acceptance remains open.


## 4.8 Beta 3: independent combo quote preview and two-decimal calculation

Root cause: previewCombo called comboFromEditor before calculating the displayed
quote, and that validates choices/events/lines/cashout/etc. Missing unrelated
fields threw and cleared bet-odds even though all quote factors were valid.
The preview now calculates from active quote factors first. Full slip validation
still runs for profit/status preview and saving; its errors never erase a valid
quote. Invalid active factors do clear it. No data writes occur for draft input.

New slips/duplicates and intentionally edited quote factors use oddsPrecision:2.
The BigInt product is rounded half-up once directly to two decimal places. It is
not rounded to four and then two (1.2345×1.0004 is 1.23, not 1.24), nor after each
leg (1.115 cubed is 1.39). Display, saved odds and profit use that same final quote.
Manual bookie quotes retain their input precision. Single bets are unchanged.

Absent oddsPrecision means historical precision4. Core validation/load retains
that rule and actual profits. The editor retains it when the same leg IDs/factors
remain, including event rename and status settlement; a changed factor/added or
removed leg/duplicate uses precision2. Native validation implements the same exact
rational rounding; invalid precisions and mismatched totals are rejected.

Schema 5 prevents older clients from recomputing precision2 slips using their
fixed precision4 algorithm. Formats 1..4 remain readable with historical rules;
1..3 default EUR and 4 retains its currency. Existing migration backups now cover
4→5 too. No new backup policy/encryption or WebView2 lifetime changes introduced.

combo_quote_test.cjs covers exact tie/double-round/intermediate-round boundaries,
profit, legacy import, manual/void/lost and invalid factors. combo_quote_ui_test.cjs
reproduces quotes-only entry, missing other fields, edits/add/remove/storno,
DE/EN, native-API ACK/failure stubs, restart and historical no-change editing.
internal/storage/combo_rounding_test.go tests actual file validation/persistence,
exact version4 original snapshot and mixed historical/new calculations after
restart. beta_layout_test.cjs repeats the quote-only reproduction with a real
Chromium renderer at each DE/EN viewport. Live Windows acceptance remains open.

Current runtime 4.8.0-beta.3, manifest 4.8.0.2, setup AURUM-Setup-4.8-Beta-3.exe.

The inline editor initial-focus timer now checks that focus has not moved since
opening. It cannot steal focus from a quote input during rapid user interaction;
the UI regression checks this after the timer expires.


## 4.8 Beta 4: compact profit dialog

The chart HTML marker now sits outside main/tracker-view as profit-chart-dialog.
The root profit-chart section retains its IDs/data rendering and curve math.
A secondary action group below the stats places Profitverlauf beside Calendar.
No inline chart or disclosure remains. Its native HTML modal opens on click,
resizes the plot after layout, clears interaction state on close, and restores
focus/scroll explicitly. Escape/X close through the same path; late native close
events cannot reset a newly reopened window. View changes close it. The shared
keyboard/dialog behavior still applies and background scroll is locked while
it is open. No journal/preferences are written by opening/closing the curve.

Responsive scoped CSS caps the window at 720px, with a 220px chart (200px narrow),
wraps buttons on small screens, and keeps large monetary values/tooltips inside.
Reduced-motion rules and existing entry animation apply. Current overview filters,
language, currency, pointer/touch and keyboard curve inspection are unchanged.

profit_dialog_ui_test.cjs covers placement/default state/open/X/Escape/late-close,
filters/empty results, tooltip cleanup, draft retention and exact scroll/focus,
DE/EN/restart/no data writes. The real Chromium layout suite opens it at every
DE/EN viewport, inspects it by keyboard, checks compact width, close/focus/scroll
and button alignment. Native data format 5 and all accounting/storage/controller
files are unchanged from Beta 3. Windows execution remains an open release gate.

Runtime version 4.8.0-beta.4, manifest 4.8.0.3, setup AURUM-Setup-4.8-Beta-4.exe.


## 4.8 Beta 5: independent chart date range

Chart controls live within profit-chart-dialog: all/7d/30d/month/year/custom.
Month/year have independent inputs and custom has inclusive from/to fields.
The selection is UI-only session state: initialized to all, retained on close,
view/language/theme changes, not serialized. Reset affects only chart controls.

renderProfitChart derives ranges exclusively from these controls and selects
from active().bets (real journal or demo), without calling trackerRange or
filteredBets. List date/day/search/sport/status filters cannot change the chart.
Conversely chart events call only renderProfitChart, not renderList/renderGlobal.
Whole-app renders/settlement still refresh chart data in the selected range.
Core.rangeBounds/validDate provide the existing calendar/date semantics. Month
and year validate their own inputs, independently of the calendar navigation.
Invalid ranges clear/hide old SVG, show a localized role=alert and an em dash;
valid empty ranges show zero and the usual empty-state message. No stale curves.

profit_range_ui_test.cjs verifies exact preset/month/year/custom/leap/inclusive
boundaries, both-direction isolation (including invalid list ranges and calendar
selected days), error recovery/empty data, reset/reopen/language, live settlement,
restart and no UI filter writes. Existing chart interaction/dialog tests are
updated for the split. Real Chromium layout test exercises each mode and custom
error at every DE/EN width, and byte-compares list markup before/after chart edits.
Financial core/storage, data format 5 and native lifecycle are unchanged.

Runtime 4.8.0-beta.5, manifest 4.8.0.4, setup AURUM-Setup-4.8-Beta-5.exe.


## 4.8 Beta 8: reset on every chart open; consistent pick styling

openProfitChart resets the independent chart controls before showModal, without
focusing hidden controls. Every genuine opening (X/Escape/view change/restart)
starts at all, including after an invalid custom range. Explicit Reset still
focuses the date range selector. List state, scroll/focus return and data storage
are unchanged. Calls while already open do not reset an active selection.

All bet-pick text uses the current accent and common typography. Removed the
smaller combo-leg/missing-selection overrides; combo-expand inherits font,
color and line height and has no vertical text offset. Shared 12px arrow gutter
remains. Over/under markers keep their semantic green/red colors.

Updated range/dialog/interaction tests and real Chromium reopen assertion.
Computed styles verified for winner/handicap/over/under/missing/combo and expanded
legs in all 14 themes, DE/EN and 1380/760/375px: same font/weight/line height,
19px text gutter, correct accent, no horizontal overflow.
Runtime 4.8.0-beta.6, manifest 4.8.0.5, setup AURUM-Setup-4.8-Beta-6.exe.


## 4.8 Beta 7: removable active filter chips

The list filter panel contains a compact active-filter-chips group. Search,
sport, status and the effective date range each have a native button with an
explicit removal label and a decorative close icon. No active filters means
no extra row. A day replaces the period chip because it overrides that range;
removing the day retains the existing selected-month behavior. The old
selected-day-chip ID now lives within the group, without a duplicate header.

renderActiveFilters derives labels from existing filter controls/view state;
no second source of filtering truth or persistence. User search text is escaped
and marked data-user-text to preserve literal terms across DE/EN. Standard
labels and accessible removal instructions are localized before insertion.
Custom invalid ranges retain their error and receive a removable check label.
removeActiveFilter changes only its field (period removal also clears inactive
from/to); preserves other filters, chart range and editor; resets display limit
to 100; updates counts and focus to the next chip or relevant filter input.
Day removal refreshes the selected calendar cell. Existing reset-all remains.

filter_ui_test verifies intersections/removal/focus/counter updates, whitespace,
calendar override, month/year/custom/invalid ranges, raw search escaping and
DE/EN, unchanged journal bytes/no filter writes, independent chart and pagination.
Real Chromium exercises long chips, icon clicks and keyboard removal in DE/EN
at 1380..375px with no horizontal overflow. Financial and native code unchanged.
Runtime 4.8.0-beta.7, manifest 4.8.0.6, setup AURUM-Setup-4.8-Beta-7.exe.


## 4.8 Beta 8: Outlier optional, existing catalogs preserved

Shared sites.json contains five defaults in the original relative order, without
Outlier. JS and Go both consume it. Explicit catalogs remain authoritative,
including empty lists and old/custom Outlier IDs. No URL/ID ban was introduced.
Reset uses current five defaults; ordinary manual Outlier additions persist.

Pre-Beta-8 installs could use a six-site default list without seiten.json.
PreserveLegacyDefaults checks only absent catalogs, reads at most the last
256 KiB of the local log for a pre-Beta-8 startup and atomically saves that old
list once through CatalogStore.Save. Current-only/fresh logs do not trigger it.
Existing/corrupt catalogs or recovery-only states are never replaced. Nothing
in the financial journal, profile, tab lifecycle or schemas is migrated.

Native regression tests cover fresh/current/old/future startup, saved/reordered/
empty catalogs, corrupt/recovery-only handling, explicit reset, manual Outlier
addition/restart and byte-preserved financial data. UI tests cover new five-site
defaults and existing six-site tabs, plus manual add/restart and no auto-rewrite.
The own source now has an MIT license, README and repository ignore rules.
Runtime 4.8.0-beta.8, manifest 4.8.0.7. Deliver without installer as requested.


## First public release: v0.1.0-beta.1

Previous 4.x labels were internal development builds. Runtime Version and UI
footer now use 0.1.0-beta.1; Windows assembly/installer numeric version 0.1.0.1.
Journal schema 5 and analysis schema 1 remain independent and unchanged.

Public startup lines use AURUM public VERSION started/stopped, so future public
release numbers cannot be mistaken for old internal catalog defaults. Legacy
log detection also excludes major-zero releases and rejects overflowing version
components. Regression cases cover fresh/repeated public starts, future public
1.x/4.x, old internal upgrade and unqualified major-zero logs.

The repository-facing README removes all direct EXE/ZIP download links. Separate
RELEASE_NOTES.md describes the initial public feature set and existing limits.
No installer is distributed. Build and source are shipped together in a clean
GitHub upload package with LICENSE and third-party notices.


## Next working state: app data directory and small stake presets

Published v0.1.0-beta.1 artifacts stay immutable. No new public release is made.
The current work tree identifies itself as 0.1.0-beta.2-dev (manifest 0.1.0.2).
The agreed GitHub package layout is retained for the eventual next release.

Datahome.Resolve uses AURUM . Wettjournal under LocalAppData. With the existing
AURUM.Desktop.Journal instance mutex already held, it renames a legacy
AURUM-Desktop sibling directory before any data/log/WebView handles are opened.
The entire tree moves, including backups, analysis catalog, startup history and
both WebView2 profiles. No journal conversion, file-by-file copying, merging or
recursive deletion is involved. A confirmed empty destination may be removed.
A nonempty destination plus legacy directory is a conflict: startup stops with
both original trees untouched. Rename errors stop startup and preserve old data.
A fresh launch creates only the new root; subsequent starts reuse it.

The mutex name and installer product identity stay compatible with old builds.
Installer source rejects both old/new data roots as install targets; no setup
is built or shipped. The final Windows acceptance must check locked WebView2
files, long profile paths, actual existing journals and both-directory errors.
Older EXEs still use the old location; users must use the updated EXE after
migration, not alternate between old/new program versions.

Stake quick buttons now include 5/10/15/20 ahead of the existing 25/50/100/250/500.
Labels retain the selected journal currency and locale. Clicking changes only
the draft stake/preview; it does not save a bet. The shared form covers singles,
combos, inline entry and modal editing. The presets wrap within narrow layouts.

Tests cover complete-tree byte preservation, fresh/repeated launch, backups,
saved/manual Outlier and implicit legacy lists, empty/nonempty destinations,
rename failures and invalid roots. Currency UI tests cover new button order,
all ten currency labels, click/preview amounts, retained fields and zero writes.


## Next working state: personal settings and analysis descriptions

Stake quick buttons now render from optional journal stakePresetsCents, with the
nine-value template as a fallback only when the property is absent. An explicit
empty array hides the row. The UI and native storage validate 0..12 unique integer
cents in 1..100000000. No schema bump or financial calculation changes. The field
round-trips through JSON backup/restore and native save/load. Old EXEs may drop
this optional preference, so use the new application after folder migration.

Settings own a temporary list editor. Add/edit/remove/up/down/template affect only
the draft. Save uses the normal native ACK/failure flow; closing and reopening
settings reloads saved preferences. The bet editor draft is independent and kept.
Labels use the selected currency/locale, retaining cents where needed. Demo
preferences inherit the real list but never write to the real journal.

AnalysisManager now edits the existing description property (0..160 characters).
Personal card descriptions are escaped and marked data-user-text, so DE/EN
switching cannot translate a user-authored string. Unmodified shipped descriptions
continue to translate. Native CatalogStore already validates/persists descriptions;
changing only one does not invalidate retained browser tabs.

About is a settings section with version/status/licence and expandable local
change notes in DE/EN. build_ui.py reads the Go Version constant for both displays.
The prerelease work status/change notes must be reviewed when publishing.

Verification: 26 JS suites; native storage/analysis/datahome/ownership tests;
Windows vet/GUI build/resources; real Chromium settings/description/favourites/
About at 1380..375px with DE/EN and varied device scales. Public beta1 artifacts
and root README/release notes are immutable. No new app release delivered.


## Public beta 2 package preparation — 2026-12-09

Runtime/UI version: 0.1.0-beta.2; manifest 0.1.0.2. The About section now says
Public beta and New in this version in DE/EN. No functional changes beyond the
previously tested working checkpoint. This section supersedes earlier working-
state publication notes; those sections document history.

The full release has the same eight-path layout as beta1: EXE, source ZIP,
README, cumulative RELEASE_NOTES, LICENSE and three Lizenzen notices. No setup.
The release body lists beta2 changes only; release notes retain beta1 verbatim
below beta2. README still has zero direct binary/archive download links.
Original beta1 archives, binary and root documentation are not overwritten.

The actual Windows profile/migration acceptance remains open and is disclosed
in the release notes. The prepared beta package is not evidence that these
manual checks passed. GitHub upload/publication is performed by the owner.


## Next working state: compact settings — 2026-12-09

Version 0.1.0-beta.3-dev; manifest 0.1.0.3. Public beta2 ZIP/source/binary and
original public documents remain immutable. The discarded design study is a
separate file and is not included in this work tree or package.

ThemeCarousel is local JS with no dependencies. The settings palette is a single
overflow row (five swatches on wider views, three on narrow windows), in the
original Gold-first order. Opening settings resets only its scroll position.
Saved accent selection remains unchanged, even if it is outside the first row.
Pixel/line/page wheel deltas are mapped horizontally; Ctrl+wheel stays available
to the browser. A requestAnimationFrame exponential approach retargets smoothly
under repeated/reversed input. At the actual edge normal vertical scrolling may
continue. Native touch scrolling, previous/next buttons, focus reveal, arrows,
Home/End/Page keys and reduced motion are supported. Scrolling never persists
an accent. The initial visible row, intermediate motion, reversing, edge and
focus behavior are covered in real Chromium as well as deterministic UI tests.

Saved stake favourites are now a short, wrapping list of noninteractive labels.
An explicit Edit control reveals the existing full list editor. Cancel restores
saved values; successful native ACK collapses the editor and returns focus to
Edit without scrolling. Failed saves remain editable. Reopening settings always
starts collapsed. Currency/locale labels update without altering the draft.
Financial preference schema and save/backup behavior are unchanged.

The settings introduction/reopen-setup control and its action handler are removed.
First-run onboarding is retained. At step 2 the secondary new-bet button precedes
the rightmost primary Go to tracker button. Going back restores Continue as the
primary action. The existing save/failure/demo flows remain in place.

The tracker heading now reads AURUM - Dein Tracker / AURUM - Your Tracker.
Calendar/research headings and the existing tracker subtitle are unchanged.
Native browser, ownership, journal validation and financial computations are
byte-identical to public beta2. The only native changes are version/resources.


## Next working state: animated selection menus — 2026-12-09

SelectMenus progressively enhances single native selects with a visible button
combobox. Native elements remain the sole form value/event model; hidden result
selects, multi-select and listboxes are not enhanced. Their clipped native control
keeps ids/values/listeners intact; native programmatic/label focus is forwarded to
the visible control. Dialog focus loops omit only these clipped model controls.
Core enums, validations, journal data and accounting are unchanged.

The local module starts after initial app render, observes dynamic option/disabled/
label/class changes and explicitly refreshes after render/localisation. Updates
compare values before touching DOM, avoiding observer loops. Combo re-renders
clean disconnected entries and enhance new fields. No external dependencies or
remote services were added. Popup content is built with textContent, never option
HTML. Option values and labels remain distinct; translated text never changes
stored enum keys.

Menus use a manual HTML popover top layer when supported, with a positioned local
fallback. Each menu belongs to its source modal, so it remains operable above
native dialogs. Placement is clamped to viewport and may flip upward; internal
scrolling does not move the page. Keyboard focus stays on the combobox with
aria-controls/expanded/activedescendant and a labelled listbox/options. Arrows,
Home/End/Page keys, typeahead, Enter/Space, Escape, Tab, outside pointer/focus and
window blur are supported. Highlighting alone never commits. Actual selection
emits one native input and one change event, with no event for the same value.

Opening uses a 185 ms eased opacity/scale/translation animation, closing 110 ms.
Interrupted opening closes from its computed visual state; stale close animations
cannot affect a newly opened menu. Reduced-motion mode skips the menu animations.
Theme colours apply without altering result green/red.

Verification: 28 JS suites, focused dropdown suite, full Chromium DE/EN layout
matrix and extra real pointer/keyboard/dialog/combination/viewport/reduced-motion
cases. Both old and new native form update paths remain exercised. A manual
Windows/WebView2 and assistive-technology check is still needed before stable
release; this work remains an unreleased beta3-dev test build.


## Next working state: remaining controls and stable filters — 2026-12-09

Test revision 4 remains 0.1.0-beta.3-dev, manifest 0.1.0.3. DateFields keeps ISO
native inputs as the value/event model while displaying local date/month/year
pickers and locale-aware typed inputs. Invalid full dates clear the model rather
than silently keeping an earlier value. UISurfaces handles bounded popover layout,
modal ownership, outside dismissal and reduced-motion transitions. UIChrome
replaces title tooltips, editable-text context menus, numeric spinners and search
clear. Clipboard read/write is a token-protected local RPC used only by explicit
commands; Windows CF_UNICODETEXT handles remain bounded and correctly owned.
Provider pages and Windows file dialogs/window controls remain system-integrated.

The filter grid reserves a reset-button slot and fixed select columns with
responsive rows. Search uses the trimmed, NFC-normalized query only at three or
more Unicode characters; shorter changes skip list/stat rerenders when the
effective query is unchanged. Other filters still intersect normally. Counter
animations use an aria-hidden visual layer over immediately final accessible
values, zero-to-target easing over 420ms, exact final values, frame cancellation,
font fitting and a fixed card-value height. Reduced motion skips counting.
Calendar DOM and PNG/PDF now say Gewinntage / Winning days with X / X and no
secondary decided-day text. Accounting, schema, native storage and analysis
ownership code are unchanged. Run tracker_motion_ui_test, ui_chrome_test,
tracker_stability_layout_test and ui_chrome_layout_test in addition to the prior
suites; real Windows clipboard/WebView2/screenreader acceptance remains open.


## Counter refinement: test revision 5 — 2026-12-09

Counters now interpolate from their visible current numeric state to the new
target over the existing 420ms ease-out. WeakMap targets provide the previous
settled value; active frame state takes precedence during rapid retargets. No
localized-number parsing is used. Zero targets, decreases and sign crossings
animate as well. Unchanged targets retain their active layer. First load and
unavailable previous numeric values appear directly, as does reduced motion.
The visual font fits both endpoints while card dimensions stay fixed. Native,
financial, storage and profile code remains byte-identical to test revision 4.


## Cold menu opening: test revision 6 — 2026-12-09

SelectMenus prepares detached menu rows/listeners in idle slices (up to two
visible fields per slice), with an 80ms timeout fallback. Pointer/focus intent
also prepares an individual field. Nothing opens, takes focus, enters the
accessibility tree or writes the journal during preparation. Open consumes a
fresh prepared state; closing schedules its replacement. Every state has its
own node and close animation, so delayed cleanup cannot remove a new menu.
Option signatures invalidate preparation for labels, values, order and disabled
state; actual selection is refreshed on open. Hidden/disconnected/disabled fields
are skipped. Dynamic controls use the same path. No persistent cache is added.

Menu size uses cached label hints and one content-height measurement rather than
alternating width/height reads and writes. Menu-only DOM insertion/removal no
longer triggers global select/date/chrome refreshes. The menu keeps its dark
surface, border, shadow, opacity/transform motion and reduced-motion behavior,
without animated filter blur or backdrop capture. Native browser code,
financial logic, data schema and storage remain unchanged from test revision 5.
Linux headless Chromium timing is diagnostic only; it cannot establish Windows
GPU/WebView2 latency. Practical cold-start acceptance remains open.


## Public beta 3 package preparation — 2026-12-09

The owner approved test revision 6 for release. Runtime/UI version 0.1.0-beta.3,
manifest remains 0.1.0.3. Only release metadata, About captions/translations,
documentation and corresponding assertions change from that approved build.
Functional frontend modules, native browser/clipboard/storage, schemas and vendor
code are unchanged. GitHub publication requires a confirmed repository and access;
package preparation alone does not mean publication. No installer is shipped.


## Beta 4 — Studio only — 2026-12-10

Start from the immutable released beta3 source, not a lab branch. New files:
ui/studio.js, studio.html, studio.css. Existing app.js only constructs a read-only
Studio controller and refreshes it during render; shell gains a button/dialog and
help/release text. build_ui embeds these files. Existing native files are byte-
identical except the Version constant; manifest/resource version is 0.1.0.4.
No data-home, mutex, bridge, schema, accounting or browser changes. No CSV import,
source links, research editor, analysis split or lab resolver is included.

Studio snapshot uses shared Core.stats/days/profit with integer-cent totals; no
new financial settlement formula. Weeks start Monday, formatted through I18n
locale with two-digit day/month and full year. Curve display ends at the last
recorded outcome (or nonzero profit) within the selected period, including all
period profit; it does not manufacture future daily points. Zero/pending-only
periods show an empty-chart message. The square and story canvases are exactly
1080x1080 and 1080x1920. Branding is unconditional; no UI/config flag removes it.
W/L/P colors are fixed independently of the selected accent. PNG is the only
new export type; native export uses the established acknowledged file interface.

Tests: studio_core_test for exact parity/date/color/branding/hiding invariants,
studio_ui_test for filter independence, no writes, zoom, localization and native
export ACK/error. Existing suites cover old functions. Real Chromium matrix:
DE/EN, three templates, two formats, three periods; 1380..375px modal and 100%
preview. Native browser/storage/vendor/core hashes match beta3. Full native
Windows runtime acceptance remains open.


## Pick-card preview — 2026-12-10

ui/tip-cards.js takes immutable per-click snapshots using the shared Core profit,
market/selection presentation, current language/currency/accent and demo flag.
PNG uses a 1200px canvas with separate pending and settled compositions. Text
wraps using measured font metrics; the canvas grows for all accumulator legs.
No new journal fields or accounting formulas. No journal notes/bookmaker fields
are exported. Missing concrete winner selections are rejected before drawing.
The share action uses the established acknowledged native file-export bridge,
with a busy guard and finally cleanup. Snapshot values survive intervening UI
changes. Buttons are PNG/Edit/Delete; duplication handler/editor branches are
removed. Existing text-copy commands stay available.
New tests: tip_cards_core_test.cjs, tip_cards_ui_test.cjs. Existing combo tests
now create the second slip independently through the entry form, preserving
manual-void and cashout regression coverage without a duplication dependency.


## Beta 5 release refinement — 2026-12-10

Per-bet actions are Edit, Delete, Share. Event titles use measured single-line
font fitting without truncation. Selection ink bounds determine true centering;
market labels are above the selection and larger. Single selection panels are
compact. Individual accumulator odds are larger, vertically centered and right
aligned. Pending and settled exports use Recorded in AURUM (except demo labels).
Accounting, journal schema, local storage and native bridge code are unchanged.
The new export component is read-only and uses the existing native save bridge.
Browser-render tests use a controlled bridge; actual Windows acceptance is separate.

Typography refinement: main event maximum 50px (44px for combo names), weight 500; leg events 34px/500. Softer event color #d8dde5; adjusted title spacing. Selection and result emphasis preserved.

Current export typography: bundled Manrope variable font, 700-weight centered event labels (54px single / 48px combo title / 38px leg titles). All card text uses the same face. Await AurumTipCards.ready() before painting; failed font loads abort export and allow retry. CSP permits data fonts only. Full font license included in Settings and distribution.


## Optional participant metadata — 2026-12-10

Singles and legs can carry eventType (match/player); match records carry homeTeam
and awayTeam. Their canonical event is homeTeam + " - " + awayTeam. Player records
use event unchanged. Both JS and native storage validate the metadata; existing
version-5 entries without it remain valid. Untouched legacy subjects retain their
original event/metadata. Unambiguous legacy separators are inferred for display,
while prop markets and explicit player subjects are not split. Input drafts are
separate for each mode and each accumulator leg. The export centers the separator
at x=600 and fits both names with one font size. Native/file and browser UI tests
exercise backup, persistence and mixed accumulators. Accounting functions unchanged.

## Player-market entry context

`Core.marketsFor(sport, eventType)` separates match and player menus. The undefined
context retains the union for historical journal loading/validation; the UI
requires a supported market for new or changed entries. A disabled historical
option retains an old stored market on an otherwise unchanged edit. Source keys
(`Sieger`, `PRA`) stay compatible; display labels use `1x2` and `PAR`. No journal
path, schema version, native bridge or financial formula changes in this patch.
`PLAYER_MARKETS.md` records researched categories, sources and limitations.

## Unreleased · bet slip preview · 11 December 2026

Tracker titles now invoke `tip-preview`; the edit action remains on the pencil.
`tipImageSnapshot`, `renderTipImage`, and `saveTipImage` share the existing immutable
card model, embedded font/canvas renderer, native export bridge, filenames and
save/cancel behavior. Preview downloads serialize the displayed canvas itself.
The dialog releases its canvas on close, ignores stale font/render completions,
restores focus/scroll and retries rendering errors. It never saves journal data.

Run `node tip_preview_ui_test.cjs` with jsdom as for the other UI suites.
See `../docs/UNRELEASED.md` for current validation and Windows acceptance steps.


## Release candidate · Beta 6 · 11 December 2026

The owner requested packaging the title-click bet slip preview and current
README work for v0.1.0-beta.6. Runtime and manifest versions are now 0.1.0-beta.6 /
0.1.0.6. The existing COFF resource object had its one same-length manifest
version updated; all icon resources are preserved and checked against AURUM.ico.
The legacy NSIS sources are not part of this portable release workflow.

The root README replaces the retired website. Post-publication README files in
Nach-Release/ target the exact Beta 6 asset. Do not enable Pages or deploy an
index.html. No journal migration, cloud service or automatic social posting has
been introduced. This is a prepared build, not a claim of publication.
