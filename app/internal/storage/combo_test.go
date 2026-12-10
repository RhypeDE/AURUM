package storage

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func comboFixture(t *testing.T) []byte {
	t.Helper()
	data, err := os.ReadFile("testdata/combos.json")
	if err != nil {
		t.Fatal(err)
	}
	return data
}
func TestJavaScriptComboAccountingParity(t *testing.T) {
	data := comboFixture(t)
	if err := Validate(data); err != nil {
		t.Fatal("JS-normalized fixtures rejected:", err)
	}
	var doc map[string]any
	if err := json.Unmarshal(data, &doc); err != nil {
		t.Fatal(err)
	}
	for _, change := range []string{"status", "odds", "duplicate", "nested", "empty", "mode", "cashout", "schema"} {
		t.Run(change, func(t *testing.T) {
			var d map[string]any
			_ = json.Unmarshal(data, &d)
			b := d["bets"].([]any)[1].(map[string]any)
			switch change {
			case "status":
				b["status"] = "won"
			case "odds":
				b["odds"] = "9"
			case "duplicate":
				legs := b["legs"].([]any)
				legs[1].(map[string]any)["id"] = legs[0].(map[string]any)["id"]
			case "nested":
				b["legs"].([]any)[0].(map[string]any)["legs"] = []any{}
			case "empty":
				b["legs"] = []any{}
			case "mode":
				b["oddsMode"] = "unknown"
			case "cashout":
				b["settlementMode"] = "cashout"
			case "schema":
				d["version"] = 1
			}
			bad, _ := json.Marshal(d)
			if err := Validate(bad); err == nil {
				t.Fatal("Malformed combo accepted")
			}
		})
	}
}
func TestComboMigrationBackupAndRestart(t *testing.T) {
	s, _ := New(t.TempDir())
	before, err := s.Save(first, "", false)
	if err != nil {
		t.Fatal(err)
	}
	data := comboFixture(t)
	after, err := s.Save(string(data), before.Revision, false)
	if err != nil {
		t.Fatal(err)
	}
	if after.Recovery != first {
		t.Fatal("Legacy recovery lost")
	}
	copies, _ := filepath.Glob(filepath.Join(s.Dir, "Backups", "migration-v1-*.json"))
	if len(copies) != 1 {
		t.Fatal("Missing dedicated migration snapshot")
	}
	original, _ := os.ReadFile(copies[0])
	if string(original) != first {
		t.Fatal("Migration backup changed old journal")
	}
	reopened, _ := New(s.Dir)
	loaded, err := reopened.Load()
	if err != nil || loaded.Error != "" || loaded.Data != string(data) {
		t.Fatal("Combo journal changed after restart", err, loaded.Error)
	}
	unknown := map[string]any{}
	_ = json.Unmarshal(data, &unknown)
	unknown["version"] = 99
	bad, _ := json.Marshal(unknown)
	if _, err := reopened.Save(string(bad), loaded.Revision, false); err == nil {
		t.Fatal("Future schema accepted")
	}
	actual, _ := os.ReadFile(s.File())
	if string(actual) != string(data) {
		t.Fatal("Future schema changed journal")
	}
	// Version-1 backups remain restorable; crossing to v2 creates a new dedicated snapshot.
	restored, err := reopened.Save(first, loaded.Revision, true)
	if err != nil || restored.Data != first {
		t.Fatal("Legacy restore failed", err)
	}
	if _, err := reopened.Save(string(data), restored.Revision, false); err != nil {
		t.Fatal(err)
	}
	copies, _ = filepath.Glob(filepath.Join(s.Dir, "Backups", "migration-v1-*.json"))
	if len(copies) != 2 {
		t.Fatal("Migration history unexpectedly replaced")
	}
}

func TestVersionTwoToThreeRetainsOriginalSnapshot(t *testing.T) {
	old := []byte(strings.Replace(first, `"version":1`, `"version":2`, 1))
	s, _ := New(t.TempDir())
	before, err := s.Save(string(old), "", false)
	if err != nil {
		t.Fatal(err)
	}
	current := comboFixture(t)
	after, err := s.Save(string(current), before.Revision, false)
	if err != nil {
		t.Fatal(err)
	}
	if after.Recovery != string(old) {
		t.Fatal("Old v2 recovery changed")
	}
	snapshots, _ := filepath.Glob(filepath.Join(s.Dir, "Backups", "migration-v2-*.json"))
	if len(snapshots) != 1 {
		t.Fatal("Missing v2 snapshot")
	}
	raw, _ := os.ReadFile(snapshots[0])
	if string(raw) != string(old) {
		t.Fatal("Snapshot changed v2 data")
	}
	reopened, _ := New(s.Dir)
	loaded, err := reopened.Load()
	if err != nil || loaded.Error != "" || loaded.Data != string(current) {
		t.Fatal("New sports did not survive restart", err, loaded.Error)
	}
}
