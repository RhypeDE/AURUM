# Local go-webview2 adaptations for AURUM v0.1.0-beta.3-dev

Base dependency remains github.com/jchv/go-webview2 at the version pinned in go.mod.
Original MIT license/copyright notices remain in vendor and THIRD_PARTY_NOTICES.txt.
Do not run go mod vendor without preserving these local adaptations and the SDK
loader license that accompanies the existing embedded loader DLL.

- pkg/edge/aurum_browser_windows.go: additive external-browser adapter with
  message/host-object disabling, typed COM event callbacks, source/history state,
  safe navigation callback, user-popup routing, browser commands and close.
- pkg/edge/chromium.go: exposes initialization error state and optional adapter
  ownership; checks environment/controller completion errors without log.Fatal;
  reposts WM_QUIT when initialization is interrupted; corrects GetPermissionKind
  to pass a pointer to the enum. The ordinary local journal still uses the original
  wrapper API and has no remote document in its WebView.

COM IIDs and base vtable ordering were checked against the official NuGet package:
https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg

Package SHA-512 (base64):
pDLSrpyma3xyOGXlw3Aowy7XceBdeJbukZzKLVdPCFvyfnn8PrCLylMn6c456ja0TcOOal8IdQCVONDRU2OGkw==

The reference header was build/native/include/WebView2.h. The downloaded SDK is
only a development reference, not an added runtime dependency or bundled download.
The existing WebView2 loader license remains included unchanged.

Primary references:
- https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/security
- https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/threading-model
- https://learn.microsoft.com/en-us/microsoft-edge/webview2/reference/win32/icorewebview2

Provider websites are independent external content. This code does not assert
provider login compatibility or bypass browser, login or subscription restrictions.

4.5 additions in aurum_browser_windows.go:
- Checked controller bounds, visibility and parent-position notifications.
- Checked external Navigate; separate loading/loaded/broken state and stale-start
  completion gate. Ready is no longer inferred from controller construction.
- ProcessFailed callback (IID 79e0aea4-990b-42d9-aa1d-0fcc2e5bc7f1) uses the pinned
  SDK base get_ProcessFailedKind slot. Browser-process exit permits clean retry.
The external controller is now directly parented to the main HWND. No untrusted
remote document receives access to the trusted renderer's bridge.


4.5.1 additions:
- common.go/webview.go: UI-thread SetContentHeight and SetClientResizeHandler.
  WM_SIZE and explicit sizing respect the local controller's restricted height;
  callbacks report the full native client dimensions even for height-only changes.
- pkg/edge/aurum_browser_windows.go: checked ResizeTo for the trusted controller;
  changes bounds without changing its visibility, settings or message bridge.
  The external controller still receives no journal RPC or host objects.
- No HWND-class guessing, reparenting, cache deletion or GPU/security flag changes.


4.6 lifetime additions for closable analysis tabs:
- chromium.go: closed/extra-WebView-reference flags; late environment/controller
  completion guards after close; records the existing extra WebView AddRef.
- aurum_browser_windows.go: releases the temporary settings getter reference;
  idempotent CloseBrowser removes external events, closes the controller and
  balances owned WebView/controller/environment references before clearing pointers.
- The journal wrapper's ordinary creation/visibility behavior remains unchanged.
  These changes add no SDK interfaces and retain the same pinned header/loader.


4.6.1 close-path correction:
- chromium.go no longer adds a redundant reference after GetCoreWebView2; its
  owned result is retained normally. WebResourceRequested returns immediately
  for closed/unused views and logs lookup errors instead of log.Fatal.
- aurum_browser_windows.go releases the single owned WebView reference and keeps
  Go callback storage reachable through teardown with runtime.KeepAlive. Native
  Close HRESULT and teardown phases are logged. UI-thread disposal is dispatched
  by the host after WebMessageReceived returns, with correlated completion.
- The user-observed native exit has not been reproduced under Windows here;
  successful portable tests/cross-build are not a live verification of the fix.


4.6.2 settings lifetime correction:
- ConfigureExternalBrowser contained TWO deferred Release calls for one acquired
  settings pointer in 4.6 and 4.6.1. That over-release was erroneous and is removed.
- internal/ownership scopes that acquired pointer around its two settings writes,
  with one release on success/error/panic. Portable reference-counter regression
  tests cover provider survival until its own later cleanup. vendor/modules.txt
  registers the local package. No new dependency or SDK interface is introduced.
- The user log stopping inside controller.Close is consistent with corrupted
  native lifetime state, but native Windows resolution has not been live verified.
