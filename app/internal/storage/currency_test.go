package storage

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestCurrencySchemaAndMigration(t *testing.T) {
	old := strings.Replace(first, `"version":1`, `"version":3`, 1)
	for _, currency := range []string{"EUR", "USD", "GBP", "CHF", "CAD", "AUD", "PLN", "SEK", "NOK", "DKK"} {
		doc := map[string]any{}
		if err := json.Unmarshal([]byte(old), &doc); err != nil {
			t.Fatal(err)
		}
		doc["version"], doc["currency"] = 4, currency
		data, _ := json.Marshal(doc)
		if err := Validate(data); err != nil {
			t.Fatalf("%s: %v", currency, err)
		}
		s, _ := New(t.TempDir())
		before, err := s.Save(old, "", false)
		if err != nil {
			t.Fatal(err)
		}
		if _, err = s.Save(string(data), before.Revision, false); err != nil {
			t.Fatal(err)
		}
		copies, _ := filepath.Glob(filepath.Join(s.Dir, "Backups", "migration-v3-*.json"))
		if len(copies) != 1 {
			t.Fatal("Missing original version-3 migration copy")
		}
		original, _ := os.ReadFile(copies[0])
		if string(original) != old {
			t.Fatal("Old journal changed")
		}
		restarted, _ := New(s.Dir)
		current, err := restarted.Load()
		if err != nil || current.Data != string(data) {
			t.Fatal("Currency or amounts lost on restart", err)
		}
		if _, err = restarted.Save(old, current.Revision, true); err != nil {
			t.Fatal("Explicit restore of old EUR journal failed", err)
		}
	}
	for _, value := range []string{"", "BTC", "JPY", "usd", "USDT"} {
		data := strings.Replace(old, `"version":3`, `"version":4,"currency":"`+value+`"`, 1)
		if Validate([]byte(data)) == nil {
			t.Fatalf("Invalid currency accepted: %s", value)
		}
	}
	if Validate([]byte(strings.Replace(old, `"version":3`, `"version":4`, 1))) == nil {
		t.Fatal("Missing currency accepted")
	}
	if Validate([]byte(strings.Replace(old, `"version":3`, `"version":3,"currency":"USD"`, 1))) == nil {
		t.Fatal("Legacy file silently reinterpreted as USD")
	}
}
