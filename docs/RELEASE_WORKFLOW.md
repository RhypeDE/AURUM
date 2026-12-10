# AURUM · Repository and release workflow

Maintainer reference · recorded 11 December 2026 · [machine-readable layout](release-layout.json)

This records the owner's accepted packaging and documentation preferences for
future work. Read it before preparing another AURUM release. If a newer user
instruction changes the layout, update this document and the JSON together.

## Repository structure

| Path | Purpose |
| --- | --- |
| `README.md` | Compact English project introduction; default language |
| `docs/README.de.md` | German public translation; links resolved from docs/ |
| `app/` | Unpacked application source, build inputs, tests and vendored dependencies |
| `docs/` | User guides, screenshots, example-data explanation and this workflow |
| `index.html` | Current self-contained GitHub Pages landing page at repository root |
| `RELEASE_NOTES.md` | Current English-first release notes with German in a details block |
| `LICENSE` and `Lizenzen/` | Project license and third-party notices |

Do not put the executable or a source ZIP back into the repository root.
The public language variants are README.md and docs/README.de.md; no extra
README.en.md redirect is needed. Upstream dependency READMEs/licenses in vendor
remain intact. App-internal documentation can serve development purposes, but
must not be treated as additional public landing pages or copied over the root
README. Remove obsolete duplicate app-language landing pages only deliberately,
with their remaining links checked first.

The observed repository still has index.html at the root and no docs/index.html.
Its Pages settings were not read. Keep this entry location until an explicit
coordinated migration changes both the file and the publishing configuration.
Do not move it to docs/ just because the user documentation is stored there.

## Future delivery package

Deliver a ZIP with clearly separated folders:

| Package path | What the user does with it |
| --- | --- |
| `Repository/` | Copy its contents into the cloned repository, preserving app/ and docs/ |
| `Release/AURUM.exe` | Attach this exact filename to the new GitHub release |
| `Release/AURUM-v{version}-Windows-x64.zip` | Optional portable bundle containing the EXE, LICENSE and third-party notices |
| `Release/SHA256SUMS.txt` | Checksums of the actual release artifacts |
| `Release/RELEASE_NOTES.md` | Copy into the GitHub release description |
| `GITHUB-ANLEITUNG.txt` | Manual upload instructions; do not upload this helper to the root |

The overall delivery ZIP is a handover package, not the default end-user download.
Keep AURUM.exe as the stable release asset name. The source must be readable under
app/ at the commit tagged for that release. A separate source ZIP may be offered
as an optional release asset; it is not the sole source publication and does not
return to the main file list. GitHub's generated tag archive must contain the
matching unpacked sources.

For README-only work, ship only the changed repository files and instructions.
Do not rebuild the EXE, alter an existing release or invent a new app version.

## Content standard

- English is the default; German remains one click away. Verify relative paths
  separately for README.md, docs/README.de.md and the guides.
- Lead with a concrete task: record bets, calculate net profit/loss and export
  results without maintaining spreadsheet formulas.
- State free Windows use, no AURUM account, no subscription and local storage
  near the beginning. Do not imply external research providers are free or
  account-free.
- Give a short entry → result → export workflow and first-use instructions.
- Put requirements, unsigned-beta status, local storage path, backups and the
  unencrypted-file status in accessible, understandable places. Do not promise
  that a checksum, antivirus result or source publication certifies safety.
- Keep long feature lists, extra screenshots and storage details collapsible.
  Avoid repetitive marketing headings and guaranteed-profit implications.
- README links open release pages, not an automatic direct EXE download.
  The website's download button may use the versioned direct release asset URL.
- Use readable app screenshots with consistent, labeled example data and losing
  days. Historical dates, results and archived quotes must be checked when shown.
  Picks and stakes remain illustrative. Do not reintroduce the rejected video demo.
- Provide future patchnotes in English first and German in an expandable block.

## Release procedure

1. Read the latest user request, this file and release-layout.json. Check the live
   repository layout and latest published tag before choosing the next version.
   At this checkpoint Beta 5 is public; do not overwrite its tag or release files
   when shipping future application changes.
2. Start from the matching current source under app/. Apply the authorized changes
   and relevant checks. Preserve the journal folder and existing data. The normal
   data path remains `%LOCALAPPDATA%\AURUM . Wettjournal\Daten\journal.json`.
3. Build the Windows executable from that source. Record its hash and size. State
   which checks ran and any practical Windows/WebView2 acceptance still pending.
4. Prepare Repository/ and Release/ with consistent version labels. No personal
   journals, login profiles, credentials, local caches or build outputs belong in
   the published source tree. Keep required vendor code, resources and licenses.
5. Update the website's version, asset URL, byte size and SHA-256 using the actual
   new EXE. Its download must target the exact release tag and AURUM.exe filename.
6. Give the user a complete package and numbered GitHub instructions in the chat
   response as well as in GITHUB-ANLEITUNG.txt. The user publishes manually; do not
   push commits, publish a release or change Pages without a new explicit request.
7. Upload/commit the source and documentation, then create the new version tag at
   the matching commit. Attach the exact EXE, portable bundle if provided and
   checksums; paste bilingual patchnotes and mark beta releases as pre-releases.
8. Confirm the new release download exists before publishing the updated website
   entry. If its versioned URL is not live yet, keep the old live page until then.
9. The root and German README, guides, image captions, source links and release
   notes must be checked with their actual final destinations. Old releases and
   the user's journal must not be changed as part of packaging.

## Remembering this workflow

This file and release-layout.json are durable project instructions, not a claim
of permanent chat memory. Keep them in the repository. On a future conversation,
point to the repository or provide these files so the packaging convention can
be read again. The app/NEXT_RELEASE.md reminder links back here.

## Reference documentation

- [GitHub release management](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)
- [GitHub source archives](https://docs.github.com/en/repositories/working-with-files/using-files/downloading-source-code-archives)
- [GitHub Pages publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
