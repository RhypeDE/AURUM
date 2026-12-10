package storage

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

const first = `{"app":"AURUM","version":1,"bets":[{"id":"bet_1","date":"2026-12-08","event":"Bayern","selection":"Sieger","sport":"Fußball","status":"pending","stakeCents":2500,"odds":"1.35"}],"accent":"gold"}`

func second() string { return strings.Replace(first, `"pending"`, `"won"`, 1) }
func TestPreferencesSurviveNativeSaveReload(t *testing.T) {
	s, err := New(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	for _, accent := range []string{"gold", "yellow", "orange", "red", "pink", "purple", "blue", "cyan", "teal", "green", "lime", "brown", "gray", "white"} {
		input := strings.Replace(first, `"accent":"gold"`, `"accent":"`+accent+`","language":"en"`, 1)
		before, err := s.Load()
		if err != nil {
			t.Fatal(err)
		}
		if _, err = s.Save(input, before.Revision, false); err != nil {
			t.Fatal(err)
		}
		after, err := s.Load()
		if err != nil {
			t.Fatal(err)
		}
		if after.Data != input {
			t.Fatal("Preferences or bet changed during native reload")
		}
	}
}
func TestSaveReloadBackupsAndUpgrade(t *testing.T) {
	dir := t.TempDir()
	s, err := New(dir)
	if err != nil {
		t.Fatal(err)
	}
	empty, _ := s.Load()
	if empty.Data != "" {
		t.Fatal("Expected empty store")
	}
	one, err := s.Save(first, "", false)
	if err != nil {
		t.Fatal(err)
	}
	two, err := s.Save(second(), one.Revision, false)
	if err != nil {
		t.Fatal(err)
	}
	if two.Recovery != first || two.Data != second() {
		t.Fatal("Wrong saved state or recovery")
	}
	// A new program instance (including another exe location/version) uses the
	// same data folder. Removing the renderer cache cannot remove the journal.
	_ = os.MkdirAll(filepath.Join(dir, "Browsercache"), 0700)
	_ = os.RemoveAll(filepath.Join(dir, "Browsercache"))
	upgraded, err := New(dir)
	if err != nil {
		t.Fatal(err)
	}
	loaded, err := upgraded.Load()
	if err != nil || loaded.Data != second() {
		t.Fatal("Data did not survive restart/update", err)
	}
	history, _ := filepath.Glob(filepath.Join(dir, "Backups", "stand-*.json"))
	if len(history) != 1 {
		t.Fatal("Missing automatic backup")
	}
	days, _ := filepath.Glob(filepath.Join(dir, "Backups", "tag-*.json"))
	if len(days) != 1 {
		t.Fatal("Missing daily backup")
	}
	restored, err := upgraded.Save(loaded.Recovery, loaded.Revision, true)
	if err != nil || restored.Data != first {
		t.Fatal("Restore failed", err)
	}
}
func TestExternalChangeAndUnknownSchemaAreNeverOverwritten(t *testing.T) {
	s, _ := New(t.TempDir())
	one, _ := s.Save(first, "", false)
	if err := os.WriteFile(s.File(), []byte(second()), 0600); err != nil {
		t.Fatal(err)
	}
	if _, err := s.Save(first, one.Revision, false); err == nil {
		t.Fatal("External change was overwritten")
	}
	raw, _ := os.ReadFile(s.File())
	if string(raw) != second() {
		t.Fatal("External state lost")
	}
	unknown := strings.Replace(first, `"version":1`, `"version":99`, 1)
	if _, err := s.Save(unknown, revision(raw), true); err == nil {
		t.Fatal("Unknown future schema accepted")
	}
}
func TestCorruptFileRequiresExplicitRestoreAndIsPreserved(t *testing.T) {
	s, _ := New(t.TempDir())
	_ = os.WriteFile(s.File(), []byte("broken"), 0600)
	snapshot, err := s.Load()
	if err != nil || snapshot.Error == "" {
		t.Fatal("Corruption not detected")
	}
	if _, err := s.Save(first, snapshot.Revision, false); err == nil {
		t.Fatal("Corrupt data overwritten silently")
	}
	if _, err := s.Save(first, snapshot.Revision, true); err != nil {
		t.Fatal(err)
	}
	preserved, _ := filepath.Glob(filepath.Join(s.Dir, "Backups", "beschaedigt-*.json"))
	if len(preserved) != 1 {
		t.Fatal("Original damaged file not preserved")
	}
}
func TestValidationAndAtomicFailure(t *testing.T) {
	s, _ := New(t.TempDir())
	one, _ := s.Save(first, "", false)
	for _, bad := range []string{`{}`, strings.Replace(first, `"stakeCents":2500`, `"stakeCents":-1`, 1), strings.Replace(first, `"odds":"1.35"`, `"odds":"NaN"`, 1), strings.Replace(first, `"date":"2026-12-08"`, `"date":"2026-02-30"`, 1)} {
		if _, err := s.Save(bad, one.Revision, false); err == nil {
			t.Fatal("Bad data accepted")
		}
	}
	actual, _ := os.ReadFile(s.File())
	if string(actual) != first {
		t.Fatal("Invalid write changed saved data")
	}
	if err := AtomicWrite(filepath.Join(s.Dir, "missing", "file.json"), []byte(first)); err == nil {
		t.Fatal("Expected failed write")
	}
	actual, _ = os.ReadFile(s.File())
	if string(actual) != first {
		t.Fatal("Failed write changed saved data")
	}
}

func TestMissingOrEmptyMainFileDoesNotBecomeAnEmptyJournal(t *testing.T) {
	s, _ := New(t.TempDir())
	one, _ := s.Save(first, "", false)
	_, _ = s.Save(second(), one.Revision, false)
	if err := os.Remove(s.File()); err != nil {
		t.Fatal(err)
	}
	loaded, err := s.Load()
	if err != nil || loaded.Error == "" || loaded.Recovery == "" {
		t.Fatal("Missing main file was treated as a fresh journal")
	}
	if _, err := s.Save(first, loaded.Revision, false); err == nil {
		t.Fatal("Missing file silently recreated over recovery")
	}
	if _, err := s.Save(loaded.Recovery, loaded.Revision, true); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(s.File(), nil, 0600); err != nil {
		t.Fatal(err)
	}
	loaded, err = s.Load()
	if err != nil || loaded.Error == "" {
		t.Fatal("Empty damaged file was treated as new")
	}
}
