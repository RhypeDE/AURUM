// Package storage owns the version-independent journal and automatic backups.
package storage

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math/big"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

const MaxBytes = 32 * 1024 * 1024
const MaxBets = 50000
const MaxLegs = 20

type Snapshot struct {
	Data     string `json:"data"`
	Recovery string `json:"recovery"`
	Revision string `json:"revision"`
	Folder   string `json:"folder"`
	File     string `json:"file"`
	BackupAt string `json:"backupAt"`
	Error    string `json:"error,omitempty"`
}
type Store struct {
	Dir string
	mu  sync.Mutex
}

func New(dir string) (*Store, error) {
	if err := os.MkdirAll(filepath.Join(dir, "Backups"), 0700); err != nil {
		return nil, err
	}
	return &Store{Dir: dir}, nil
}
func (s *Store) File() string { return filepath.Join(s.Dir, "journal.json") }
func revision(data []byte) string {
	if len(data) == 0 {
		return ""
	}
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}
func readBounded(path string) ([]byte, error) {
	f, err := os.Open(path)
	if errors.Is(err, os.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	defer f.Close()
	data, err := io.ReadAll(io.LimitReader(f, MaxBytes+1))
	if err != nil {
		return nil, err
	}
	if len(data) > MaxBytes {
		return nil, errors.New("Datendatei ist größer als 32 MB")
	}
	return data, nil
}
func (s *Store) snapshot() (Snapshot, error) {
	data, err := readBounded(s.File())
	if err != nil {
		return Snapshot{}, err
	}
	result := Snapshot{Data: string(data), Revision: revision(data), Folder: s.Dir, File: s.File()}
	if data != nil {
		if err := Validate(data); err != nil {
			result.Error = "Die Datendatei ist nicht lesbar: " + err.Error()
			result.Data = ""
		}
	}
	backup, _ := readBounded(filepath.Join(s.Dir, "Backups", "vorher.json"))
	if len(backup) > 0 && Validate(backup) == nil {
		result.Recovery = string(backup)
	}
	if data == nil && result.Recovery != "" {
		result.Error = "Die Datendatei fehlt, aber eine Sicherung ist vorhanden. Bitte den vorigen Stand ausdrücklich wiederherstellen."
	}
	meta, _ := os.ReadFile(filepath.Join(s.Dir, "sicherung-datum.txt"))
	if _, err := time.Parse(time.RFC3339, string(meta)); err == nil {
		result.BackupAt = string(meta)
	}
	return result, nil
}
func (s *Store) Load() (Snapshot, error) { s.mu.Lock(); defer s.mu.Unlock(); return s.snapshot() }
func (s *Store) Save(data string, expected string, recoverCorrupt bool) (Snapshot, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if err := Validate([]byte(data)); err != nil {
		return Snapshot{}, err
	}
	current, err := readBounded(s.File())
	if err != nil {
		return Snapshot{}, err
	}
	if revision(current) != expected {
		return Snapshot{}, errors.New("Die Datendatei wurde außerhalb dieses Fensters geändert. Bitte AURUM neu öffnen, bevor du weiter speicherst.")
	}
	now := time.Now()
	backups := filepath.Join(s.Dir, "Backups")
	if current == nil && !recoverCorrupt {
		if backup, _ := readBounded(filepath.Join(backups, "vorher.json")); len(backup) > 0 {
			return Snapshot{}, errors.New("Die Datendatei fehlt. Bitte zuerst die vorhandene Sicherung wiederherstellen.")
		}
	}
	if current != nil {
		if err := Validate(current); err != nil {
			if !recoverCorrupt {
				return Snapshot{}, errors.New("Die bisherige Datendatei ist beschädigt. Bitte eine Sicherung ausdrücklich wiederherstellen.")
			}
			if err := AtomicWrite(filepath.Join(backups, "beschaedigt-"+now.Format("20060102-150405.000000000")+".json"), current); err != nil {
				return Snapshot{}, err
			}
		} else {
			var before, after struct {
				Version int `json:"version"`
			}
			_ = json.Unmarshal(current, &before)
			_ = json.Unmarshal([]byte(data), &after)
			if before.Version >= 1 && before.Version < after.Version && after.Version <= 5 {
				if err := AtomicWrite(filepath.Join(backups, fmt.Sprintf("migration-v%d-", before.Version)+now.Format("20060102-150405.000000000")+".json"), current); err != nil {
					return Snapshot{}, fmt.Errorf("Sicherung vor Formatumstellung fehlgeschlagen: %w", err)
				}
			}
			if err := AtomicWrite(filepath.Join(backups, "vorher.json"), current); err != nil {
				return Snapshot{}, fmt.Errorf("Rettungskopie konnte nicht angelegt werden: %w", err)
			}
			if err := AtomicWrite(filepath.Join(backups, "stand-"+now.Format("20060102-150405.000000000")+".json"), current); err != nil {
				return Snapshot{}, err
			}
			day := filepath.Join(backups, "tag-"+now.Format("2006-01-02")+".json")
			if _, err := os.Stat(day); errors.Is(err, os.ErrNotExist) {
				if err := AtomicWrite(day, current); err != nil {
					return Snapshot{}, err
				}
			}
		}
	}
	if err := AtomicWrite(s.File(), []byte(data)); err != nil {
		return Snapshot{}, fmt.Errorf("Wetten konnten nicht gespeichert werden: %w", err)
	}
	// Cleanup never determines the success of a journal write.
	prune(backups, "stand-", 30)
	prune(backups, "tag-", 30)
	return s.snapshot()
}
func (s *Store) NoteBackup() (string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	stamp := time.Now().Format(time.RFC3339)
	return stamp, AtomicWrite(filepath.Join(s.Dir, "sicherung-datum.txt"), []byte(stamp))
}
func prune(dir, prefix string, keep int) {
	files, _ := filepath.Glob(filepath.Join(dir, prefix+"*.json"))
	sort.Strings(files)
	for len(files) > keep {
		_ = os.Remove(files[0])
		files = files[1:]
	}
}

// AtomicWrite flushes a new file before replacing the old path. It never removes
// the previous file as a fallback if replacement fails.
func AtomicWrite(path string, data []byte) error {
	f, err := os.CreateTemp(filepath.Dir(path), ".aurum-write-*")
	if err != nil {
		return err
	}
	temporary := f.Name()
	defer os.Remove(temporary)
	if err = f.Chmod(0600); err == nil {
		_, err = f.Write(data)
	}
	if err == nil {
		err = f.Sync()
	}
	closeErr := f.Close()
	if err != nil {
		return err
	}
	if closeErr != nil {
		return closeErr
	}
	return replaceFile(temporary, path)
}

var idPattern = regexp.MustCompile(`^[a-zA-Z0-9_-]{1,100}$`)
var oddsPattern = regexp.MustCompile(`^\d+(?:\.\d{1,4})?$`)
var linePattern = regexp.MustCompile(`^[+-]?\d+(?:\.\d{1,3})?$`)

type leg struct {
	EventType string          `json:"eventType,omitempty"`
	HomeTeam  string          `json:"homeTeam,omitempty"`
	AwayTeam  string          `json:"awayTeam,omitempty"`
	ID        string          `json:"id"`
	Event     string          `json:"event"`
	Selection string          `json:"selection"`
	Sport     string          `json:"sport"`
	Status    string          `json:"status"`
	Odds      string          `json:"odds"`
	Market    string          `json:"market"`
	Side      string          `json:"side"`
	Line      string          `json:"line"`
	Type      string          `json:"type"`
	Legs      json.RawMessage `json:"legs"`
}
type bet struct {
	EventType      string `json:"eventType,omitempty"`
	HomeTeam       string `json:"homeTeam,omitempty"`
	AwayTeam       string `json:"awayTeam,omitempty"`
	Type           string `json:"type"`
	Legs           []leg  `json:"legs"`
	OddsMode       string `json:"oddsMode"`
	OddsPrecision  *int   `json:"oddsPrecision"`
	ManualOdds     string `json:"manualOdds"`
	SettlementMode string `json:"settlementMode"`
	ID             string `json:"id"`
	Date           string `json:"date"`
	Event          string `json:"event"`
	Selection      string `json:"selection"`
	Sport          string `json:"sport"`
	Status         string `json:"status"`
	Stake          int64  `json:"stakeCents"`
	Odds           string `json:"odds"`
	Market         string `json:"market"`
	Side           string `json:"side"`
	Line           string `json:"line"`
	Manual         *int64 `json:"profitOverrideCents"`
	Bookmaker      string `json:"bookmaker"`
	Notes          string `json:"notes"`
}

func Validate(data []byte) error {
	if len(data) > MaxBytes {
		return errors.New("Maximal 32 MB pro Journal")
	}
	var document struct {
		App          string          `json:"app"`
		Version      int             `json:"version"`
		Bets         []bet           `json:"bets"`
		Currency     string          `json:"currency"`
		StakePresets json.RawMessage `json:"stakePresetsCents"`
	}
	if err := json.Unmarshal(data, &document); err != nil {
		return fmt.Errorf("Ungültiges JSON: %w", err)
	}
	if document.App != "AURUM" || (document.Version < 1 || document.Version > 5) || document.Bets == nil {
		return errors.New("Unbekanntes Datenformat. Diese Version unterstützt AURUM-Datenformat 1 bis 5; vorhandene Daten werden nicht überschrieben.")
	}
	if document.Version >= 4 {
		switch document.Currency {
		case "EUR", "USD", "GBP", "CHF", "CAD", "AUD", "PLN", "SEK", "NOK", "DKK":
		default:
			return errors.New("Ungültige Journalwährung")
		}
	} else if document.Currency != "" && document.Currency != "EUR" {
		return errors.New("Andere Journalwährungen benötigen Datenformat 4")
	}
	if document.StakePresets != nil {
		var values []int64
		if json.Unmarshal(document.StakePresets, &values) != nil || values == nil || len(values) > 12 {
			return errors.New("Ungültige Einsatzfavoriten in der Sicherung.")
		}
		seen := map[int64]bool{}
		for _, value := range values {
			if value < 1 || value > 100000000 || seen[value] {
				return errors.New("Ungültige Einsatzfavoriten in der Sicherung.")
			}
			seen[value] = true
		}
	}
	if len(document.Bets) > MaxBets {
		return errors.New("Maximal 50.000 Wetten pro Journal")
	}
	ids := map[string]bool{}
	for _, b := range document.Bets {

		if !idPattern.MatchString(b.ID) || ids[b.ID] {
			return errors.New("Ungültige oder doppelte Wett-ID")
		}
		ids[b.ID] = true
		if b.Type != "" && b.Type != "single" && b.Type != "combo" {
			return errors.New("Unbekannter Wettschein-Typ")
		}
		if document.Version == 1 && (b.Type == "combo" || b.Legs != nil) {
			return errors.New("Kombis benötigen Datenformat 2")
		}
		if err := validateRecord(b); err != nil {
			return err
		}
		if b.Type == "combo" {
			if document.Version < 5 && b.OddsPrecision != nil && *b.OddsPrecision == 2 {
				return errors.New("Diese Kombi-Berechnung benötigt Datenformat 5")
			}
			if err := validateCombo(b); err != nil {
				return err
			}
		} else if b.Legs != nil || b.OddsMode != "" || b.ManualOdds != "" || b.SettlementMode != "" || b.OddsPrecision != nil {
			return errors.New("Einzelwette enthält unbekannte Kombi-Daten")
		}
	}
	return nil
}

func validateRecord(b bet) error {
	switch b.EventType {
	case "":
		if b.HomeTeam != "" || b.AwayTeam != "" {
			return errors.New("Mannschaften benötigen einen Wettbezug")
		}
	case "player":
		if b.Type == "combo" || b.HomeTeam != "" || b.AwayTeam != "" {
			return errors.New("Ungültige Spielerwette")
		}
	case "match":
		if b.Type == "combo" || strings.TrimSpace(b.HomeTeam) == "" || strings.TrimSpace(b.AwayTeam) == "" || b.HomeTeam != strings.TrimSpace(b.HomeTeam) || b.AwayTeam != strings.TrimSpace(b.AwayTeam) || len([]rune(b.HomeTeam)) > 176 || len([]rune(b.AwayTeam)) > 176 || b.Event != b.HomeTeam+" - "+b.AwayTeam {
			return errors.New("Ungültige Heim-/Auswärtsmannschaft")
		}
	default:
		return errors.New("Unbekannter Wettbezug")
	}

	date, err := time.Parse("2006-01-02", b.Date)
	if err != nil || date.Year() < 1900 || date.Year() > 2200 {
		return errors.New("Ungültiges Wett-Datum")
	}

	if len([]rune(b.Event)) < 1 || len([]rune(b.Event)) > 180 || len([]rune(b.Selection)) < 1 || len([]rune(b.Selection)) > 180 {
		return errors.New("Ungültige Wett-Beschreibung")
	}
	switch b.Sport {
	case "Fußball", "Basketball", "Handball", "Eishockey", "Tennis", "E-Sport", "NBA", "Kombi", "Sonstiges":
	default:
		return errors.New("Unbekannte Sportart")
	}
	switch b.Status {
	case "won", "lost", "pending", "void":
	default:
		return errors.New("Ungültiger Wettstatus")
	}
	if b.Stake < 1 || b.Stake > 100000000 {
		return errors.New("Ungültiger Einsatz")
	}
	odds, err := strconv.ParseFloat(b.Odds, 64)
	if err != nil || !oddsPattern.MatchString(b.Odds) || odds < 1 || odds > 1000 {
		return errors.New("Ungültige Quote")
	}
	if len([]rune(b.Market)) > 80 || len([]rune(b.Bookmaker)) > 80 || len([]rune(b.Notes)) > 2000 {
		return errors.New("Wett-Details sind zu lang")
	}
	if b.Side != "" && b.Side != "none" && b.Side != "over" && b.Side != "under" {
		return errors.New("Ungültige Richtung")
	}
	if b.Side == "over" || b.Side == "under" {
		if b.Market == "" || b.Line == "" {
			return errors.New("Über/Unter benötigt Markt und Linie")
		}
	}
	if b.Line != "" {
		v, err := strconv.ParseFloat(b.Line, 64)
		if err != nil || !linePattern.MatchString(b.Line) || v < -100000 || v > 100000 {
			return errors.New("Ungültige Linie")
		}
	}
	if b.Manual != nil {
		if b.Status != "won" && b.Status != "lost" {
			return errors.New("Manueller Profit benötigt eine entschiedene Wette")
		}
		if *b.Manual < -100000000000 || *b.Manual > 100000000000 {
			return errors.New("Ungültiger manueller Profit")
		}
	}
	return nil
}

// oddsUnits converts an already bounded decimal quote to exact 1/10000 units.
func oddsUnits(text string) (int64, error) {
	if !oddsPattern.MatchString(text) {
		return 0, errors.New("Ungültige Quote")
	}
	parts := strings.SplitN(text, ".", 2)
	whole, err := strconv.ParseInt(parts[0], 10, 64)
	if err != nil || whole > 1000 {
		return 0, errors.New("Ungültige Quote")
	}
	fraction := ""
	if len(parts) == 2 {
		fraction = parts[1]
	}
	fraction += strings.Repeat("0", 4-len(fraction))
	f, err := strconv.ParseInt(fraction, 10, 64)
	if err != nil {
		return 0, err
	}
	value := whole*10000 + f
	if value < 10000 || value > 10000000 {
		return 0, errors.New("Ungültige Quote")
	}
	return value, nil
}
func validateCombo(b bet) error {
	precision := 4
	if b.OddsPrecision != nil {
		precision = *b.OddsPrecision
	}
	if precision != 2 && precision != 4 {
		return errors.New("Ungültige Genauigkeit der Kombi-Quote")
	}
	if len(b.Legs) < 2 || len(b.Legs) > MaxLegs {
		return errors.New("Eine Kombi benötigt 2 bis 20 Tipps")
	}
	if b.Sport != "Kombi" || b.Market != "Kombi" || b.Side != "none" || b.Line != "" {
		return errors.New("Ungültige Kombi-Metadaten")
	}
	if b.OddsMode != "auto" && b.OddsMode != "manual" {
		return errors.New("Ungültiger Kombi-Quotenmodus")
	}
	if b.SettlementMode != "auto" && b.SettlementMode != "cashout" {
		return errors.New("Ungültige Kombi-Abrechnung")
	}
	var manual int64
	if b.OddsMode == "manual" {
		var err error
		manual, err = oddsUnits(b.ManualOdds)
		if err != nil {
			return err
		}
	} else if b.ManualOdds != "" {
		return errors.New("Automatische Quote enthält manuelle Quote")
	}
	seen := map[string]bool{}
	active, pending := 0, 0
	lost := false
	numerator, denominator := big.NewInt(1), big.NewInt(1)
	for _, l := range b.Legs {
		if !idPattern.MatchString(l.ID) || seen[l.ID] {
			return errors.New("Ungültige oder doppelte Tipp-ID")
		}
		seen[l.ID] = true
		if l.Sport == "Kombi" || (l.Type != "" && l.Type != "single") || l.Legs != nil {
			return errors.New("Verschachtelte Kombi ist nicht erlaubt")
		}
		validMarket := l.Market == "Sieger" || l.Market == "Handicap"
		if l.Sport == "NBA" || l.Sport == "Basketball" {
			validMarket = validMarket || l.Market == "Gesamtpunkte" || l.Market == "Punkte" || l.Market == "Rebounds" || l.Market == "Assists" || l.Market == "PRA"
		} else if l.Sport == "Tennis" {
			validMarket = validMarket || l.Market == "Gesamtspiele"
		} else if l.Sport == "E-Sport" {
			validMarket = validMarket || l.Market == "Gesamtrunden"
		} else if l.Sport == "Sonstiges" {
			validMarket = validMarket || l.Market == "Gesamtpunkte" || l.Market == "Gesamttore"
		} else {
			validMarket = validMarket || l.Market == "Gesamttore"
		}
		straight := l.Market == "Sieger" || l.Market == "Handicap"
		if !validMarket || (l.Market != "Sieger" && l.Line == "") || (straight && l.Side != "none") || (!straight && l.Side != "over" && l.Side != "under") {
			return errors.New("Ungültiger Tipp-Markt, Linie oder Richtung")
		}
		if err := validateRecord(bet{EventType: l.EventType, HomeTeam: l.HomeTeam, AwayTeam: l.AwayTeam, ID: l.ID, Date: b.Date, Event: l.Event, Selection: l.Selection, Sport: l.Sport, Status: l.Status, Odds: l.Odds, Market: l.Market, Side: l.Side, Line: l.Line, Stake: 1}); err != nil {
			return err
		}
		if l.Status == "lost" {
			lost = true
		}
		if l.Status == "pending" {
			pending++
		}
		if l.Status != "void" {
			units, err := oddsUnits(l.Odds)
			if err != nil {
				return err
			}
			numerator.Mul(numerator, big.NewInt(units))
			if active > 0 {
				denominator.Mul(denominator, big.NewInt(10000))
			}
			active++
		}
	}
	status := "won"
	if lost {
		status = "lost"
	} else if active == 0 {
		status = "void"
	} else if pending > 0 {
		status = "pending"
	}
	if b.SettlementMode == "auto" {
		if b.Status != status || b.Manual != nil {
			return errors.New("Kombi-Ergebnis passt nicht zu ihren Tipps")
		}
	} else if (b.Status != "won" && b.Status != "lost") || b.Manual == nil {
		return errors.New("Cashout benötigt W/L und Nettoprofit")
	}
	expected := int64(10000)
	if active > 0 {
		if b.OddsMode == "manual" {
			expected = manual
		} else {
			q, r := new(big.Int), new(big.Int)
			factor := int64(1)
			if precision == 2 {
				factor = 100
				denominator.Mul(denominator, big.NewInt(factor))
			}
			q.QuoRem(numerator, denominator, r)
			if new(big.Int).Mul(r, big.NewInt(2)).Cmp(denominator) >= 0 {
				q.Add(q, big.NewInt(1))
			}
			if !q.IsInt64() || q.Int64() > 10000000/factor {
				return errors.New("Kombi-Gesamtquote überschreitet 1.000,00")
			}
			expected = q.Int64() * factor
		}
	}
	actual, err := oddsUnits(b.Odds)
	if err != nil {
		return err
	}
	if actual != expected {
		return errors.New("Kombi-Quote passt nicht zu ihren Tipps")
	}
	return nil
}
