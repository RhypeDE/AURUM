//go:build windows

package edge

// AURUM's additive WebView2 adapter. The ABI/IIDs are verified against the
// official Microsoft.Web.WebView2 1.0.2903.40 WebView2.h (NuGet SDK).
import (
	"fmt"
	"github.com/jchv/go-webview2/internal/ownership"
	"github.com/jchv/go-webview2/internal/w32"
	"golang.org/x/sys/windows"
	"log"
	"runtime"
	"sync/atomic"
	"unsafe"
)

type BrowserState struct {
	URL          string `json:"url"`
	CanGoBack    bool   `json:"canGoBack"`
	CanGoForward bool   `json:"canGoForward"`
	Loading      bool   `json:"loading"`
	Loaded       bool   `json:"loaded"`
	Broken       bool   `json:"broken"`
	Error        string `json:"error"`
}
type browserEvents struct {
	navigationID uint64
	handlers     []*browserEvent
	tokens       []_EventRegistrationToken
	remove       []ComProc
	allow        func(string) bool
	changed      func(BrowserState)
	loading      bool
	loaded       bool
	broken       bool
	waitingStart bool
	failure      string
	closed       bool
}
type browserEventVtbl struct{ QueryInterface, AddRef, Release, Invoke ComProc }
type browserEvent struct {
	vtbl   *browserEventVtbl
	iid    windows.GUID
	refs   int32
	invoke func(*ICoreWebView2, unsafe.Pointer) uintptr
}

var browserIUnknown = windows.GUID{Data4: [8]byte{0xc0, 0, 0, 0, 0, 0, 0, 0x46}}
var browserEventTable = browserEventVtbl{
	NewComProc(func(h *browserEvent, iid *windows.GUID, object *unsafe.Pointer) uintptr {
		if object == nil {
			return 0x80004003
		}
		out := object
		*out = nil
		if iid != nil {
			g := *iid
			if g == browserIUnknown || g == h.iid {
				*out = unsafe.Pointer(h)
				atomic.AddInt32(&h.refs, 1)
				return 0
			}
		}
		return 0x80004002
	}),
	NewComProc(func(h *browserEvent) uintptr { return uintptr(atomic.AddInt32(&h.refs, 1)) }),
	NewComProc(func(h *browserEvent) uintptr { return uintptr(atomic.AddInt32(&h.refs, -1)) }),
	NewComProc(func(h *browserEvent, sender *ICoreWebView2, args unsafe.Pointer) uintptr {
		return h.invoke(sender, args)
	}),
}

func browserHR(hr uintptr) error {
	if int32(hr) < 0 {
		return fmt.Errorf("WebView2 HRESULT 0x%08x", uint32(hr))
	}
	return nil
}
func browserString(object unsafe.Pointer, proc ComProc) (string, error) {
	var p *uint16
	hr, _, _ := proc.Call(uintptr(object), uintptr(unsafe.Pointer(&p)))
	if err := browserHR(hr); err != nil {
		return "", err
	}
	if p == nil {
		return "", nil
	}
	defer windows.CoTaskMemFree(unsafe.Pointer(p))
	return windows.UTF16PtrToString(p), nil
}
func browserBool(object unsafe.Pointer, proc ComProc) bool {
	var b int32
	hr, _, _ := proc.Call(uintptr(object), uintptr(unsafe.Pointer(&b)))
	return int32(hr) >= 0 && b != 0
}
func (e *Chromium) BrowserState() BrowserState {
	if e.webview == nil {
		return BrowserState{Error: "Die Webseitenansicht ist nicht bereit"}
	}
	source, _ := browserString(unsafe.Pointer(e.webview), e.webview.vtbl.GetSource)
	state := BrowserState{URL: source, CanGoBack: browserBool(unsafe.Pointer(e.webview), e.webview.vtbl.GetCanGoBack), CanGoForward: browserBool(unsafe.Pointer(e.webview), e.webview.vtbl.GetCanGoForward)}
	if e.externalEvents != nil {
		state.Loading = e.externalEvents.loading
		state.Loaded = e.externalEvents.loaded
		state.Broken = e.externalEvents.broken
		state.Error = e.externalEvents.failure
	}
	return state
}
func (e *Chromium) publishBrowserState() {
	if e.externalEvents != nil && !e.externalEvents.closed && e.externalEvents.changed != nil {
		e.externalEvents.changed(e.BrowserState())
	}
}
func (e *Chromium) addBrowserEvent(iid string, add, remove ComProc, invoke func(*ICoreWebView2, unsafe.Pointer) uintptr) error {
	guid, err := windows.GUIDFromString(iid)
	if err != nil {
		return err
	}
	h := &browserEvent{vtbl: &browserEventTable, iid: guid, refs: 1, invoke: invoke}
	var token _EventRegistrationToken
	hr, _, _ := add.Call(uintptr(unsafe.Pointer(e.webview)), uintptr(unsafe.Pointer(h)), uintptr(unsafe.Pointer(&token)))
	if err := browserHR(hr); err != nil {
		return err
	}
	e.externalEvents.handlers = append(e.externalEvents.handlers, h)
	e.externalEvents.tokens = append(e.externalEvents.tokens, token)
	e.externalEvents.remove = append(e.externalEvents.remove, remove)
	return nil
}

type browserNavigationArgsVtbl struct {
	_IUnknownVtbl
	GetURI, GetIsUserInitiated, GetIsRedirected, GetRequestHeaders, GetCancel, PutCancel, GetNavigationID ComProc
}
type browserNavigationArgs struct{ vtbl *browserNavigationArgsVtbl }
type browserPopupArgsVtbl struct {
	_IUnknownVtbl
	GetURI, PutNewWindow, GetNewWindow, PutHandled, GetHandled, GetIsUserInitiated, GetDeferral, GetWindowFeatures ComProc
}
type browserPopupArgs struct{ vtbl *browserPopupArgsVtbl }
type browserProcessArgsVtbl struct {
	_IUnknownVtbl
	GetProcessFailedKind ComProc
}
type browserProcessArgs struct{ vtbl *browserProcessArgsVtbl }

// ConfigureExternalBrowser must run before navigating to any remote document.
// This view has no app bindings/host objects and may not post messages to the host.
func (e *Chromium) ConfigureExternalBrowser(allow func(string) bool, changed func(BrowserState)) error {
	if e.webview == nil || e.controller == nil {
		return fmt.Errorf("WebView2 konnte nicht initialisiert werden")
	}
	// COM reports HRESULT, not Win32 GetLastError. Use the actual return value
	// here so stale last-error values cannot falsely abort a working controller.
	var settings *ICoreWebViewSettings
	hr, _, _ := e.webview.vtbl.GetSettings.Call(uintptr(unsafe.Pointer(e.webview)), uintptr(unsafe.Pointer(&settings)))
	if err := browserHR(hr); err != nil {
		return err
	}
	if settings == nil {
		return fmt.Errorf("WebView2-Einstellungen sind nicht verfügbar")
	}
	if err := ownership.Use(func() {
		settings.vtbl.Release.Call(uintptr(unsafe.Pointer(settings)))
	}, func() error {
		for _, setter := range []ComProc{settings.vtbl.PutIsWebMessageEnabled, settings.vtbl.PutAreHostObjectsAllowed} {
			hr, _, _ := setter.Call(uintptr(unsafe.Pointer(settings)), 0)
			if err := browserHR(hr); err != nil {
				return err
			}
		}
		return nil
	}); err != nil {
		return err
	}
	var err error
	e.SetGlobalPermission(CoreWebView2PermissionStateDeny)
	e.MessageCallback = nil
	e.externalEvents = &browserEvents{allow: allow, changed: changed}
	v := e.webview.vtbl
	if err = e.addBrowserEvent("{9adbe429-f36d-432b-9ddc-f8881fbd76e3}", v.AddNavigationStarting, v.RemoveNavigationStarting, func(_ *ICoreWebView2, args unsafe.Pointer) uintptr {
		a := (*browserNavigationArgs)(args)
		uri, readErr := browserString(args, a.vtbl.GetURI)
		if readErr != nil || !allow(uri) {
			a.vtbl.PutCancel.Call(uintptr(args), 1)
			e.externalEvents.loading = false
			e.externalEvents.loaded = false
			e.externalEvents.failure = "Dieser Link kann hier nicht geöffnet werden."
			e.publishBrowserState()
			return 0
		}
		var navigationID uint64
		a.vtbl.GetNavigationID.Call(uintptr(args), uintptr(unsafe.Pointer(&navigationID)))
		e.externalEvents.navigationID = navigationID
		e.externalEvents.waitingStart = false
		e.externalEvents.loading = true
		e.externalEvents.loaded = false
		e.externalEvents.failure = ""
		e.publishBrowserState()
		return 0
	}); err != nil {
		return err
	}
	// Use native source/history events, never DOM messages from the remote site.
	for _, registration := range []struct {
		iid         string
		add, remove ComProc
	}{
		{"{3c067f9f-5388-4772-8b48-79f7ef1ab37c}", v.AddSourceChanged, v.RemoveSourceChanged},
		{"{c79a420c-efd9-4058-9295-3e8b4bcab645}", v.AddHistoryChanged, v.RemoveHistoryChanged},
	} {
		if err = e.addBrowserEvent(registration.iid, registration.add, registration.remove, func(_ *ICoreWebView2, _ unsafe.Pointer) uintptr { e.publishBrowserState(); return 0 }); err != nil {
			return err
		}
	}
	if err = e.addBrowserEvent("{d33a35bf-1c49-4f98-93ab-006e0533fe1c}", v.AddNavigationCompleted, v.RemoveNavigationCompleted, func(_ *ICoreWebView2, args unsafe.Pointer) uintptr {
		if e.externalEvents.waitingStart {
			return 0
		}
		a := (*ICoreWebView2NavigationCompletedEventArgs)(args)
		var navigationID uint64
		a.vtbl.GetNavigationId.Call(uintptr(args), uintptr(unsafe.Pointer(&navigationID)))
		if e.externalEvents.navigationID != 0 && navigationID != e.externalEvents.navigationID {
			return 0
		}
		success := browserBool(args, a.vtbl.GetIsSuccess)
		e.externalEvents.loading = false
		e.externalEvents.loaded = success && e.externalEvents.failure == ""
		if !success && e.externalEvents.failure == "" {
			e.externalEvents.failure = "Die Seite konnte nicht geladen werden. Bei Bedarf im Browser öffnen."
		}
		e.publishBrowserState()
		return 0
	}); err != nil {
		return err
	}
	if err = e.addBrowserEvent("{79e0aea4-990b-42d9-aa1d-0fcc2e5bc7f1}", v.AddProcessFailed, v.RemoveProcessFailed, func(_ *ICoreWebView2, args unsafe.Pointer) uintptr {
		a := (*browserProcessArgs)(args)
		var kind int32
		hr, _, _ := a.vtbl.GetProcessFailedKind.Call(uintptr(args), uintptr(unsafe.Pointer(&kind)))
		if int32(hr) >= 0 && kind <= 2 {
			e.externalEvents.loading = false
			e.externalEvents.loaded = false
			e.externalEvents.broken = kind == 0
			e.externalEvents.failure = "Die Webseitenansicht wurde unterbrochen. Bitte erneut versuchen oder im Browser öffnen."
			e.publishBrowserState()
		}
		return 0
	}); err != nil {
		return err
	}
	return e.addBrowserEvent("{d4c185fe-c81c-4989-97af-2d3fa7ab5651}", v.AddNewWindowRequested, v.RemoveNewWindowRequested, func(_ *ICoreWebView2, args unsafe.Pointer) uintptr {
		a := (*browserPopupArgs)(args)
		a.vtbl.PutHandled.Call(uintptr(args), 1)
		uri, err := browserString(args, a.vtbl.GetURI)
		if err == nil && browserBool(args, a.vtbl.GetIsUserInitiated) && allow(uri) {
			_ = e.NavigateBrowser(uri)
		}
		return 0
	})
}

// ResizeTo changes only the local controller bounds, preserving visibility and
// settings. It is also used for the trusted journal's non-overlapping top strip.
func (e *Chromium) ResizeTo(width, height int32) error {
	if e.controller == nil || width < 1 || height < 1 {
		return fmt.Errorf("Webansicht ist nicht bereit")
	}
	bounds := w32.Rect{Right: width, Bottom: height}
	hr, _, _ := e.controller.vtbl.PutBounds.Call(uintptr(unsafe.Pointer(e.controller)), uintptr(unsafe.Pointer(&bounds)))
	return browserHR(hr)
}

// SetBrowserSurface positions this controller directly in the top-level HWND.
// Read the actual HRESULT: COM does not report failure through GetLastError.
func (e *Chromium) SetBrowserSurface(x, y, width, height int32, visible bool) error {
	if e.controller == nil || width < 1 || height < 1 {
		return fmt.Errorf("Webseitenfläche ist nicht bereit")
	}
	bounds := w32.Rect{Left: x, Top: y, Right: x + width, Bottom: y + height}
	hr, _, _ := e.controller.vtbl.PutBounds.Call(uintptr(unsafe.Pointer(e.controller)), uintptr(unsafe.Pointer(&bounds)))
	if err := browserHR(hr); err != nil {
		return err
	}
	if err := e.SetBrowserVisible(visible); err != nil {
		return err
	}
	hr, _, _ = e.controller.vtbl.NotifyParentWindowPositionChanged.Call(uintptr(unsafe.Pointer(e.controller)))
	return browserHR(hr)
}
func (e *Chromium) SetBrowserVisible(visible bool) error {
	if e.controller == nil {
		return nil
	}
	var value uintptr
	if visible {
		value = 1
	}
	hr, _, _ := e.controller.vtbl.PutIsVisible.Call(uintptr(unsafe.Pointer(e.controller)), value)
	return browserHR(hr)
}
func (e *Chromium) NavigateBrowser(uri string) error {
	if e.webview == nil || e.externalEvents == nil || !e.externalEvents.allow(uri) {
		return fmt.Errorf("Dieser Link kann hier nicht geöffnet werden.")
	}
	e.externalEvents.loading = true
	e.externalEvents.loaded = false
	e.externalEvents.failure = ""
	e.externalEvents.navigationID = 0
	e.externalEvents.waitingStart = true
	e.publishBrowserState()
	address, err := windows.UTF16PtrFromString(uri)
	if err != nil {
		return err
	}
	hr, _, _ := e.webview.vtbl.Navigate.Call(uintptr(unsafe.Pointer(e.webview)), uintptr(unsafe.Pointer(address)))
	if err := browserHR(hr); err != nil {
		e.externalEvents.loading = false
		e.externalEvents.failure = err.Error()
		e.publishBrowserState()
		return err
	}
	return nil
}
func (e *Chromium) BrowserCommand(command string) error {
	if e.webview == nil {
		return fmt.Errorf("Webseitenansicht ist nicht bereit")
	}
	var proc ComProc
	switch command {
	case "back":
		proc = e.webview.vtbl.GoBack
	case "forward":
		proc = e.webview.vtbl.GoForward
	case "reload":
		proc = e.webview.vtbl.Reload
	case "stop":
		proc = e.webview.vtbl.Stop
	default:
		return fmt.Errorf("Unbekannte Browserfunktion")
	}
	if e.externalEvents != nil && command != "stop" {
		e.externalEvents.loading = true
		e.externalEvents.loaded = false
		e.externalEvents.failure = ""
		e.externalEvents.waitingStart = true
		e.publishBrowserState()
	}
	hr, _, _ := proc.Call(uintptr(unsafe.Pointer(e.webview)))
	if err := browserHR(hr); err != nil {
		if e.externalEvents != nil {
			e.externalEvents.loading = false
			e.externalEvents.failure = err.Error()
			e.publishBrowserState()
		}
		return err
	}
	return nil
}
func (e *Chromium) CloseBrowser() {
	if e.browserClosed {
		return
	}
	e.browserClosed = true
	if e.externalEvents != nil {
		e.externalEvents.closed = true
		for i, remove := range e.externalEvents.remove {
			remove.Call(uintptr(unsafe.Pointer(e.webview)), uintptr(e.externalEvents.tokens[i].Value))
		}
	}
	if e.controller != nil {
		log.Printf("Analysis lifecycle: closing controller")
		hr, _, _ := e.controller.vtbl.Close.Call(uintptr(unsafe.Pointer(e.controller)))
		if err := browserHR(hr); err != nil {
			log.Printf("Analysis controller close: %v", err)
		}
	}
	// Balance one owned reference per getter/completion. Keep the Go callback
	// storage reachable through the complete native Close/Release sequence.
	if e.webview != nil {
		e.webview.vtbl.Release.Call(uintptr(unsafe.Pointer(e.webview)))
		e.webview = nil
	}
	if e.controller != nil {
		e.controller.vtbl.Release.Call(uintptr(unsafe.Pointer(e.controller)))
		e.controller = nil
	}
	if e.environment != nil {
		e.environment.vtbl.Release.Call(uintptr(unsafe.Pointer(e.environment)))
		e.environment = nil
	}
	runtime.KeepAlive(e)
	log.Printf("Analysis lifecycle: controller references released")
}
