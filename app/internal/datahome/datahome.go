// Package datahome resolves the version-independent application data directory.
// Call Resolve before opening data files and while holding the app instance lock.
package datahome

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
)

const Name = "AURUM . Wettjournal"
const LegacyName = "AURUM-Desktop"

type Home struct {
	Dir      string
	Migrated bool
}

func directoryExists(path string) (bool, error) {
	info, err := os.Stat(path)
	if errors.Is(err, os.ErrNotExist) {
		// A dangling link is an error, not evidence that there were no old data.
		if _, linkErr := os.Lstat(path); linkErr == nil {
			return false, err
		} else if !errors.Is(linkErr, os.ErrNotExist) {
			return false, linkErr
		}
		return false, nil
	}
	if err != nil {
		return false, err
	}
	if !info.IsDir() {
		return false, fmt.Errorf("Kein Datenordner: %s", path)
	}
	return true, nil
}

func Resolve(base string) (Home, error) { return resolve(base, os.Rename) }

func resolve(base string, rename func(string, string) error) (Home, error) {
	if base == "" {
		return Home{}, errors.New("Der lokale Datenordner wurde nicht angegeben")
	}
	current, legacy := filepath.Join(base, Name), filepath.Join(base, LegacyName)
	hasCurrent, err := directoryExists(current)
	if err != nil {
		return Home{}, err
	}
	hasLegacy, err := directoryExists(legacy)
	if err != nil {
		return Home{}, err
	}
	if !hasLegacy {
		if err := os.MkdirAll(current, 0700); err != nil {
			return Home{}, err
		}
		return Home{Dir: current}, nil
	}
	if hasCurrent {
		entries, err := os.ReadDir(current)
		if err != nil {
			return Home{}, err
		}
		if len(entries) != 0 {
			return Home{}, fmt.Errorf("Es existieren zwei Datenordner:\n%s\n%s\n\nEs wurde nichts zusammengeführt oder überschrieben. Bitte die Bestände prüfen, bevor AURUM gestartet wird", legacy, current)
		}
		// Remove only a confirmed empty destination; a concurrent added file
		// makes Remove fail, and no existing data is recursively deleted.
		if err := os.Remove(current); err != nil {
			return Home{}, err
		}
	}
	// Sibling paths stay on the same volume. Rename moves the complete tree
	// including backups, profiles and the old log, without a partial copy.
	if err := rename(legacy, current); err != nil {
		return Home{}, fmt.Errorf("Der bisherige Datenordner konnte nicht umbenannt werden. Die Daten bleiben unter %s. Bitte alle AURUM-Fenster schließen und erneut versuchen: %w", legacy, err)
	}
	return Home{Dir: current, Migrated: true}, nil
}
