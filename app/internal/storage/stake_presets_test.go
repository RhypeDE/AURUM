package storage

import (
	"encoding/json"
	"testing"
)

func TestStakePresetValidationAndPersistence(t *testing.T) {
	for _, raw := range []string{`[]`, `[500,1000,1500,2000,2500,5000,10000,25000,50000]`, `[1,750,100000000]`} {
		var doc map[string]any
		if err := json.Unmarshal([]byte(first), &doc); err != nil {
			t.Fatal(err)
		}
		doc["stakePresetsCents"] = json.RawMessage(raw)
		b, _ := json.Marshal(doc)
		if err := Validate(b); err != nil {
			t.Fatalf("valid %s: %v", raw, err)
		}
		store, err := New(t.TempDir())
		if err != nil {
			t.Fatal(err)
		}
		snap, err := store.Save(string(b), "", false)
		if err != nil {
			t.Fatal(err)
		}
		again, err := store.Load()
		if err != nil {
			t.Fatal(err)
		}
		if snap.Data != again.Data {
			t.Fatal("Preferences changed on load")
		}
	}
	for _, raw := range []string{`null`, `{}`, `"5"`, `[0]`, `[-1]`, `[1.5]`, `[100000001]`, `[500,500]`, `[1,2,3,4,5,6,7,8,9,10,11,12,13]`} {
		var doc map[string]any
		_ = json.Unmarshal([]byte(first), &doc)
		doc["stakePresetsCents"] = json.RawMessage(raw)
		b, _ := json.Marshal(doc)
		if Validate(b) == nil {
			t.Fatalf("invalid accepted %s", raw)
		}
	}
}
