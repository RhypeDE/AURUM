package storage

import (
	"encoding/json"
	"os"
	"testing"
)

func participantDocument(bets ...map[string]any) string {
	b, _ := json.Marshal(map[string]any{"app": "AURUM", "version": 5, "currency": "EUR", "bets": bets})
	return string(b)
}
func participantBet() map[string]any {
	return map[string]any{"id": "team_test", "date": "2026-12-10", "event": "Hertha BSC - Bayern München", "eventType": "match", "homeTeam": "Hertha BSC", "awayTeam": "Bayern München", "selection": "Hertha BSC", "sport": "Fußball", "status": "pending", "odds": "1.65", "stakeCents": 1000, "market": "Sieger", "side": "none", "line": ""}
}
func TestParticipantPersistenceAndInvalidWriteProtection(t *testing.T) {
	b := participantBet()
	store, _ := New(t.TempDir())
	first, err := store.Save(participantDocument(b), "", false)
	if err != nil {
		t.Fatal(err)
	}
	loaded, err := store.Load()
	if err != nil || loaded.Data != first.Data {
		t.Fatal("Team fields not preserved", err)
	}
	var doc map[string]any
	_ = json.Unmarshal([]byte(loaded.Data), &doc)
	record := doc["bets"].([]any)[0].(map[string]any)
	if record["homeTeam"] != "Hertha BSC" || record["awayTeam"] != "Bayern München" {
		t.Fatal("Lost team metadata")
	}
	for _, field := range []string{"homeTeam", "awayTeam", "eventType", "event"} {
		invalid := participantBet()
		invalid[field] = "Invalid"
		if _, err = store.Save(participantDocument(invalid), first.Revision, false); err == nil {
			t.Fatal("Invalid participant fields accepted", field)
		}
	}
	unchanged, _ := store.Load()
	if unchanged.Data != first.Data {
		t.Fatal("Rejected participant edit changed journal")
	}
	player := participantBet()
	player["id"] = "player"
	player["eventType"] = "player"
	player["event"] = "Tatum - Boston"
	delete(player, "homeTeam")
	delete(player, "awayTeam")
	if err = Validate([]byte(participantDocument(player))); err != nil {
		t.Fatal(err)
	}
	legacy := participantBet()
	delete(legacy, "eventType")
	delete(legacy, "homeTeam")
	delete(legacy, "awayTeam")
	if err = Validate([]byte(participantDocument(legacy))); err != nil {
		t.Fatal("Legacy rejected", err)
	}
	precision := 2
	combo := roundingSlip([]string{"1.3", "1.2"}, "1.56", &precision)
	combo.Status = "pending"
	for i := range combo.Legs {
		combo.Legs[i].Status = "pending"
	}
	combo.Legs[0].EventType = "match"
	combo.Legs[0].HomeTeam = "SCU - A"
	combo.Legs[0].AwayTeam = "Union"
	combo.Legs[0].Event = "SCU - A - Union"
	combo.Legs[1].EventType = "player"
	combo.Legs[1].Event = "Tatum - Boston"
	if err = Validate([]byte(roundingDocument(5, combo))); err != nil {
		t.Fatal("Mixed combo rejected", err)
	}
	combo.Legs[0].AwayTeam = ""
	if Validate([]byte(roundingDocument(5, combo))) == nil {
		t.Fatal("Incomplete leg accepted")
	}
}

func TestCapturedParticipantJournal(t *testing.T) {
	data, err := os.ReadFile("testdata/participants-browser.json")
	if err != nil {
		t.Fatal(err)
	}
	if err = Validate(data); err != nil {
		t.Fatal("Browser/native participant mismatch", err)
	}
	store, _ := New(t.TempDir())
	saved, err := store.Save(string(data), "", false)
	if err != nil {
		t.Fatal(err)
	}
	loaded, err := store.Load()
	if err != nil || loaded.Data != saved.Data || loaded.Data != string(data) {
		t.Fatal("Captured journal was changed", err)
	}
}
