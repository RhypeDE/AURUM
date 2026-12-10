package analysis

import (
	"errors"
	"testing"
)

func TestCloseLeavesBrowserCallbackAndCompletesAfterDisposal(t *testing.T) {
	pages := map[string]*testPage{}
	pool := NewTabs(func(s Site) (Page, error) {
		p := &testPage{}
		pages[s.ID] = p
		return p, nil
	}, func(int32) error { return nil })
	r := Rect{Y: 220, Width: 1380, Height: 700}
	for _, id := range []string{"oddsfilter", "rotowire"} {
		_, _ = pool.Open(id, r, false)
		pages[id].loaded()
		_, _ = pool.Refresh(id)
	}
	insideCallback, completed := true, false
	var queued []func()
	dispatch := func(f func()) { queued = append(queued, f) }
	closePage := func(id string) error {
		if insideCallback {
			t.Fatal("Controller disposed within browser callback")
		}
		return pool.CloseTab(id)
	}
	if err := ScheduleClose("oddsfilter", dispatch, closePage, func(err error) {
		if err != nil || !pages["oddsfilter"].closed {
			t.Fatal("Acknowledged before close completed")
		}
		completed = true
	}); err != nil {
		t.Fatal(err)
	}
	if completed || pages["oddsfilter"].closed || len(queued) != 1 {
		t.Fatal("Dispatch acceptance treated as completion")
	}
	insideCallback = false
	queued[0]()
	if !completed || pages["rotowire"].closed || !pages["rotowire"].visible || pool.Active() != "rotowire" {
		t.Fatal("Closing one tab affected the other")
	}
	queued = nil
	completed = false
	if err := ScheduleClose("rotowire", dispatch, closePage, func(err error) { completed = err == nil }); err != nil {
		t.Fatal(err)
	}
	queued[0]()
	if !completed || !pages["rotowire"].closed || pool.Active() != "" {
		t.Fatal("Last close did not finish normally")
	}
	// The application and lifecycle manager remain usable after the last close.
	if _, err := pool.Open("statiq", r, false); err != nil {
		t.Fatal(err)
	}
}

func TestCloseValidationAndCompletionError(t *testing.T) {
	var queue []func()
	dispatch := func(f func()) { queue = append(queue, f) }
	want := errors.New("native close unavailable")
	var got error
	if err := ScheduleClose("unknown", dispatch, func(string) error { t.Fatal("Invalid ID reached native close"); return nil }, func(error) { t.Fatal("Invalid request scheduled") }); err == nil || len(queue) != 0 {
		t.Fatal("Invalid close accepted")
	}
	if err := ScheduleClose("oddsfilter", dispatch, func(string) error { return want }, func(err error) { got = err }); err != nil {
		t.Fatal(err)
	}
	queue[0]()
	if got != want {
		t.Fatal("Native close error lost")
	}
}
