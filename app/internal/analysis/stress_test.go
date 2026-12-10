package analysis

import "testing"

type countedPage struct {
	*testPage
	closes int
}

func (p *countedPage) Close() { p.closes++; p.testPage.Close() }

// Reproduce repeated user lifecycles against the real tab host. The platform
// controller is a fake; this is intentionally not a native Windows COM test.
func TestRepeatedTabLifecycles(t *testing.T) {
	for round := 0; round < 200; round++ {
		pages := []*countedPage{}
		height := int32(0)
		pool := NewTabs(func(Site) (Page, error) {
			p := &countedPage{testPage: &testPage{}}
			pages = append(pages, p)
			return p, nil
		}, func(h int32) error { height = h; return nil })
		r := Rect{Y: 210, Width: 1024, Height: 580}
		for _, id := range []string{"flashscore", "oddsfilter", "rotowire", "statiq", "backedbystats"} {
			if _, err := pool.Open(id, r, false); err != nil {
				t.Fatal(err)
			}
			p := pool.Page(id).(*countedPage)
			p.loaded()
			if _, err := pool.Refresh(id); err != nil {
				t.Fatal(err)
			}
			if !p.visible || height != r.Y {
				t.Fatal("Active controller not visible")
			}
		}
		for step := 0; step < 20; step++ {
			id := []string{"oddsfilter", "statiq", "flashscore"}[step%3]
			if _, err := pool.Open(id, r, false); err != nil {
				t.Fatal(err)
			}
			visible := 0
			for _, p := range pages {
				if p.visible {
					visible++
				}
			}
			if visible != 1 {
				t.Fatalf("Visible controllers: %d", visible)
			}
			if err := pool.Hide(); err != nil {
				t.Fatal(err)
			}
			if height != 0 {
				t.Fatal("Hidden web page still clips journal")
			}
			if _, err := pool.Resume(r); err != nil {
				t.Fatal(err)
			}
		}
		// Close a loaded background tab, an active tab, and an in-flight tab.
		for _, id := range []string{"oddsfilter", pool.Active(), "rotowire"} {
			if id == "rotowire" {
				if _, err := pool.Open(id, r, true); err != nil {
					t.Fatal(err)
				}
			}
			queue := []func(){}
			if err := ScheduleClose(id, func(f func()) { queue = append(queue, f) }, pool.CloseTab, func(err error) {
				if err != nil {
					t.Fatal(err)
				}
			}); err != nil {
				t.Fatal(err)
			}
			if pool.Page(id) == nil {
				t.Fatal("Controller destroyed inside event callback")
			}
			queue[0]()
			if pool.Page(id) != nil {
				t.Fatal("Closed controller retained")
			}
			if _, err := pool.Refresh(id); err != nil {
				t.Fatal(err)
			} // Late completion.
		}
		pool.Close()
		pool.Close()
		if height != 0 || len(pool.pages) != 0 {
			t.Fatal("Shutdown retained a surface")
		}
		for _, p := range pages {
			if p.closes != 1 {
				t.Fatalf("Controller closed %d times", p.closes)
			}
		}
	}
}
