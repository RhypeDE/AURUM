package analysis

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestNewCatalogDefaultsAndLegacyUpgrade(t *testing.T) {
	for _, test := range []struct {
		name, log string
		want      int
	}{
		{"fresh", "", 5},
		{"new-install-restart", "AURUM 4.8.0-beta.8 started\nAURUM 4.8.0-beta.8 stopped\n", 5},
		{"previous-beta", "AURUM 4.8.0-beta.7 started\nAURUM 4.8.0-beta.8 started\n", 6},
		{"previous-release", "AURUM 4.7.0 started\n", 6},
		{"future-release", "AURUM 4.9.0 started\n", 5},
		{"public-first-launch", "AURUM public 0.1.0-beta.1 started\n", 5},
		{"public-restart", "AURUM public 0.1.0-beta.1 started\nAURUM public 0.1.0-beta.1 stopped\nAURUM public 0.1.0-beta.1 started\n", 5},
		{"public-unqualified-zero", "AURUM 0.1.0-beta.1 started\n", 5},
		{"public-future-one", "AURUM public 1.0.0 started\n", 5},
		{"public-future-four", "AURUM public 4.7.0 started\n", 5},
		{"old-internal-to-public", "AURUM 4.8.0-beta.7 started\nAURUM public 0.1.0-beta.1 started\n", 6},
		{"last-internal-to-public", "AURUM 4.8.0-beta.8 started\nAURUM public 0.1.0-beta.1 started\n", 5},
		{"invalid-large-version", "AURUM 9999999999999999999999999999.1.0 started\n", 5},
	} {
		t.Run(test.name, func(t *testing.T) {
			root := t.TempDir()
			path, logPath := filepath.Join(root, "Analysen", "seiten.json"), filepath.Join(root, "AURUM.log")
			journal := filepath.Join(root, "journal.json")
			original := []byte(`{"private":"journal must remain unchanged"}`)
			if err := os.WriteFile(journal, original, 0600); err != nil {
				t.Fatal(err)
			}
			if test.log != "" {
				if err := os.WriteFile(logPath, []byte(test.log), 0600); err != nil {
					t.Fatal(err)
				}
			}
			store := NewCatalogStore(path)
			if err := store.PreserveLegacyDefaults(logPath); err != nil {
				t.Fatal(err)
			}
			snapshot, err := store.Load()
			if err != nil || len(snapshot.Sites) != test.want {
				t.Fatalf("Catalog: %+v %v", snapshot, err)
			}
			if test.want == 6 {
				if snapshot.Sites[2].ID != "outlier" || snapshot.Revision == "" {
					t.Fatalf("Legacy list not persisted: %+v", snapshot)
				}
				before, _ := os.ReadFile(path)
				_ = os.Remove(logPath)
				if err := NewCatalogStore(path).PreserveLegacyDefaults(logPath); err != nil {
					t.Fatal(err)
				}
				after, _ := os.ReadFile(path)
				if string(before) != string(after) {
					t.Fatal("Upgrade rewrote an existing catalog")
				}
				// Explicitly resetting defaults must not bring Outlier back next time.
				if _, err := store.Save(Sites(), snapshot.Revision); err != nil {
					t.Fatal(err)
				}
				_ = os.WriteFile(logPath, []byte(test.log), 0600)
				reset := NewCatalogStore(path)
				if err := reset.PreserveLegacyDefaults(logPath); err != nil {
					t.Fatal(err)
				}
				if _, err := reset.Find("outlier"); err == nil {
					t.Fatal("Legacy upgrade undid an explicit reset")
				}
			} else if _, err := os.Stat(path); !os.IsNotExist(err) {
				t.Fatal("Fresh default view unexpectedly wrote a catalog")
			}
			if current, _ := os.ReadFile(journal); string(current) != string(original) {
				t.Fatal("Analysis upgrade changed the journal")
			}
		})
	}
}

func TestSavedOutlierCustomAndEmptyCatalogsRemainAuthoritative(t *testing.T) {
	old := append([]Site{}, Sites()...)
	old = append(old, Site{ID: "outlier", Name: "Mein Outlier", URL: "https://app.outlier.bet/NBA/trending/picks"})
	old[0], old[len(old)-1] = old[len(old)-1], old[0]
	for _, sites := range [][]Site{old, Sites(), {}} {
		root := t.TempDir()
		path, logPath := filepath.Join(root, "seiten.json"), filepath.Join(root, "AURUM.log")
		original, _ := json.Marshal(catalogFile{Version: 1, Sites: sites})
		_ = os.WriteFile(path, original, 0600)
		_ = os.WriteFile(logPath, []byte("AURUM 4.8.0-beta.7 started\n"), 0600)
		store := NewCatalogStore(path)
		if err := store.PreserveLegacyDefaults(logPath); err != nil {
			t.Fatal(err)
		}
		snapshot, err := store.Load()
		if err != nil || len(snapshot.Sites) != len(sites) {
			t.Fatalf("Saved list changed: %+v %v", snapshot, err)
		}
		for i, s := range sites {
			if snapshot.Sites[i].ID != s.ID || snapshot.Sites[i].Name != s.Name || snapshot.Sites[i].URL != s.URL {
				t.Fatal("Saved item or order changed")
			}
		}
		if after, _ := os.ReadFile(path); string(after) != string(original) {
			t.Fatal("Saved bytes were rewritten")
		}
	}
	// An ordinary user-added Outlier URL works without a reserved default ID.
	store := NewCatalogStore(filepath.Join(t.TempDir(), "seiten.json"))
	initial, _ := store.Load()
	sites := append(initial.Sites, Site{ID: "site_manual_outlier", Name: "Outlier", URL: "https://app.outlier.bet/NBA/trending/picks"})
	saved, err := store.Save(sites, initial.Revision)
	if err != nil || len(saved.Sites) != 6 {
		t.Fatalf("Manual add: %+v %v", saved, err)
	}
	if s, err := NewCatalogStore(store.path).Find("site_manual_outlier"); err != nil || s.URL != sites[5].URL {
		t.Fatal("Manual Outlier not retained")
	}
}

func TestLegacyUpgradeDoesNotOverwriteCorruptOrRecoveryOnlyCatalog(t *testing.T) {
	root := t.TempDir()
	path, logPath := filepath.Join(root, "seiten.json"), filepath.Join(root, "AURUM.log")
	_ = os.WriteFile(logPath, []byte("AURUM 4.8.0-beta.7 started\n"), 0600)
	_ = os.WriteFile(path, []byte("damaged"), 0600)
	if err := NewCatalogStore(path).PreserveLegacyDefaults(logPath); err != nil {
		t.Fatal(err)
	}
	if after, _ := os.ReadFile(path); string(after) != "damaged" {
		t.Fatal("Damaged file replaced")
	}
	_ = os.Remove(path)
	_ = os.WriteFile(path+".vorher.json", []byte("preserve recovery"), 0600)
	if err := NewCatalogStore(path).PreserveLegacyDefaults(logPath); err == nil {
		t.Fatal("Missing catalog with recovery silently seeded")
	}
	if _, err := os.Stat(path); !os.IsNotExist(err) {
		t.Fatal("Recovery-only catalog overwritten")
	}
}
