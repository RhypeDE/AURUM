//go:build windows

package main

import (
	"log"
	"unsafe"

	"golang.org/x/sys/windows"
)

// rsrc embeds the manifest as resource 1, then the first icon group as 2.
const applicationIconID = 2

func applyWindowIcons(hwnd uintptr) {
	var module windows.Handle
	if err := windows.GetModuleHandleEx(0, nil, &module); err != nil {
		log.Printf("Window icon module unavailable: %v", err)
		return
	}
	user32 := windows.NewLazySystemDLL("user32.dll")
	load := user32.NewProc("LoadImageW")
	send := user32.NewProc("SendMessageW")
	metrics := user32.NewProc("GetSystemMetrics")
	dpiForWindow := user32.NewProc("GetDpiForWindow")
	metricsForDPI := user32.NewProc("GetSystemMetricsForDpi")
	var dpi uintptr
	if dpiForWindow.Find() == nil && metricsForDPI.Find() == nil {
		dpi, _, _ = dpiForWindow.Call(hwnd)
	}
	size := func(index uintptr) uintptr {
		if dpi != 0 {
			value, _, _ := metricsForDPI.Call(index, dpi)
			if value != 0 {
				return value
			}
		}
		value, _, _ := metrics.Call(index)
		return value
	}
	// Give Windows separate small/title-bar and large/task-switcher images.
	for _, icon := range []struct{ kind, width, height uintptr }{{0, 49, 50}, {1, 11, 12}} {
		width, height := size(icon.width), size(icon.height)
		handle, _, err := load.Call(uintptr(module), applicationIconID, 1, width, height, 0x8000) // IMAGE_ICON, LR_SHARED
		if handle == 0 {
			log.Printf("Optional window icon unavailable: %v", err)
			continue
		}
		send.Call(hwnd, 0x0080, icon.kind, handle) // WM_SETICON; shared handles live with the module.
	}
}

// Keep the native frame: dragging, resizing, Snap and system buttons continue
// to work. Unsupported DWM attributes are cosmetic and never block startup.
func applyWindowAppearance(hwnd uintptr) {
	user32 := windows.NewLazySystemDLL("user32.dll")
	spi := user32.NewProc("SystemParametersInfoW")
	var contrast struct {
		Size   uint32
		Flags  uint32
		Scheme *uint16
	}
	contrast.Size = uint32(unsafe.Sizeof(contrast))
	if spi.Find() == nil {
		ok, _, _ := spi.Call(0x0042, uintptr(contrast.Size), uintptr(unsafe.Pointer(&contrast)), 0)
		if ok != 0 && contrast.Flags&1 != 0 {
			return // Respect Windows high contrast instead of forcing our palette.
		}
	}
	set := windows.NewLazySystemDLL("dwmapi.dll").NewProc("DwmSetWindowAttribute")
	if err := set.Find(); err != nil {
		log.Printf("Window appearance unavailable: %v", err)
		return
	}
	color := func(r, g, b uint32) uint32 { return r | g<<8 | b<<16 }
	attributes := []struct{ name, value uint32 }{
		{20, 1},                       // DWMWA_USE_IMMERSIVE_DARK_MODE
		{33, 2},                       // DWMWA_WINDOW_CORNER_PREFERENCE: ROUND
		{35, color(0x10, 0x12, 0x16)}, // DWMWA_CAPTION_COLOR
		{36, color(0xed, 0xef, 0xf3)}, // DWMWA_TEXT_COLOR
	}
	for _, attribute := range attributes {
		value := attribute.value
		hr, _, _ := set.Call(hwnd, uintptr(attribute.name), uintptr(unsafe.Pointer(&value)), unsafe.Sizeof(value))
		if int32(hr) < 0 {
			log.Printf("Optional window appearance attribute %d unsupported: HRESULT 0x%08x", attribute.name, uint32(hr))
		}
	}
}
