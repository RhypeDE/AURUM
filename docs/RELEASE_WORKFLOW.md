# AURUM · Repository and release workflow

Owner's current preferences · updated 11 December 2026 · [path metadata](release-layout.json)

## Public entry: the repository README

The owner has discontinued the public website. README.md is now the product
introduction, with docs/README.de.md as its German translation. Keep the compact
black/gold design, a clear benefit statement, a real screenshot and a prominent
working AURUM.exe download button. GitHub controls document styling: branded
headers/buttons are local SVG images linked from ordinary HTML/Markdown.
No custom scripts, CSS, external image generators or badge services are required.

Do not build, upload or re-enable GitHub Pages as part of an app or documentation
update. The repository may still contain an older index.html; its presence does
not authorize deployment. Deleting that file or changing Pages settings is a
separate task. Do not promise that using GitHub alone resolves legal duties.

## Repository structure

| Path | Purpose |
| --- | --- |
| README.md | Compact English introduction and direct public EXE download |
| docs/README.de.md | German translation, with paths resolved from docs/ |
| app/ | Unpacked source, build inputs, tests and vendored dependencies |
| docs/ | Guides, screenshots, example evidence and workflow |
| RELEASE_NOTES.md | English-first patchnotes, German in an expandable section |
| LICENSE and Lizenzen/ | Project and dependency licensing |

Keep EXEs and source ZIPs out of the repository root. No third public README or
README.en.md redirect is needed. Retain dependency licences and vendor READMEs.
Keep developer documentation distinct from the two public introductions.

## Download button and version updates

Verified public baseline: **v0.1.0-beta.5**. The download asset is:

https://github.com/RhypeDE/AURUM-Bet-Tracker/releases/download/v0.1.0-beta.5/AURUM.exe

The root README and German README have both a linked button image and a normal
text download link. Both link to the same public asset. Keep the separate release
list link for older versions and patchnotes. The SVG button labels are version
independent; the version appears as ordinary text beneath the button.

All observed releases are prereleases. Do not assume a latest/download shortcut
resolves to the newest beta. Check the actual release and AURUM.exe asset first.
For the next app release, update both language files' download URLs, both visible
version labels and release-layout.json only after the new public asset exists.

The owner has requested the Beta 6 release package, including the bet-slip
preview. It is prepared locally, not published by the agent. Repository/ keeps
verified Beta 5 README links working during source upload. After publishing the
Beta 6 EXE asset, upload the contents of Nach-Release/ to switch the two README
files and download metadata. Follow GITHUB-ANLEITUNG.txt in the delivery.

## Sharing as a visible product benefit

Keep the dedicated post-ready bet-card section prominent in both README
languages. Show the difference between a pending pick and a settled result with
net profit/loss. Name Telegram, X and Instagram as places users can upload the
exported PNG; do not imply automatic posting or platform integrations. The share
icon is already in public Beta 5. The click-on-title preview is prepared for Beta 6.
Use the actual public exporter for example images and retain example labels.

## Content standard

- English is the default, with German one click away. Verify language, guide and
  image paths separately from each file's directory.
- Explain what AURUM does: manual bet entry and settlement, automatic profit/loss
  and daily records, shareable graphics. Avoid repetitive marketing slogans.
- State free Windows use, no AURUM account, no subscription and local storage
  near the beginning. Research websites retain their own accounts and rules.
- Keep extra screenshots and data details collapsed. Include first-use steps and
  link to understandable WebView2/Windows startup help.
- Keep the data path, backup behavior and unencrypted-file status accurate.
  AURUM's normal journal path remains
  %LOCALAPPDATA%\AURUM . Wettjournal\Daten\journal.json.
- Preserve the existing journal, currencies, schema and financial calculations
  unless the user specifically authorizes a change.
- Screenshots share one clearly illustrative journal with losing days. The current
  images use December 2024 historical fixtures/archived odds and illustrative
  stakes of EUR 25–50. Preserve the evidence note and modest example results.
- Show only released capabilities in the public README. No rejected video demo,
  profit guarantees or claims that a checksum/antivirus check certifies safety.
- Future patchnotes remain English first, with German in a details block.

## Packaging and publishing

For app releases deliver:

- Repository/: actual repository paths with unpacked app/ source and docs.
- Release/: AURUM.exe, optional portable ZIP and SHA256SUMS.txt.
- GITHUB-ANLEITUNG.txt: numbered manual publishing instructions.

Repeat the instructions in the chat response. The user publishes manually;
preparing files does not authorize pushing commits, making a release, changing
Pages or sending third-party messages.

1. Read the latest user request, this file and release-layout.json. Check the live
   repository and releases before choosing a new version.
2. Start from the matching current app/ source, retaining authorized unreleased
   work. Perform relevant checks and build the Windows EXE when an app release is
   requested. Record its SHA-256, size and any Windows acceptance still pending.
3. Prepare matching source/version labels and English/German patchnotes. Include
   required vendor/resource/licence files; exclude private journals, login
   profiles, credentials, caches and build outputs from source publication.
4. Commit unpacked source and documentation, create the tag at the corresponding
   commit, attach the exact executable/checksums and mark betas as prereleases.
5. After the public asset exists, update both README download links and version
   labels. Do not enable a website. Check relative paths at their final locations.
6. Preserve old releases and the user's data. Never overwrite an old tag or EXE
   to publish a different build under an already used version.

For README-only work, ship only the relevant repository files and instructions.
Do not rebuild the app or invent a new version. Local preview HTML/images belong
outside Repository/ and must not be uploaded as a replacement website.

## Archived website preferences

If the owner explicitly resumes a website later, the prior self-contained entry
was index.html at the repository root. Coordinate Pages configuration and entry
location at that time; do not infer them from the docs/ folder name.

The owner's former Google verification value is retained in release-layout.json
for that possible future task:

<meta name="google-site-verification" content="yZgQfOm5jO4ZYuJ9Ro0FM-AKBmCt2PpL2_QqNV_PsUg" />

Preserving this record does not require publishing a page and is not evidence
of Google indexing or verification. The website remains discontinued.

## Carrying these preferences forward

This file and release-layout.json are durable project instructions. Keep them
with the repository and refer to them during future work; they are not a promise
of permanent chat memory. app/NEXT_RELEASE.md points future work to this workflow.
