package analysis

import (
	"errors"
	"testing"
)

type testPage struct {
	state                         PageState
	visible, closed               bool
	navigations, reloads, focused int
	rect                          Rect
	failSurface, failHide         bool
}

func (p *testPage) State() PageState { return p.state }
func (p *testPage) Navigate(url string) error {
	p.navigations++
	p.state = PageState{URL: url, Loading: true}
	return nil
}
func (p *testPage) SetSurface(r Rect, v bool) error {
	if p.failSurface {
		return errors.New("surface failed")
	}
	p.rect = r
	p.visible = v
	return nil
}
func (p *testPage) SetVisible(v bool) error {
	if !v && p.failHide {
		return errors.New("hide failed")
	}
	p.visible = v
	return nil
}
func (p *testPage) Command(cmd string) error {
	if cmd == "reload" {
		p.reloads++
		p.state.Loading = true
		p.state.Loaded = false
	}
	return nil
}
func (p *testPage) Focus()  { p.focused++ }
func (p *testPage) Close()  { p.visible = false; p.closed = true }
func (p *testPage) loaded() { p.state.Loading = false; p.state.Loaded = true }

func TestIndependentTabsAndBackgroundEvents(t *testing.T) {
	pages := map[string]*testPage{}
	height := int32(0)
	pool := NewTabs(func(s Site) (Page, error) { p := &testPage{}; pages[s.ID] = p; return p, nil }, func(h int32) error { height = h; return nil })
	r := Rect{Y: 220, Width: 1380, Height: 700}
	if s, err := pool.Open("oddsfilter", r, false); err != nil || s.Ready {
		t.Fatalf("Open: %+v %v", s, err)
	}
	a := pages["oddsfilter"]
	a.loaded()
	a.state.URL = "https://app.outlier.bet/NBA/players/tatum"
	a.state.CanGoBack = true
	if s, err := pool.Refresh("oddsfilter"); err != nil || !s.Ready || !a.visible || height != r.Y {
		t.Fatalf("Ready: %+v %v", s, err)
	}
	if _, err := pool.Open("rotowire", r, false); err != nil {
		t.Fatal(err)
	}
	b := pages["rotowire"]
	if a.visible || height != 0 {
		t.Fatal("Old page obscures the new loading page")
	}
	b.loaded()
	_, _ = pool.Refresh("rotowire")
	// An inactive completion/crash may update its badge, never the active
	// controller or the trusted journal's clip. This caused previous black views.
	a.state.Loading = true
	a.state.Loaded = false
	if s, err := pool.Refresh("oddsfilter"); err != nil || s.Ready || a.visible || !b.visible || height != r.Y {
		t.Fatalf("Background affected foreground: %+v %v", s, err)
	}
	a.loaded()
	if s, err := pool.Open("oddsfilter", r, false); err != nil || !s.Ready || !s.CanGoBack || s.URL != "https://app.outlier.bet/NBA/players/tatum" {
		t.Fatalf("Lost tab state: %+v %v", s, err)
	}
	if a.navigations != 1 || b.navigations != 1 || !a.visible || b.visible {
		t.Fatal("Switching tabs reloaded or exposed two pages")
	}
	if err := pool.Hide(); err != nil || a.visible || b.visible || height != 0 {
		t.Fatal("Dialogs must have the complete journal")
	}
	if s, err := pool.Resume(r); err != nil || !s.Ready || !a.visible || height != r.Y {
		t.Fatalf("Resume: %+v %v", s, err)
	}
	if err := pool.CloseTab("rotowire"); err != nil || !b.closed || !a.visible || height != r.Y {
		t.Fatal("Closing background tab affected active page")
	}
	if err := pool.CloseTab("oddsfilter"); err != nil || !a.closed || height != 0 || pool.Active() != "" {
		t.Fatal("Last close did not restore journal")
	}
	if len(pool.pages) != 0 {
		t.Fatal("Closed controllers retained")
	}
}

func TestTabRetryReloadAndBrokenRecreation(t *testing.T) {
	created := 0
	var page *testPage
	pool := NewTabs(func(s Site) (Page, error) { created++; page = &testPage{}; return page, nil }, func(int32) error { return nil })
	r := Rect{Y: 180, Width: 900, Height: 600}
	_, _ = pool.Open("statiq", r, false)
	// Switching back while it is still loading must not restart that load.
	_, _ = pool.Open("statiq", r, false)
	if created != 1 || page.navigations != 1 {
		t.Fatal("In-flight load restarted")
	}
	page.loaded()
	_, _ = pool.Refresh("statiq")
	_, _ = pool.Command("reload")
	if page.reloads != 1 || page.visible {
		t.Fatal("Explicit reload should reload, with loader visible")
	}
	page.loaded()
	_, _ = pool.Refresh("statiq")
	_, _ = pool.Open("statiq", r, true)
	if page.navigations != 2 {
		t.Fatal("Retry did not navigate freshly")
	}
	page.state = PageState{URL: "https://www.statiqsports.com", Error: "network failed"}
	_, _ = pool.Open("statiq", r, false)
	if page.navigations != 3 {
		t.Fatal("Failed page not retried")
	}
	page.state.Broken = true
	page.failHide = true // The dead browser's visibility API is unavailable too.
	old := page
	_, _ = pool.Open("statiq", r, false)
	if !old.closed || created != 2 || page == old || page.navigations != 1 {
		t.Fatal("Dead controller not recreated")
	}
	pool.Close()
	if !page.closed || len(pool.pages) != 0 {
		t.Fatal("Shutdown leaked a controller")
	}
	if _, err := pool.Open("statiq", r, false); err == nil {
		t.Fatal("Closed pool reopened")
	}
}

func TestTabFailuresAndCatalogBoundary(t *testing.T) {
	height := int32(0)
	page := &testPage{}
	pool := NewTabs(func(Site) (Page, error) { return page, nil }, func(h int32) error { height = h; return nil })
	r := Rect{Y: 180, Width: 900, Height: 600}
	if _, err := pool.Open("https://example.com", r, false); err == nil {
		t.Fatal("Arbitrary tab accepted")
	}
	_, _ = pool.Open("oddsfilter", r, false)
	page.loaded()
	page.failSurface = true
	if s, err := pool.Refresh("oddsfilter"); err == nil || s.Ready || s.Error == "" || height != 0 || page.visible {
		t.Fatalf("Surface failure not recovered: %+v %v", s, err)
	}
	page.failSurface = false
	_, _ = pool.Open("oddsfilter", r, false)
	page.failHide = true
	if _, err := pool.Open("rotowire", r, false); err == nil {
		t.Fatal("Opened another controller after failed hide")
	}
	if pool.Page("rotowire") != nil {
		t.Fatal("Created page after failed visibility isolation")
	}
	page.failHide = false
	pool.Close()
	failed := NewTabs(func(Site) (Page, error) { return nil, errors.New("runtime unavailable") }, func(int32) error { return nil })
	if s, err := failed.Open("oddsfilter", r, false); err == nil || s.Ready || s.Error == "" {
		t.Fatalf("Initialization failure: %+v %v", s, err)
	}
}

func TestAllProvidersAndCloseDuringCreation(t *testing.T) {
	created := map[string]*testPage{}
	pool := NewTabs(func(s Site) (Page, error) {
		p := &testPage{}
		created[s.ID] = p
		return p, nil
	}, func(int32) error { return nil })
	r := Rect{Y: 220, Width: 1380, Height: 700}
	for _, site := range Sites() {
		if _, err := pool.Open(site.ID, r, false); err != nil {
			t.Fatal(err)
		}
		created[site.ID].loaded()
		_, _ = pool.Refresh(site.ID)
	}
	for _, site := range Sites() {
		if s, err := pool.Open(site.ID, r, false); err != nil || !s.Ready {
			t.Fatalf("Switch: %+v %v", s, err)
		}
		visible := 0
		for id, p := range created {
			if p.visible {
				visible++
				if id != site.ID {
					t.Fatal("Wrong provider visible")
				}
			}
			if p.navigations != 1 {
				t.Fatal("Switch navigated again")
			}
		}
		if visible != 1 || len(pool.pages) != len(Sites()) {
			t.Fatal("Wrong number of live/visible pages")
		}
	}
	pool.Close()
	for _, p := range created {
		if !p.closed {
			t.Fatal("Shutdown retained a page")
		}
	}

	var closing *Tabs
	page := &testPage{}
	closing = NewTabs(func(Site) (Page, error) {
		if _, err := closing.Open("rotowire", r, false); err == nil {
			t.Fatal("Reentrant initialization allowed")
		}
		closing.Close()
		return page, nil
	}, func(int32) error { return nil })
	if _, err := closing.Open("oddsfilter", r, false); err == nil || !page.closed || page.navigations != 0 || len(closing.pages) != 0 {
		t.Fatal("Shutdown during creation leaked a page")
	}
}
