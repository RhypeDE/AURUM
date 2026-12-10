//go:build windows

package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"path/filepath"
	"unsafe"

	"aurum.local/desktop/internal/analysis"
	"github.com/jchv/go-webview2/pkg/edge"
	"golang.org/x/sys/windows"
)

var analysisUser32 = windows.NewLazySystemDLL("user32.dll")

type analysisClientRect struct{ Left, Top, Right, Bottom int32 }
type analysisState struct {
	analysis.TabState
	HostHeight int32 `json:"hostHeight"`
}
type analysisHost struct {
	parent     uintptr
	profile    string
	tabs       *analysis.Tabs
	bounds     analysis.Rect
	hostHeight int32
	closed     bool
	dispatch   func(func())
	notify     func(analysisState)
	catalog    *analysis.CatalogStore
}

// All external controllers use the existing analysis profile. They never receive
// the journal RPC/host objects; the trusted controller remains a separate profile.
type nativeAnalysisPage struct{ browser *edge.Chromium }

func (p *nativeAnalysisPage) State() analysis.PageState {
	s := p.browser.BrowserState()
	return analysis.PageState{URL: s.URL, CanGoBack: s.CanGoBack, CanGoForward: s.CanGoForward, Loading: s.Loading, Loaded: s.Loaded, Broken: s.Broken, Error: s.Error}
}
func (p *nativeAnalysisPage) Navigate(url string) error { return p.browser.NavigateBrowser(url) }
func (p *nativeAnalysisPage) SetSurface(r analysis.Rect, visible bool) error {
	return p.browser.SetBrowserSurface(r.X, r.Y, r.Width, r.Height, visible)
}
func (p *nativeAnalysisPage) SetVisible(visible bool) error {
	return p.browser.SetBrowserVisible(visible)
}
func (p *nativeAnalysisPage) Command(command string) error { return p.browser.BrowserCommand(command) }
func (p *nativeAnalysisPage) Focus()                       { p.browser.Focus() }
func (p *nativeAnalysisPage) Close()                       { p.browser.CloseBrowser() }

func newAnalysisHost(parent uintptr, root string, catalog *analysis.CatalogStore, dispatch func(func()), setJournalHeight func(int32) error, notify func(analysisState)) *analysisHost {
	h := &analysisHost{parent: parent, profile: filepath.Join(root, "Analyseprofil"), catalog: catalog, dispatch: dispatch, notify: notify}
	h.tabs = analysis.NewTabsWithCatalog(catalog.Find, h.create, setJournalHeight)
	return h
}
func (h *analysisHost) state() analysisState {
	return analysisState{TabState: h.tabs.State(), HostHeight: h.hostHeight}
}
func (h *analysisHost) stateFor(id string) analysisState {
	return analysisState{TabState: h.tabs.StateFor(id), HostHeight: h.hostHeight}
}
func (h *analysisHost) bounded(rect analysis.Rect) (analysis.Rect, error) {
	var client analysisClientRect
	ok, _, err := analysisUser32.NewProc("GetClientRect").Call(h.parent, uintptr(unsafe.Pointer(&client)))
	if ok == 0 {
		return analysis.Rect{}, err
	}
	h.hostHeight = client.Bottom
	dpi := uintptr(96)
	proc := analysisUser32.NewProc("GetDpiForWindow")
	if proc.Find() == nil {
		if value, _, _ := proc.Call(h.parent); value > 0 {
			dpi = value
		}
	}
	return analysis.FillViewport(rect, client.Right, client.Bottom, int32(80*dpi/96))
}
func (h *analysisHost) Resize() {
	if h.closed || h.tabs.Active() == "" || h.bounds.Height <= 0 {
		return
	}
	if _, err := h.Layout(h.bounds); err != nil {
		log.Printf("Analysis resize: %v", err)
	}
	if h.notify != nil {
		h.notify(h.state())
	}
}
func (h *analysisHost) create(site analysis.Site) (analysis.Page, error) {
	browser := edge.NewChromium()
	browser.DataPath = h.profile
	browser.SetGlobalPermission(edge.CoreWebView2PermissionStateDeny)
	if !browser.Embed(h.parent) {
		browser.CloseBrowser()
		if browser.InitError != nil {
			return nil, fmt.Errorf("Webseitenansicht konnte nicht initialisiert werden: %w", browser.InitError)
		}
		return nil, errors.New("Webseitenansicht konnte nicht initialisiert werden. Bitte im Browser öffnen.")
	}
	page := &nativeAnalysisPage{browser: browser}
	if err := browser.SetBrowserVisible(false); err != nil {
		page.Close()
		return nil, err
	}
	if err := browser.ConfigureExternalBrowser(analysis.SafeURL, func(_ edge.BrowserState) {
		h.dispatch(func() {
			if h.closed || h.tabs.Page(site.ID) != page {
				return
			}
			if h.tabs.Active() == site.ID && h.bounds.Height > 0 {
				if _, err := h.Layout(h.bounds); err != nil {
					log.Printf("Analysis surface: %v", err)
				}
			} else if _, err := h.tabs.Refresh(site.ID); err != nil {
				log.Printf("Analysis background surface: %v", err)
			}
			if h.notify != nil {
				h.notify(h.stateFor(site.ID))
			}
		})
	}); err != nil {
		page.Close()
		return nil, err
	}
	return page, nil
}
func (h *analysisHost) Open(id string, rect analysis.Rect, fresh bool) (analysisState, error) {
	if _, err := h.catalog.Find(id); err != nil {
		return h.state(), err
	}
	rect, err := h.bounded(rect)
	if err != nil {
		return h.state(), err
	}
	h.bounds = rect
	_, err = h.tabs.Open(id, rect, fresh)
	log.Printf("Analysis tab: site=%s ready=%t bounds=%+v hostHeight=%d", id, h.state().Ready, rect, h.hostHeight)
	return h.state(), err
}
func (h *analysisHost) CatalogChanged(before, after []analysis.Site) []string {
	return h.tabs.Invalidate(before, after)
}
func (h *analysisHost) Layout(rect analysis.Rect) (analysisState, error) {
	if h.closed || h.tabs.Active() == "" {
		return h.state(), nil
	}
	rect, err := h.bounded(rect)
	if err != nil {
		h.Hide()
		return h.state(), err
	}
	h.bounds = rect
	wasReady := h.tabs.State().Ready
	_, err = h.tabs.Layout(rect)
	if wasReady != h.tabs.State().Ready {
		log.Printf("Analysis surface: site=%s ready=%t bounds=%+v hostHeight=%d", h.tabs.Active(), h.state().Ready, rect, h.hostHeight)
	}
	return h.state(), err
}
func (h *analysisHost) Resume(rect analysis.Rect) (analysisState, error) {
	if h.closed || h.tabs.Active() == "" {
		return h.state(), nil
	}
	rect, err := h.bounded(rect)
	if err != nil {
		h.Hide()
		return h.state(), err
	}
	h.bounds = rect
	_, err = h.tabs.Resume(rect)
	return h.state(), err
}
func (h *analysisHost) Hide() {
	if err := h.tabs.Hide(); err != nil {
		log.Printf("Analysis hide: %v", err)
	}
}
func (h *analysisHost) Command(command string) (analysisState, error) {
	if command == "external" {
		state := h.state()
		if state.Site == "" {
			return state, errors.New("Noch keine Analyseseite geöffnet")
		}
		return state, openAnalysisURL(h.parent, state.URL)
	}
	_, err := h.tabs.Command(command)
	return h.state(), err
}
func (h *analysisHost) CloseTab(id string) error {
	log.Printf("Analysis tab close begin: %s", id)
	err := h.tabs.CloseTab(id)
	log.Printf("Analysis tab close end: %s error=%v", id, err)
	return err
}
func (h *analysisHost) Close() { h.closed = true; h.tabs.Close() }

func openAnalysisURL(owner uintptr, raw string) error {
	if !analysis.SafeURL(raw) {
		return errors.New("Dieser Link kann nicht geöffnet werden")
	}
	verb, _ := windows.UTF16PtrFromString("open")
	target, _ := windows.UTF16PtrFromString(raw)
	result, _, _ := windows.NewLazySystemDLL("shell32.dll").NewProc("ShellExecuteW").Call(owner, uintptr(unsafe.Pointer(verb)), uintptr(unsafe.Pointer(target)), 0, 0, 1)
	if result <= 32 {
		return errors.New("Der Standardbrowser konnte nicht geöffnet werden")
	}
	return nil
}
func analysisPayload(payload string, destination any) error {
	if len(payload) > 32768 {
		return errors.New("Ungültiger Webseitenauftrag")
	}
	return json.Unmarshal([]byte(payload), destination)
}
