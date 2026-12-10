package storage

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func roundingSlip(factors []string, quote string, precision *int) bet {
	b := bet{Type: "combo", ID: "rounding", Date: "2026-12-08", Event: "Abend-Kombi", Selection: "2 Tipps", Sport: "Kombi", Market: "Kombi", Side: "none", Status: "won", Stake: 10000, Odds: quote, OddsMode: "auto", SettlementMode: "auto", OddsPrecision: precision}
	for i, factor := range factors {
		b.Legs = append(b.Legs, leg{ID: string(rune('a' + i)), Event: "Match", Selection: "Hertha BSC", Sport: "Fußball", Market: "Sieger", Side: "none", Status: "won", Odds: factor})
	}
	return b
}
func roundingDocument(version int, bets ...bet) string {
	data, _ := json.Marshal(map[string]any{"app": "AURUM", "version": version, "currency": "EUR", "bets": bets})
	// Production leg JSON omits nested-combo fields; a null RawMessage would
	// otherwise intentionally trigger the nested-slip rejection on decode.
	var doc map[string]any
	_ = json.Unmarshal(data, &doc)
	for _, record := range doc["bets"].([]any) {
		for _, item := range record.(map[string]any)["legs"].([]any) {
			delete(item.(map[string]any), "legs")
		}
	}
	data, _ = json.Marshal(doc)
	return string(data)
}
func TestTwoDecimalComboRoundingAndLegacyMigration(t *testing.T) {
	precision := 2
	for _, test := range []struct {
		factors []string
		quote   string
	}{
		{[]string{"1.15", "1.15"}, "1.32"},
		{[]string{"1.125", "1"}, "1.13"},
		{[]string{"1.2345", "1.0004"}, "1.23"},
		{[]string{"1.115", "1.115", "1.115"}, "1.39"},
	} {
		b := roundingSlip(test.factors, test.quote, &precision)
		if err := Validate([]byte(roundingDocument(5, b))); err != nil {
			t.Fatal(test.quote, err)
		}
		b.Odds = "1.99"
		if Validate([]byte(roundingDocument(5, b))) == nil {
			t.Fatal("Wrong rounded quote accepted")
		}
	}
	b := roundingSlip([]string{"1.15", "1.15"}, "1.32", &precision)
	if Validate([]byte(roundingDocument(4, b))) == nil {
		t.Fatal("New calculation allowed in older format")
	}
	for _, invalid := range []int{0, 1, 3, -2} {
		b.OddsPrecision = &invalid
		if Validate([]byte(roundingDocument(5, b))) == nil {
			t.Fatal("Invalid precision accepted")
		}
	}
	b.OddsPrecision = &precision
	b.Legs[0].Status = "void"
	b.Odds = "1.15"
	if err := Validate([]byte(roundingDocument(5, b))); err != nil {
		t.Fatal("Void factor not removed", err)
	}
	b.Legs[1].Status = "void"
	b.Status = "void"
	b.Odds = "1"
	if err := Validate([]byte(roundingDocument(5, b))); err != nil {
		t.Fatal("All-void refund rejected", err)
	}
	b = roundingSlip([]string{"1.15", "1.15"}, "1.3456", &precision)
	b.OddsMode = "manual"
	b.ManualOdds = "1.3456"
	if err := Validate([]byte(roundingDocument(5, b))); err != nil {
		t.Fatal("Manual quote rounded", err)
	}
	legacy := roundingSlip([]string{"1.15", "1.15"}, "1.3225", nil)
	old := roundingDocument(4, legacy)
	store, _ := New(t.TempDir())
	before, err := store.Save(old, "", false)
	if err != nil {
		t.Fatal(err)
	}
	newSlip := roundingSlip([]string{"1.15", "1.15"}, "1.32", &precision)
	newSlip.ID = "new_rounding"
	updated := roundingDocument(5, legacy, newSlip)
	if _, err = store.Save(updated, before.Revision, false); err != nil {
		t.Fatal(err)
	}
	files, _ := filepath.Glob(filepath.Join(store.Dir, "Backups", "migration-v4-*.json"))
	if len(files) != 1 {
		t.Fatal("Missing original version4 backup")
	}
	data, _ := os.ReadFile(files[0])
	if string(data) != old {
		t.Fatal("Original legacy odds changed")
	}
	reopened, _ := New(store.Dir)
	snapshot, err := reopened.Load()
	if err != nil || snapshot.Data != updated {
		t.Fatal("Precision lost on disk/restart", err)
	}
}
