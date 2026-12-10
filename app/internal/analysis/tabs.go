package analysis

import "errors"

// PageState is independent of the platform adapter so tab lifetimes, navigation
// reuse and visibility can be exercised with real host logic on every platform.
type PageState struct {
	URL          string `json:"url"`
	CanGoBack    bool   `json:"canGoBack"`
	CanGoForward bool   `json:"canGoForward"`
	Loading      bool   `json:"loading"`
	Loaded       bool   `json:"loaded"`
	Broken       bool   `json:"broken"`
	Error        string `json:"error"`
}

type Page interface {
	State() PageState
	Navigate(string) error
	SetSurface(Rect, bool) error
	SetVisible(bool) error
	Command(string) error
	Focus()
	Close()
}

type TabState struct {
	PageState
	Site  string `json:"site"`
	Ready bool   `json:"ready"`
}

// Tabs owns at most one page per catalog provider. Only the active page can be
// visible; inactive callbacks never resize the trusted journal or expose a page.
type Tabs struct {
	pages                       map[string]Page
	active                      string
	bounds                      Rect
	wanted, shown, focusPending bool
	closed, initializing        bool
	hostError                   string
	create                      func(Site) (Page, error)
	setJournalHeight            func(int32) error
	find                        func(string) (Site, error)
}

func NewTabs(create func(Site) (Page, error), setJournalHeight func(int32) error) *Tabs {
	return NewTabsWithCatalog(Find, create, setJournalHeight)
}
func NewTabsWithCatalog(find func(string) (Site, error), create func(Site) (Page, error), setJournalHeight func(int32) error) *Tabs {
	return &Tabs{pages: make(map[string]Page), create: create, setJournalHeight: setJournalHeight, find: find}
}
func (t *Tabs) Active() string      { return t.active }
func (t *Tabs) Page(id string) Page { return t.pages[id] }
func (t *Tabs) State() TabState     { return t.StateFor(t.active) }
func (t *Tabs) StateFor(id string) TabState {
	s := TabState{Site: id}
	if p := t.pages[id]; p != nil {
		s.PageState = p.State()
	}
	if id == t.active && t.hostError != "" {
		s.Error = t.hostError
	}
	s.Ready = id == t.active && t.shown && contentReady(s.PageState)
	if s.URL == "" || s.URL == "about:blank" {
		if site, err := t.find(id); err == nil {
			s.URL = site.URL
		}
	}
	return s
}
func contentReady(s PageState) bool { return s.Loaded && !s.Loading && s.Error == "" && SafeURL(s.URL) }

func (t *Tabs) Open(id string, bounds Rect, fresh bool) (TabState, error) {
	site, err := t.find(id)
	if err != nil {
		return t.State(), err
	}
	if t.closed {
		return t.State(), errors.New("Die Webseitenansicht ist geschlossen")
	}
	if t.initializing {
		return t.State(), errors.New("Die Webseitenansicht wird bereits vorbereitet")
	}
	if err = t.Hide(); err != nil {
		return t.State(), err
	}
	t.active, t.bounds, t.wanted, t.focusPending, t.hostError = id, bounds, true, true, ""
	p := t.pages[id]
	if p != nil && p.State().Broken {
		p.Close()
		delete(t.pages, id)
		p = nil
	}
	created := p == nil
	if created {
		t.initializing = true
		p, err = t.create(site)
		t.initializing = false
		if err != nil {
			return t.fail(err)
		}
		if t.closed {
			p.Close()
			return t.State(), errors.New("Die Webseitenansicht ist geschlossen")
		}
		t.pages[id] = p
	}
	s := p.State()
	if created || fresh || s.Error != "" || (!s.Loaded && !s.Loading) {
		if err = p.Navigate(site.URL); err != nil {
			return t.fail(err)
		}
	}
	return t.Layout(bounds)
}
func (t *Tabs) fail(err error) (TabState, error) {
	t.hostError = err.Error()
	_ = t.Hide()
	return t.State(), err
}
func (t *Tabs) Layout(bounds Rect) (TabState, error) {
	p := t.pages[t.active]
	if p == nil || t.closed {
		return t.State(), nil
	}
	t.bounds, t.hostError = bounds, ""
	visible := t.wanted && contentReady(p.State())
	if !visible {
		if err := p.SetVisible(false); err != nil {
			return t.fail(err)
		}
	}
	var height int32
	if visible {
		height = bounds.Y
	}
	if err := t.setJournalHeight(height); err != nil {
		return t.fail(err)
	}
	if err := p.SetSurface(bounds, visible); err != nil {
		return t.fail(err)
	}
	t.shown = visible
	if visible && t.focusPending {
		t.focusPending = false
		p.Focus()
	}
	return t.State(), nil
}
func (t *Tabs) Resume(bounds Rect) (TabState, error) { t.wanted = true; return t.Layout(bounds) }

func (t *Tabs) Refresh(id string) (TabState, error) {
	if id == t.active {
		return t.Layout(t.bounds)
	}
	if p := t.pages[id]; p != nil {
		if err := p.SetVisible(false); err != nil {
			return t.StateFor(id), err
		}
	}
	return t.StateFor(id), nil
}
func (t *Tabs) Hide() error {
	t.wanted, t.shown = false, false
	var first error
	for id, p := range t.pages {
		// A dead shared browser process can make visibility calls fail. Dispose
		// those controllers before hiding healthy pages, so retry can recreate
		// them rather than getting stuck on an unavailable COM server.
		if p.State().Broken {
			delete(t.pages, id)
			p.Close()
			continue
		}
		if err := p.SetVisible(false); err != nil && first == nil {
			first = err
		}
	}
	if err := t.setJournalHeight(0); err != nil && first == nil {
		first = err
	}
	return first
}
func (t *Tabs) Command(command string) (TabState, error) {
	p := t.pages[t.active]
	if p == nil {
		return t.State(), errors.New("Noch keine Analyseseite geöffnet")
	}
	if command != "stop" {
		if err := p.SetVisible(false); err != nil {
			return t.fail(err)
		}
		t.shown = false
		if err := t.setJournalHeight(0); err != nil {
			return t.fail(err)
		}
	}
	if err := p.Command(command); err != nil {
		return t.fail(err)
	}
	return t.Layout(t.bounds)
}
func (t *Tabs) CloseTab(id string) error {
	if _, err := t.find(id); err != nil {
		return err
	}
	var err error
	if id == t.active {
		err = t.Hide()
		t.active, t.hostError = "", ""
	}
	if p := t.pages[id]; p != nil {
		delete(t.pages, id)
		p.Close()
	}
	return err
}

// Invalidate closes only removed bookmarks or changed destination URLs. Names
// and ordering do not disturb open pages or their history.
func (t *Tabs) Invalidate(before, after []Site) []string {
	next := map[string]string{}
	for _, s := range after {
		next[s.ID] = s.URL
	}
	invalid := []string{}
	for _, s := range before {
		if url, ok := next[s.ID]; !ok || url != s.URL {
			invalid = append(invalid, s.ID)
			if s.ID == t.active {
				_ = t.Hide()
				t.active = ""
				t.hostError = ""
			}
			if p := t.pages[s.ID]; p != nil {
				delete(t.pages, s.ID)
				p.Close()
			}
		}
	}
	return invalid
}
func (t *Tabs) Close() {
	t.closed = true
	_ = t.Hide()
	for id, p := range t.pages {
		delete(t.pages, id)
		p.Close()
	}
	t.active = ""
}
