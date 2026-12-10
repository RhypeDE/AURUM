// Package analysis contains the approved shortcuts and browser input policy.
// It never reads or writes the journal.
package analysis

import (
	_ "embed"
	"encoding/json"
	"errors"
	"net"
	"net/url"
	"strings"
)

//go:embed sites.json
var catalogJSON []byte

type Site struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Mark        string `json:"mark"`
	URL         string `json:"url"`
	Description string `json:"description"`
}

func Sites() []Site { var sites []Site; _ = json.Unmarshal(catalogJSON, &sites); return sites }
func Find(id string) (Site, error) {
	for _, s := range Sites() {
		if s.ID == id {
			return s, nil
		}
	}
	return Site{}, errors.New("Unbekannte Analyseseite")
}

// Only normal web URLs may reach the embedded browser or ShellExecuteW.
// Local files, executable/custom schemes, credentials and local services do not.
func SafeURL(raw string) bool {
	if len(raw) == 0 || len(raw) > 8192 || strings.ContainsAny(raw, "\x00\r\n\t\\") {
		return false
	}
	u, err := url.Parse(raw)
	if err != nil || u.Opaque != "" || u.User != nil || (u.Scheme != "https" && u.Scheme != "http") || u.Hostname() == "" {
		return false
	}
	host := strings.ToLower(strings.TrimSuffix(u.Hostname(), "."))
	if host == "localhost" || host == "localhost.localdomain" || strings.HasSuffix(host, ".localhost") || strings.HasSuffix(host, ".local") || strings.HasSuffix(host, ".internal") || !strings.Contains(host, ".") {
		return false
	}
	if ip := net.ParseIP(host); ip != nil && (ip.IsLoopback() || ip.IsPrivate() || ip.IsUnspecified() || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsMulticast()) {
		return false
	}
	// Chromium accepts non-canonical numeric IPv4 forms; do not allow them to
	// reinterpret an apparently public hostname as a local/private address.
	if net.ParseIP(host) == nil {
		numeric := true
		for _, part := range strings.Split(host, ".") {
			if part == "" {
				return false
			}
			if strings.HasPrefix(part, "0x") {
				continue
			}
			for _, r := range part {
				if r < '0' || r > '9' {
					numeric = false
				}
			}
		}
		if numeric {
			return false
		}
	}
	return true
}

type Rect struct {
	X      int32 `json:"x"`
	Y      int32 `json:"y"`
	Width  int32 `json:"width"`
	Height int32 `json:"height"`
}

func Clamp(r Rect, clientWidth, clientHeight, minTop int32) (Rect, error) {
	if clientWidth <= 0 || clientHeight <= 0 || r.X < 0 || r.Y < minTop || r.Width < 1 || r.Height < 1 || r.X >= clientWidth || r.Y >= clientHeight {
		return Rect{}, errors.New("Die Webseitenfläche ist noch nicht sichtbar")
	}
	if r.Width > clientWidth-r.X {
		r.Width = clientWidth - r.X
	}
	if r.Height > clientHeight-r.Y {
		r.Height = clientHeight - r.Y
	}
	return r, nil
}

// FillViewport covers the entire native client below the toolbar, leaving no
// unpainted side/bottom gutters after the trusted renderer becomes a top strip.
// Native dimensions also avoid rounding seams and clipped-renderer feedback.
func FillViewport(r Rect, clientWidth, clientHeight, minTop int32) (Rect, error) {
	bounded, err := Clamp(r, clientWidth, clientHeight, minTop)
	if err != nil {
		return Rect{}, err
	}
	bounded.X = 0
	bounded.Width = clientWidth
	bounded.Height = clientHeight - bounded.Y
	return bounded, nil
}
