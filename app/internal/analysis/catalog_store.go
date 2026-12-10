package analysis

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"unicode"
	"unicode/utf8"

	"aurum.local/desktop/internal/storage"
)

const MaxSites = 50
const MaxCatalogBytes = 256 * 1024

var siteID = regexp.MustCompile(`^[a-z0-9][a-z0-9_-]{0,47}$`)

type CatalogSnapshot struct {
	Sites       []Site   `json:"sites"`
	Revision    string   `json:"revision"`
	Invalidated []string `json:"invalidated,omitempty"`
}
type catalogFile struct {
	Version int    `json:"version"`
	Sites   []Site `json:"sites"`
}

// CatalogStore is separate from the financial journal and does not change its
// schema. Changes become visible only after a validated, atomic save succeeds.
type CatalogStore struct {
	path    string
	mu      sync.Mutex
	loaded  bool
	current CatalogSnapshot
}

func NewCatalogStore(path string) *CatalogStore { return &CatalogStore{path: path} }
func catalogRevision(b []byte) string {
	if b == nil {
		return ""
	}
	s := sha256.Sum256(b)
	return hex.EncodeToString(s[:])
}
func readCatalog(path string) ([]byte, error) {
	f, err := os.Open(path)
	if errors.Is(err, os.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	defer f.Close()
	b, err := io.ReadAll(io.LimitReader(f, MaxCatalogBytes+1))
	if err != nil {
		return nil, err
	}
	if len(b) > MaxCatalogBytes {
		return nil, errors.New("Die Analyseliste ist zu groß")
	}
	return b, nil
}
func normalizeSites(sites []Site) ([]Site, error) {
	if sites == nil {
		sites = []Site{}
	}
	if len(sites) > MaxSites {
		return nil, errors.New("Maximal 50 Analyseseiten sind möglich")
	}
	out := make([]Site, 0, len(sites))
	seen := map[string]bool{}
	for _, s := range sites {
		s.Name = strings.TrimSpace(s.Name)
		s.URL = strings.TrimSpace(s.URL)
		s.Description = strings.TrimSpace(s.Description)
		if !siteID.MatchString(s.ID) || seen[s.ID] {
			return nil, errors.New("Ungültige oder doppelte Analyse-ID")
		}
		seen[s.ID] = true
		if !utf8.ValidString(s.Name) || utf8.RuneCountInString(s.Name) < 1 || utf8.RuneCountInString(s.Name) > 60 {
			return nil, errors.New("Der Name muss 1 bis 60 Zeichen haben")
		}
		for _, r := range s.Name {
			if unicode.IsControl(r) {
				return nil, errors.New("Der Name enthält ungültige Zeichen")
			}
		}
		if !strings.Contains(s.URL, "://") {
			s.URL = "https://" + s.URL
		}
		u, err := url.Parse(s.URL)
		if err != nil || u.Scheme != "https" || len(s.URL) > 2048 || !SafeURL(s.URL) {
			return nil, errors.New("Bitte eine öffentliche HTTPS-Webadresse eingeben")
		}
		if port := u.Port(); port != "" {
			value, err := strconv.Atoi(port)
			if err != nil || value < 1 || value > 65535 {
				return nil, errors.New("Bitte eine öffentliche HTTPS-Webadresse eingeben")
			}
		}
		s.URL = u.String()
		if len(s.URL) > 2048 {
			return nil, errors.New("Bitte eine öffentliche HTTPS-Webadresse eingeben")
		}
		if utf8.RuneCountInString(s.Description) > 160 {
			return nil, errors.New("Die Beschreibung ist zu lang")
		}
		base, found := Site{}, false
		for _, defaultSite := range Sites() {
			if defaultSite.ID == s.ID {
				base = defaultSite
				found = true
				break
			}
		}
		if found && s.Name == base.Name {
			s.Mark = base.Mark
		} else {
			var initials []rune
			for _, word := range strings.Fields(s.Name) {
				for _, r := range word {
					if unicode.IsLetter(r) || unicode.IsDigit(r) {
						initials = append(initials, unicode.ToUpper(r))
						break
					}
				}
				if len(initials) == 3 {
					break
				}
			}
			if len(initials) == 0 {
				s.Mark = "↗"
			} else {
				s.Mark = string(initials)
			}
		}
		out = append(out, s)
	}
	return out, nil
}
func (c *CatalogStore) loadLocked() (CatalogSnapshot, error) {
	b, err := readCatalog(c.path)
	if err != nil {
		return CatalogSnapshot{}, err
	}
	sites := Sites()
	if b == nil {
		backup, err := readCatalog(c.path + ".vorher.json")
		if err != nil {
			return CatalogSnapshot{}, err
		}
		if backup != nil {
			return CatalogSnapshot{}, errors.New("Die Analyseliste fehlt, aber eine Sicherung ist vorhanden. Bitte die Sicherung wiederherstellen")
		}
	} else {
		var file catalogFile
		if err := json.Unmarshal(b, &file); err != nil || file.Version != 1 || file.Sites == nil {
			return CatalogSnapshot{}, errors.New("Die Analyseliste ist beschädigt oder nicht unterstützt. Die Datei wurde nicht verändert")
		}
		sites, err = normalizeSites(file.Sites)
		if err != nil {
			return CatalogSnapshot{}, fmt.Errorf("Die Analyseliste ist ungültig: %w", err)
		}
	}
	c.current = CatalogSnapshot{Sites: sites, Revision: catalogRevision(b)}
	c.loaded = true
	return c.copyLocked(), nil
}
func (c *CatalogStore) copyLocked() CatalogSnapshot {
	s := c.current
	s.Sites = append([]Site{}, s.Sites...)
	return s
}
func (c *CatalogStore) Load() (CatalogSnapshot, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.loadLocked()
}
func (c *CatalogStore) Current() (CatalogSnapshot, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if !c.loaded {
		return c.loadLocked()
	}
	return c.copyLocked(), nil
}
func (c *CatalogStore) Find(id string) (Site, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if !c.loaded {
		if _, err := c.loadLocked(); err != nil {
			return Site{}, err
		}
	}
	for _, s := range c.current.Sites {
		if s.ID == id {
			return s, nil
		}
	}
	return Site{}, errors.New("Unbekannte Analyseseite")
}
func (c *CatalogStore) Save(sites []Site, expected string) (CatalogSnapshot, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	next, err := normalizeSites(sites)
	if err != nil {
		return CatalogSnapshot{}, err
	}
	b, err := json.MarshalIndent(catalogFile{Version: 1, Sites: next}, "", "  ")
	if err != nil {
		return CatalogSnapshot{}, err
	}
	if len(b) > MaxCatalogBytes {
		return CatalogSnapshot{}, errors.New("Die Analyseliste ist zu groß")
	}
	if !c.loaded {
		if _, err := c.loadLocked(); err != nil {
			return CatalogSnapshot{}, err
		}
	}
	current, err := readCatalog(c.path)
	if err != nil {
		return CatalogSnapshot{}, err
	}
	if catalogRevision(current) != expected {
		return CatalogSnapshot{}, errors.New("Die Analyseliste wurde außerhalb von AURUM geändert. Bitte AURUM neu starten")
	}
	if err := os.MkdirAll(filepath.Dir(c.path), 0700); err != nil {
		return CatalogSnapshot{}, err
	}
	if current != nil {
		if err := storage.AtomicWrite(c.path+".vorher.json", current); err != nil {
			return CatalogSnapshot{}, fmt.Errorf("Die Analyseliste konnte nicht gesichert werden: %w", err)
		}
	}
	if err := storage.AtomicWrite(c.path, b); err != nil {
		return CatalogSnapshot{}, err
	}
	c.current = CatalogSnapshot{Sites: next, Revision: catalogRevision(b)}
	return c.copyLocked(), nil
}
