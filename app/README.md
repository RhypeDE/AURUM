# AURUM application source · v0.1.0-beta.6

This folder contains the Windows application, editable UI, vendored dependencies
and tests. See the [project introduction](../README.md),
[German introduction](../docs/README.de.md), [user guide](../docs/GUIDE.en.md) and
[release workflow](../docs/RELEASE_WORKFLOW.md).

Build and verification commands are in [DEVELOPMENT.md](DEVELOPMENT.md).
Regenerate ui.html with `python build_ui.py` after UI changes, then cross-build
or build the Windows x64 executable with the Go toolchain described there.
The release is portable; the legacy installer sources are not built or shipped
as an installer. Required dependency licences remain with the source.

The journal is stored outside the executable; changing the EXE does not reset
it. Preview and export paths must remain read-only. Source is unpacked in app/,
not published solely as a ZIP. There is no accompanying public website.
