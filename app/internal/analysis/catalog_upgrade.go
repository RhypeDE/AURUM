package analysis

import (
	"errors"
	"io"
	"os"
	"regexp"
	"strconv"
)

var priorStart = regexp.MustCompile(`AURUM ([0-9]+)\.([0-9]+)\.([0-9]+)(?:-beta\.([0-9]+))? started`)

// Old versions did not write the default catalog until the user edited it.
// Preserve that already-used list once when upgrading from a pre-Beta-8 app.
// Explicit catalogs, empty lists and recovery files remain authoritative.
func (c *CatalogStore) PreserveLegacyDefaults(logPath string) error {
	if b, err := readCatalog(c.path); err != nil || b != nil {
		return err
	}
	f, err := os.Open(logPath)
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	defer f.Close()
	info, err := f.Stat()
	if err != nil {
		return err
	}
	start := max(int64(0), info.Size()-256*1024)
	b, err := io.ReadAll(io.NewSectionReader(f, start, info.Size()-start))
	if err != nil {
		return err
	}
	legacy := false
	for _, version := range priorStart.FindAllStringSubmatch(string(b), -1) {
		major, e1 := strconv.Atoi(version[1])
		minor, e2 := strconv.Atoi(version[2])
		patch, e3 := strconv.Atoi(version[3])
		beta := 0
		if e1 != nil || e2 != nil || e3 != nil {
			continue
		}
		if version[4] != "" {
			var err error
			beta, err = strconv.Atoi(version[4])
			if err != nil {
				continue
			}
		}
		// Only old internal releases used these unqualified startup lines.
		// Public releases log "AURUM public ..." and must never seed Outlier.
		if major > 0 && major < 4 || major == 4 && (minor < 8 || minor == 8 && patch == 0 && beta > 0 && beta < 8) {
			legacy = true
			break
		}
	}
	if !legacy {
		return nil
	}
	snapshot, err := c.Load()
	if err != nil || snapshot.Revision != "" {
		return err
	}
	// This entry is compatibility data, never a new-install or reset default.
	outlier := Site{ID: "outlier", Name: "Outlier", Mark: "O", URL: "https://app.outlier.bet/NBA/trending/picks", Description: "NBA · Trends & Picks"}
	sites := append([]Site{}, snapshot.Sites[:2]...)
	sites = append(sites, outlier)
	sites = append(sites, snapshot.Sites[2:]...)
	_, err = c.Save(sites, snapshot.Revision)
	return err
}
