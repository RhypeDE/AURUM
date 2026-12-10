package analysis

import "testing"

func TestExactUserSites(t *testing.T) {
	expected := []struct{ id, url string }{
		{"flashscore", "https://www.flashscore.de"},
		{"oddsfilter", "https://oddsfilter.com"},
		{"rotowire", "https://www.rotowire.com/basketball/projected-minutes.php"},
		{"statiq", "https://www.statiqsports.com"},
		{"backedbystats", "https://backedbystats.com/nba/"},
	}
	sites := Sites()
	if len(sites) != len(expected) {
		t.Fatal("Wrong number of shortcuts")
	}
	for index, want := range expected {
		site, err := Find(want.id)
		if err != nil || site.URL != want.url || !SafeURL(site.URL) || sites[index].ID != want.id {
			t.Fatalf("Wrong shortcut or position %s: %+v %v", want.id, site, err)
		}
	}
	if _, err := Find("https://evil.example"); err == nil {
		t.Fatal("Arbitrary site accepted as a shortcut ID")
	}
	if _, err := Find("outlier"); err == nil {
		t.Fatal("Outlier must not be a new-install default")
	}
}
func TestBrowserURLPolicy(t *testing.T) {
	for _, url := range []string{"https://app.outlier.bet/NBA/trending/picks", "https://accounts.example.com/login?redirect=https%3A%2F%2Fwww.example.com", "http://example.com", "https://example.com/path#part"} {
		if !SafeURL(url) {
			t.Errorf("Web URL rejected: %s", url)
		}
	}
	for _, url := range []string{"", "file:///C:/Users/Test/journal.json", "javascript:alert(1)", "data:text/html,test", "mailto:user@example.com", "ms-settings:privacy", "cmd.exe /c start", "https://user:pass@example.com/", "https://example.com\x00bad", "https://example.com\nbad", "https://example.com\\evil", "http://localhost/", "http://foo.localhost/", "http://127.0.0.1/", "http://127.1/", "http://2130706433/", "http://0x7f.0.0.1/", "http://[::1]/", "http://192.168.1.1/", "http://10.0.0.1/", "http://169.254.169.254/", "http://server.local/", "//example.com"} {
		if SafeURL(url) {
			t.Errorf("Unsafe URL accepted: %q", url)
		}
	}
}
func TestViewportNeverCoversOutsideClient(t *testing.T) {
	got, err := Clamp(Rect{X: 20, Y: 150, Width: 1500, Height: 900}, 1000, 700, 80)
	if err != nil || got.Width != 980 || got.Height != 550 {
		t.Fatalf("Wrong clipping: %+v %v", got, err)
	}
	for _, r := range []Rect{{X: -1, Y: 150, Width: 500, Height: 400}, {Y: 20, Width: 500, Height: 400}, {Y: 150, Width: 0, Height: 400}, {Y: 701, Width: 500, Height: 400}, {X: 1001, Y: 150, Width: 500, Height: 400}} {
		if _, err := Clamp(r, 1000, 700, 80); err == nil {
			t.Fatalf("Invalid surface accepted: %+v", r)
		}
	}
}

func TestSplitUsesNativeHeightAndDoesNotOverlapJournal(t *testing.T) {
	for _, scale := range []int32{1, 2, 3} {
		for _, height := range []int32{640, 930, 1200, 700} {
			// Simulate the old renderer's feedback: its available height is now
			// just the header. The external viewport must still fill the host.
			request := Rect{X: 20 * scale, Y: 170 * scale, Width: 900 * scale, Height: 160 * scale}
			got, err := FillViewport(request, 1000*scale, height*scale, 80*scale)
			if err != nil {
				t.Fatal(err)
			}
			journal := Rect{Width: 1000 * scale, Height: got.Y}
			if got.Y < journal.Height || got.Y+got.Height != height*scale || got.Height <= request.Height {
				t.Fatalf("Overlap or height feedback: journal=%+v remote=%+v", journal, got)
			}
			if got.X != 0 || got.Width != journal.Width || got.Y < 80*scale {
				t.Fatalf("Remote covers navigation or exceeds the client: %+v", got)
			}
		}
	}
	// Prior inset/rounded rectangles must never expose the native background,
	// including fractional-DPI and odd physical window sizes.
	for _, width := range []int32{951, 1191, 1429, 1914, 1921} {
		for _, height := range []int32{701, 1005, 1081} {
			got, err := FillViewport(Rect{X: 17, Y: 171, Width: width - 49, Height: 160}, width, height, 80)
			if err != nil || got != (Rect{X: 0, Y: 171, Width: width, Height: height - 171}) {
				t.Fatalf("Exposed gutter: %+v %v", got, err)
			}
		}
	}
	if _, err := FillViewport(Rect{Y: 700, Width: 900, Height: 100}, 1000, 700, 80); err == nil {
		t.Fatal("Viewport below the usable client accepted")
	}
}
