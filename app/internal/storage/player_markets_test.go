package storage

import (
	"os"
	"testing"
)

func TestCapturedPlayerMarketsJournal(t *testing.T) {
	data, err := os.ReadFile("testdata/player-markets-browser.json")
	if err != nil {
		t.Fatal(err)
	}
	if err := Validate(data); err != nil {
		t.Fatal("Player-market browser/native mismatch", err)
	}
	store, err := New(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	saved, err := store.Save(string(data), "", false)
	if err != nil {
		t.Fatal(err)
	}
	loaded, err := store.Load()
	if err != nil || loaded.Data != saved.Data || loaded.Data != string(data) {
		t.Fatal("Player markets changed on save/load", err)
	}
}
