package analysis

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestCatalogPersistenceOrderAndRevision(t *testing.T) {
	path := filepath.Join(t.TempDir(), "Analysen", "seiten.json")
	store := NewCatalogStore(path)
	start, err := store.Load()
	if err != nil || len(start.Sites) != 5 || start.Revision != "" {
		t.Fatalf("Initial: %+v %v", start, err)
	}
	if _, err := os.Stat(path); !os.IsNotExist(err) {
		t.Fatal("Loading defaults writes preferences")
	}
	sites := append([]Site{}, start.Sites...)
	sites[0], sites[1] = sites[1], sites[0]
	sites = append(sites, Site{ID: "site_custom", Name: "Meine Analysen", URL: "example.com/research", Description: "  NBA · Trefferquoten & Trends\nMeine Auswahl  "})
	saved, err := store.Save(sites, start.Revision)
	if err != nil {
		t.Fatal(err)
	}
	if saved.Sites[0].ID != "oddsfilter" || saved.Sites[5].URL != "https://example.com/research" || saved.Sites[5].Mark != "MA" {
		t.Fatalf("Wrong normalized data: %+v", saved)
	}
	restarted := NewCatalogStore(path)
	loaded, err := restarted.Load()
	if err != nil || loaded.Revision != saved.Revision || len(loaded.Sites) != 6 || loaded.Sites[0].ID != "oddsfilter" {
		t.Fatalf("Restart: %+v %v", loaded, err)
	}
	if site, err := restarted.Find("site_custom"); err != nil || site.Name != "Meine Analysen" || site.Description != "NBA · Trefferquoten & Trends\nMeine Auswahl" {
		t.Fatalf("Custom lookup: %+v %v", site, err)
	}
	before, _ := os.ReadFile(path)
	saved.Sites[5].Name = "Geändert"
	if _, err := store.Save(saved.Sites, ""); err == nil {
		t.Fatal("Stale preferences overwrote file")
	}
	after, _ := os.ReadFile(path)
	if string(before) != string(after) {
		t.Fatal("Rejected save changed file")
	}
	if _, err := store.Save(saved.Sites, saved.Revision); err != nil {
		t.Fatal(err)
	}
	backup, err := os.ReadFile(path + ".vorher.json")
	if err != nil || string(backup) != string(before) {
		t.Fatal("Previous exact file was not preserved")
	}
	current, _ := store.Current()
	if _, err := store.Save([]Site{}, current.Revision); err != nil {
		t.Fatal(err)
	}
	empty, err := NewCatalogStore(path).Load()
	if err != nil || len(empty.Sites) != 0 {
		t.Fatal("Empty personal list silently restored defaults")
	}
}
func TestCatalogRejectsInvalidInputAndCorruptFiles(t *testing.T) {
	path := filepath.Join(t.TempDir(), "seiten.json")
	store := NewCatalogStore(path)
	_, _ = store.Load()
	for _, address := range []string{"http://example.com", "https://localhost/", "https://127.0.0.1/", "https://192.168.1.1/", "https://user:password@example.com/", "https://example.com:70000/", "javascript:alert(1)", "file:///C:/Users/Test/data.json"} {
		if _, err := store.Save([]Site{{ID: "site_x", Name: "X", URL: address}}, ""); err == nil {
			t.Fatalf("Unsafe bookmark accepted: %s", address)
		}
	}
	if _, err := store.Save([]Site{{ID: "x", Name: "", URL: "https://example.com"}}, ""); err == nil {
		t.Fatal("Empty name accepted")
	}
	if _, err := store.Save([]Site{{ID: "x", Name: "X", URL: "https://example.com"}, {ID: "x", Name: "Y", URL: "https://example.org"}}, ""); err == nil {
		t.Fatal("Duplicate ID accepted")
	}
	broken := []byte(`{"version":99,"sites":[]}`)
	if err := os.WriteFile(path, broken, 0600); err != nil {
		t.Fatal(err)
	}
	if _, err := NewCatalogStore(path).Load(); err == nil {
		t.Fatal("Unsupported config ignored")
	}
	got, _ := os.ReadFile(path)
	if string(got) != string(broken) {
		t.Fatal("Bad config overwritten")
	}
	if err := os.Remove(path); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path+".vorher.json", []byte(`{}`), 0600); err != nil {
		t.Fatal(err)
	}
	if _, err := NewCatalogStore(path).Load(); err == nil {
		t.Fatal("Missing config with backup silently reset")
	}
}

func TestCatalogSaveFailureKeepsDiskAndRuntimeSnapshot(t *testing.T) {
	path := filepath.Join(t.TempDir(), "seiten.json")
	store := NewCatalogStore(path)
	initial, _ := store.Load()
	saved, err := store.Save(initial.Sites, "")
	if err != nil {
		t.Fatal(err)
	}
	before, _ := os.ReadFile(path)
	if err := os.Mkdir(path+".vorher.json", 0700); err != nil {
		t.Fatal(err)
	}
	changed := append([]Site{}, saved.Sites...)
	changed[0].Name = "Must not persist"
	if _, err := store.Save(changed, saved.Revision); err == nil {
		t.Fatal("Backup failure accepted")
	}
	after, _ := os.ReadFile(path)
	runtime, _ := store.Current()
	if string(after) != string(before) || runtime.Revision != saved.Revision || runtime.Sites[0].Name != saved.Sites[0].Name {
		t.Fatal("Failed save modified disk/runtime")
	}
}

func TestCatalogCannotWriteAFileItWouldRejectOnReload(t *testing.T) {
	path := filepath.Join(t.TempDir(), "seiten.json")
	store := NewCatalogStore(path)
	sites := []Site{}
	for i := 0; i < 50; i++ {
		sites = append(sites, Site{ID: fmt.Sprintf("site_%d", i), Name: "Large query", URL: "https://example.com/?" + strings.Repeat("&", 1900)})
	}
	if _, err := store.Save(sites, ""); err == nil {
		t.Fatal("Oversized serialized file accepted")
	}
	if _, err := os.Stat(path); !os.IsNotExist(err) {
		t.Fatal("Invalid oversized config created")
	}
}
func TestCustomCatalogTabReconciliation(t *testing.T) {
	store := NewCatalogStore(filepath.Join(t.TempDir(), "seiten.json"))
	start, _ := store.Load()
	first := append(start.Sites, Site{ID: "site_custom", Name: "A", URL: "https://example.com/a"})
	saved, err := store.Save(first, "")
	if err != nil {
		t.Fatal(err)
	}
	pages := map[string]*testPage{}
	pool := NewTabsWithCatalog(store.Find, func(s Site) (Page, error) { p := &testPage{}; pages[s.ID] = p; return p, nil }, func(int32) error { return nil })
	r := Rect{Y: 220, Width: 1200, Height: 600}
	_, _ = pool.Open("flashscore", r, false)
	pages["flashscore"].loaded()
	_, _ = pool.Open("site_custom", r, false)
	pages["site_custom"].loaded()
	_, _ = pool.Refresh("site_custom")
	renamed := append([]Site{}, saved.Sites...)
	renamed[len(renamed)-1].Name = "Renamed"
	next, err := store.Save(renamed, saved.Revision)
	if err != nil {
		t.Fatal(err)
	}
	if changed := pool.Invalidate(saved.Sites, next.Sites); len(changed) != 0 || pages["site_custom"].closed || !pages["site_custom"].visible {
		t.Fatal("Rename destroyed page")
	}
	changed := append([]Site{}, next.Sites...)
	changed[len(changed)-1].URL = "https://example.com/b"
	last, err := store.Save(changed, next.Revision)
	if err != nil {
		t.Fatal(err)
	}
	invalid := pool.Invalidate(next.Sites, last.Sites)
	if len(invalid) != 1 || invalid[0] != "site_custom" || !pages["site_custom"].closed || pool.Active() != "" || pages["flashscore"].closed {
		t.Fatal("URL edit did not isolate invalidated page")
	}
	_, err = pool.Open("site_custom", r, false)
	if err != nil || pages["site_custom"].state.URL != "https://example.com/b" {
		t.Fatal("Edited URL not used")
	}
	if err := ScheduleClose("site_custom", func(f func()) { f() }, pool.CloseTab, func(err error) {
		if err != nil {
			t.Fatal(err)
		}
	}, store.Find); err != nil {
		t.Fatal(err)
	}
}
