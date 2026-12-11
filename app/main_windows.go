//go:build windows

package main

import (
	"crypto/rand"
	"crypto/subtle"
	_ "embed"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"runtime/debug"
	"strings"
	"syscall"
	"unsafe"

	"aurum.local/desktop/internal/analysis"
	"aurum.local/desktop/internal/datahome"
	"aurum.local/desktop/internal/storage"
	webview "github.com/jchv/go-webview2"
	"github.com/jchv/go-webview2/webviewloader"
	"golang.org/x/sys/windows"
)

const Version = "0.1.0-beta.6"
const runtimeDownload = "https://developer.microsoft.com/microsoft-edge/webview2/"

//go:embed ui.html
var applicationHTML string

//go:embed native_bridge.js
var nativeBridgeJS string

var messageBoxW = syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW")

func message(text string, flags uintptr) uintptr {
	title, _ := syscall.UTF16PtrFromString("AURUM Desktop")
	content, _ := syscall.UTF16PtrFromString(text)
	result, _, _ := messageBoxW.Call(0, uintptr(unsafe.Pointer(content)), uintptr(unsafe.Pointer(title)), flags)
	return result
}
func main() {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	base, err := os.UserCacheDir()
	if err != nil {
		message("Der lokale Datenordner konnte nicht ermittelt werden: "+err.Error(), 0x10)
		return
	}
	// Keep the same instance-lock name as old releases. Acquire it before
	// opening or moving data so an older running version cannot race migration.
	lockName, _ := windows.UTF16PtrFromString("Local\\AURUM.Desktop.Journal")
	lock, err := windows.CreateMutex(nil, false, lockName)
	if lock != 0 {
		defer windows.CloseHandle(lock)
	}
	if errors.Is(err, windows.ERROR_ALREADY_EXISTS) {
		message("AURUM ist bereits geöffnet. Bitte nutze das vorhandene Fenster.", 0x40)
		return
	}
	if err != nil {
		message("AURUM konnte den Datenspeicher nicht exklusiv öffnen: "+err.Error(), 0x10)
		return
	}
	home, err := datahome.Resolve(base)
	if err != nil {
		message("Der Datenordner konnte nicht vorbereitet werden:\n\n"+err.Error(), 0x10)
		return
	}
	root := home.Dir
	store, err := storage.New(filepath.Join(root, "Daten"))
	if err != nil {
		message("Der Datenordner konnte nicht geöffnet werden: "+err.Error(), 0x10)
		return
	}
	logFile, err := os.OpenFile(filepath.Join(root, "AURUM.log"), os.O_CREATE|os.O_APPEND|os.O_WRONLY, 0600)
	if err == nil {
		defer logFile.Close()
		log.SetOutput(logFile)
		if err := debug.SetCrashOutput(logFile, debug.CrashOptions{}); err != nil {
			log.Printf("Crash diagnostics unavailable: %v", err)
		}
		log.Printf("AURUM public %s started", Version)
		defer log.Printf("AURUM public %s stopped", Version)
		if home.Migrated {
			log.Print("Application data folder renamed; existing journal and profiles retained")
		}
	}
	installed, err := webviewloader.GetInstalledVersion()
	if err != nil || installed == "" {
		result := message("Für AURUM wird die kostenlose Microsoft Edge WebView2 Runtime benötigt.\n\nJetzt die offizielle Microsoft-Downloadseite öffnen?", 0x24)
		if result == 6 {
			_ = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", runtimeDownload).Start()
		}
		return
	}
	secretBytes := make([]byte, 32)
	if _, err := rand.Read(secretBytes); err != nil {
		message("Die Anwendung konnte nicht initialisiert werden.", 0x10)
		return
	}
	secret := hex.EncodeToString(secretBytes)
	catalog := analysis.NewCatalogStore(filepath.Join(root, "Analysen", "seiten.json"))
	if err := catalog.PreserveLegacyDefaults(filepath.Join(root, "AURUM.log")); err != nil {
		log.Printf("Analysis catalog upgrade: %v", err)
	}
	w := webview.NewWithOptions(webview.WebViewOptions{Debug: false, DataPath: filepath.Join(root, "Browsercache"), AutoFocus: true, WindowOptions: webview.WindowOptions{Title: "AURUM - Dein privates Wettjournal", Width: 1380, Height: 930, Center: true, IconId: applicationIconID}})
	if w == nil {
		message("Das Anwendungsfenster konnte nicht geöffnet werden. Bitte die WebView2 Runtime prüfen. Details: "+filepath.Join(root, "AURUM.log"), 0x10)
		return
	}
	defer w.Destroy()
	w.SetSize(760, 640, webview.HintMin)
	applyWindowIcons(uintptr(w.Window()))
	applyWindowAppearance(uintptr(w.Window()))
	analyses := newAnalysisHost(uintptr(w.Window()), root, catalog, w.Dispatch, w.SetContentHeight, func(state analysisState) {
		encoded, _ := json.Marshal(state)
		w.Dispatch(func() {
			w.Eval("window.dispatchEvent(new CustomEvent('aurum-analysis-state',{detail:" + string(encoded) + "}));")
		})
	})
	w.SetClientResizeHandler(func(_, _ int32) { analyses.Resize() })
	defer analyses.Close()
	uiLanguage := "de"
	err = w.Bind("aurumRPC", func(token, operation, payload, expected string, recoverCorrupt bool) (any, error) {
		if subtle.ConstantTimeCompare([]byte(token), []byte(secret)) != 1 {
			return nil, errors.New("Nicht erlaubter Anwendungszugriff")
		}
		switch operation {
		case "analysis-catalog-load":
			return catalog.Load()
		case "analysis-catalog-save":
			var request struct {
				Sites     []analysis.Site `json:"sites"`
				Expected  string          `json:"expected"`
				RequestID string          `json:"requestId"`
			}
			if len(payload) > analysis.MaxCatalogBytes {
				return nil, errors.New("Die Analyseliste ist zu groß")
			}
			if err := json.Unmarshal([]byte(payload), &request); err != nil {
				return nil, err
			}
			if len(request.RequestID) < 1 || len(request.RequestID) > 64 {
				return nil, errors.New("Ungültiger Webseitenauftrag")
			}
			// Updating a destination/removing a bookmark can close a controller.
			// Persist and reconcile outside WebMessageReceived, as with tab close.
			w.Dispatch(func() {
				before, saveErr := catalog.Current()
				var snapshot analysis.CatalogSnapshot
				if saveErr == nil {
					snapshot, saveErr = catalog.Save(request.Sites, request.Expected)
				}
				if saveErr == nil {
					snapshot.Invalidated = analyses.CatalogChanged(before.Sites, snapshot.Sites)
				}
				result := struct {
					RequestID string                   `json:"requestId"`
					Result    analysis.CatalogSnapshot `json:"result"`
					Error     string                   `json:"error"`
				}{RequestID: request.RequestID, Result: snapshot}
				if saveErr != nil {
					result.Error = saveErr.Error()
				}
				encoded, _ := json.Marshal(result)
				w.Eval("window.dispatchEvent(new CustomEvent('aurum-analysis-catalog-result',{detail:" + string(encoded) + "}));")
			})
			return true, nil
		case "analysis-open":
			var request struct {
				Site      string        `json:"site"`
				Rect      analysis.Rect `json:"rect"`
				RequestID string        `json:"requestId"`
				Fresh     bool          `json:"fresh"`
			}
			if err := analysisPayload(payload, &request); err != nil {
				return nil, err
			}
			if len(request.RequestID) < 1 || len(request.RequestID) > 64 {
				return nil, errors.New("Ungültiger Webseitenauftrag")
			}
			if _, err := catalog.Find(request.Site); err != nil {
				return nil, err
			}
			// WebView2 forbids nested message pumps inside its event callbacks.
			// Bind runs in WebMessageReceived: create the controller only after that
			// callback has returned, then complete the trusted request by ID.
			w.Dispatch(func() {
				state, openErr := analyses.Open(request.Site, request.Rect, request.Fresh)
				result := struct {
					RequestID string        `json:"requestId"`
					Result    analysisState `json:"result"`
					Error     string        `json:"error"`
				}{RequestID: request.RequestID, Result: state}
				if openErr != nil {
					result.Error = openErr.Error()
				}
				encoded, _ := json.Marshal(result)
				w.Eval("window.dispatchEvent(new CustomEvent('aurum-analysis-open-result',{detail:" + string(encoded) + "}));")
			})
			return true, nil
		case "analysis-layout":
			var rect analysis.Rect
			if err := analysisPayload(payload, &rect); err != nil {
				return nil, err
			}
			return analyses.Resume(rect)
		case "analysis-hide":
			analyses.Hide()
			return true, nil
		case "analysis-close":
			var request struct {
				Site      string `json:"site"`
				RequestID string `json:"requestId"`
			}
			if err := analysisPayload(payload, &request); err != nil {
				return nil, err
			}
			if len(request.RequestID) < 1 || len(request.RequestID) > 64 {
				return nil, errors.New("Ungültiger Webseitenauftrag")
			}
			err := analysis.ScheduleClose(request.Site, w.Dispatch, analyses.CloseTab, func(closeErr error) {
				result := struct {
					RequestID string `json:"requestId"`
					Result    bool   `json:"result"`
					Error     string `json:"error"`
				}{RequestID: request.RequestID, Result: closeErr == nil}
				if closeErr != nil {
					result.Error = closeErr.Error()
				}
				encoded, _ := json.Marshal(result)
				w.Eval("window.dispatchEvent(new CustomEvent('aurum-analysis-close-result',{detail:" + string(encoded) + "}));")
			}, catalog.Find)
			return true, err
		case "analysis-command":
			var command string
			if err := analysisPayload(payload, &command); err != nil {
				return nil, err
			}
			return analyses.Command(command)
		case "analysis-site-external":
			var id string
			if err := analysisPayload(payload, &id); err != nil {
				return nil, err
			}
			site, err := catalog.Find(id)
			if err != nil {
				return nil, err
			}
			return true, openAnalysisURL(uintptr(w.Window()), site.URL)
		case "language":
			if payload != "de" && payload != "en" {
				return nil, errors.New("Invalid language")
			}
			uiLanguage = payload
			title := "AURUM - Dein privates Wettjournal"
			if payload == "en" {
				title = "AURUM - Your private betting journal"
			}
			w.SetTitle(title)
			return true, nil
		case "clipboard-read":
			return readClipboard(uintptr(w.Window()))
		case "clipboard-write":
			if len(payload) > clipboardLimit {
				return nil, errors.New("Der Text ist zu groß oder enthält ungültige Zeichen.")
			}
			return true, writeClipboard(uintptr(w.Window()), payload)
		case "load":
			return store.Load()
		case "save":
			return store.Save(payload, expected, recoverCorrupt)
		case "noteBackup":
			return store.NoteBackup()
		case "folder":
			return true, exec.Command("explorer.exe", store.Dir).Start()
		case "export":
			var file struct {
				Name   string `json:"name"`
				Base64 string `json:"base64"`
			}
			if len(payload) > 90*1024*1024 {
				return nil, errors.New("Export ist zu groß")
			}
			if err := json.Unmarshal([]byte(payload), &file); err != nil {
				return nil, err
			}
			name := filepath.Base(file.Name)
			extension := strings.ToLower(filepath.Ext(name))
			if extension != ".json" && extension != ".csv" && extension != ".png" && extension != ".pdf" {
				return nil, errors.New("Nicht unterstütztes Exportformat")
			}
			data, err := base64.StdEncoding.DecodeString(file.Base64)
			if err != nil {
				return nil, err
			}
			if len(data) > 64*1024*1024 {
				return nil, errors.New("Export ist zu groß")
			}
			destination, cancelled, err := saveDialog(uintptr(w.Window()), name, extension, uiLanguage)
			if err != nil {
				return nil, err
			}
			if cancelled {
				return map[string]any{"saved": false}, nil
			}
			relative, err := filepath.Rel(root, destination)
			if err == nil && relative != ".." && !strings.HasPrefix(relative, ".."+string(os.PathSeparator)) {
				return nil, errors.New("Bitte Exporte außerhalb des internen AURUM-Datenordners speichern")
			}
			if err := storage.AtomicWrite(destination, data); err != nil {
				return nil, fmt.Errorf("Datei konnte nicht gespeichert werden: %w", err)
			}
			return map[string]any{"saved": true, "path": destination}, nil
		default:
			return nil, errors.New("Unbekannte Anwendungsfunktion")
		}
	})
	if err != nil {
		message("Die Datenschnittstelle konnte nicht eingerichtet werden: "+err.Error(), 0x10)
		return
	}
	// The secret exists only in this embedded document. Other pages can never
	// call native filesystem functions merely by navigating inside the WebView.
	tokenJSON, _ := json.Marshal(secret)
	bootstrap := strings.Replace(nativeBridgeJS, "/*__SESSION_TOKEN__*/\"\"", string(tokenJSON), 1)
	html := strings.Replace(applicationHTML, "/*__NATIVE_BOOTSTRAP__*/", bootstrap, 1)
	w.SetHtml(html)
	w.Run()
}
