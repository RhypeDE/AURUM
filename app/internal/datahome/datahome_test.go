package datahome

import (
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"reflect"
	"testing"

	"aurum.local/desktop/internal/analysis"
	"aurum.local/desktop/internal/storage"
)

func write(t *testing.T, root, name string, b []byte) {
	t.Helper()
	path := filepath.Join(root, name)
	if err := os.MkdirAll(filepath.Dir(path), 0700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(path, b, 0600); err != nil {
		t.Fatal(err)
	}
}

func contents(t *testing.T, root string) map[string]string {
	t.Helper()
	result := map[string]string{}
	err := filepath.WalkDir(root, func(path string, entry fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if !entry.IsDir() {
			b, err := os.ReadFile(path)
			if err != nil {
				return err
			}
			rel, _ := filepath.Rel(root, path)
			result[rel] = string(b)
		}
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
	return result
}

func seed(t *testing.T, root string) {
	t.Helper()
	journal := []byte("{\"app\":\"AURUM\",\"version\":5,\"currency\":\"EUR\",\"accent\":\"blue\",\"language\":\"en\",\"bets\":[]}\n")
	write(t, root, "Daten/journal.json", journal)
	write(t, root, "Daten/Backups/vorher.json", journal)
	write(t, root, "Daten/Backups/tag-20261209.json", journal)
	write(t, root, "Analysen/seiten.json", []byte(`{"version":1,"sites":[{"id":"outlier","name":"Outlier","mark":"O","url":"https://app.outlier.bet/NBA/trending/picks","description":"Meine Seite"}]}`))
	write(t, root, "AURUM.log", []byte("AURUM 4.8.0-beta.7 started\nAURUM public 0.1.0-beta.1 started\n"))
	write(t, root, "Analyseprofil/Default/Network/Cookies", []byte{0, 1, 2, 255, 42})
	write(t, root, "Browsercache/Default/Preferences", []byte(`{"language":"en"}`))
	if err := os.MkdirAll(filepath.Join(root, "Analyseprofil/Empty"), 0700); err != nil {
		t.Fatal(err)
	}
}

func TestFreshAndRestartUseNewFolder(t *testing.T) {
	base := t.TempDir()
	home, err := Resolve(base)
	if err != nil || home.Dir != filepath.Join(base, Name) || home.Migrated {
		t.Fatalf("Fresh: %+v %v", home, err)
	}
	if _, err := os.Stat(filepath.Join(base, LegacyName)); !os.IsNotExist(err) {
		t.Fatal("Fresh launch created a legacy folder")
	}
	seed(t, home.Dir)
	before := contents(t, home.Dir)
	restarted, err := Resolve(base)
	if err != nil || restarted != home || !reflect.DeepEqual(before, contents(t, home.Dir)) {
		t.Fatalf("Restart changed data: %+v %v", restarted, err)
	}
}

func TestWholeFolderMigrationPreservesJournalBackupsAndProfiles(t *testing.T) {
	for _, emptyDestination := range []bool{false, true} {
		t.Run(map[bool]string{false: "absent destination", true: "empty destination"}[emptyDestination], func(t *testing.T) {
			base := t.TempDir()
			legacy, current := filepath.Join(base, LegacyName), filepath.Join(base, Name)
			seed(t, legacy)
			before := contents(t, legacy)
			if emptyDestination {
				if err := os.MkdirAll(current, 0700); err != nil {
					t.Fatal(err)
				}
			}
			home, err := Resolve(base)
			if err != nil || home.Dir != current || !home.Migrated {
				t.Fatalf("Migration: %+v %v", home, err)
			}
			if _, err := os.Stat(legacy); !os.IsNotExist(err) {
				t.Fatal("Legacy folder not renamed")
			}
			if !reflect.DeepEqual(before, contents(t, current)) {
				t.Fatal("Moved bytes changed")
			}
			if s, err := os.Stat(filepath.Join(current, "Analyseprofil/Empty")); err != nil || !s.IsDir() {
				t.Fatal("Empty profile directory lost")
			}
			store, err := storage.New(filepath.Join(current, "Daten"))
			if err != nil {
				t.Fatal(err)
			}
			snapshot, err := store.Load()
			if err != nil || snapshot.Error != "" || snapshot.Data != before[filepath.FromSlash("Daten/journal.json")] || snapshot.Recovery != snapshot.Data {
				t.Fatalf("Journal/recovery: %+v %v", snapshot, err)
			}
			catalog := analysis.NewCatalogStore(filepath.Join(current, "Analysen", "seiten.json"))
			if err := catalog.PreserveLegacyDefaults(filepath.Join(current, "AURUM.log")); err != nil {
				t.Fatal(err)
			}
			if site, err := catalog.Find("outlier"); err != nil || site.Description != "Meine Seite" {
				t.Fatal("Saved Outlier lost")
			}
			restarted, err := Resolve(base)
			if err != nil || restarted.Migrated || !reflect.DeepEqual(before, contents(t, current)) {
				t.Fatal("Repeat launch remigrated or rewrote data")
			}
		})
	}
}

func TestTwoNonemptyFoldersNeverMergeOrOverwrite(t *testing.T) {
	base := t.TempDir()
	legacy, current := filepath.Join(base, LegacyName), filepath.Join(base, Name)
	seed(t, legacy)
	seed(t, current)
	write(t, current, "Daten/journal.json", []byte("different newer journal"))
	oldBefore, newBefore := contents(t, legacy), contents(t, current)
	if _, err := Resolve(base); err == nil {
		t.Fatal("Conflicting data silently selected")
	}
	if !reflect.DeepEqual(oldBefore, contents(t, legacy)) || !reflect.DeepEqual(newBefore, contents(t, current)) {
		t.Fatal("Conflict changed user data")
	}
}

func TestRenameFailurePreservesOldDataAndDoesNotStartEmpty(t *testing.T) {
	base := t.TempDir()
	legacy, current := filepath.Join(base, LegacyName), filepath.Join(base, Name)
	seed(t, legacy)
	before := contents(t, legacy)
	home, err := resolve(base, func(from, to string) error {
		if from != legacy || to != current {
			t.Fatal("Wrong migration paths")
		}
		return os.ErrPermission
	})
	if !errors.Is(err, os.ErrPermission) || home.Dir != "" {
		t.Fatalf("Failure not propagated: %+v %v", home, err)
	}
	if !reflect.DeepEqual(before, contents(t, legacy)) {
		t.Fatal("Failed rename changed old data")
	}
	if _, err := os.Stat(current); !os.IsNotExist(err) {
		t.Fatal("Failure left a fresh empty journal root")
	}
}

func TestFilesAndMissingBaseAreNotTreatedAsDataFolders(t *testing.T) {
	if _, err := Resolve(""); err == nil {
		t.Fatal("Empty base accepted")
	}
	for _, name := range []string{Name, LegacyName} {
		base := t.TempDir()
		path := filepath.Join(base, name)
		if err := os.WriteFile(path, []byte("keep"), 0600); err != nil {
			t.Fatal(err)
		}
		if _, err := Resolve(base); err == nil {
			t.Fatal("Regular file accepted as data folder")
		}
		if b, _ := os.ReadFile(path); string(b) != "keep" {
			t.Fatal("Existing file changed")
		}
	}
}

func TestMovedStartupLogRetainsOnlyGenuineLegacyDefaults(t *testing.T) {
	for _, test := range []struct {
		log  string
		want int
	}{
		{"AURUM 4.8.0-beta.7 started\n", 6},
		{"AURUM public 0.1.0-beta.1 started\n", 5},
	} {
		base := t.TempDir()
		legacy := filepath.Join(base, LegacyName)
		seed(t, legacy)
		if err := os.Remove(filepath.Join(legacy, "Analysen", "seiten.json")); err != nil {
			t.Fatal(err)
		}
		write(t, legacy, "AURUM.log", []byte(test.log))
		home, err := Resolve(base)
		if err != nil {
			t.Fatal(err)
		}
		catalog := analysis.NewCatalogStore(filepath.Join(home.Dir, "Analysen", "seiten.json"))
		if err := catalog.PreserveLegacyDefaults(filepath.Join(home.Dir, "AURUM.log")); err != nil {
			t.Fatal(err)
		}
		snapshot, err := catalog.Load()
		if err != nil || len(snapshot.Sites) != test.want {
			t.Fatalf("Moved catalog: %+v %v", snapshot, err)
		}
	}
}
