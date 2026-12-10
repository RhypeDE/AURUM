//go:build windows

package main

import (
	"fmt"
	"golang.org/x/sys/windows"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

// OPENFILENAMEW; Go's native Windows alignment matches the Win32 structure.
type openFileName struct {
	Size            uint32
	Owner           uintptr
	Instance        uintptr
	Filter          *uint16
	CustomFilter    *uint16
	MaxCustomFilter uint32
	FilterIndex     uint32
	File            *uint16
	MaxFile         uint32
	FileTitle       *uint16
	MaxFileTitle    uint32
	InitialDir      *uint16
	Title           *uint16
	Flags           uint32
	FileOffset      uint16
	FileExtension   uint16
	DefaultExt      *uint16
	CustomData      uintptr
	Hook            uintptr
	Template        *uint16
	Reserved        unsafe.Pointer
	ReservedValue   uint32
	FlagsEx         uint32
}

var getSaveFileNameW = syscall.NewLazyDLL("comdlg32.dll").NewProc("GetSaveFileNameW")
var commDlgExtendedError = syscall.NewLazyDLL("comdlg32.dll").NewProc("CommDlgExtendedError")

func saveDialog(owner uintptr, name, extension, language string) (string, bool, error) {
	buffer := make([]uint16, 32768)
	copy(buffer, syscall.StringToUTF16(name))
	// A filter contains embedded NULs, so encode it without UTF16PtrFromString.
	filter := syscall.StringToUTF16("AURUM " + strings.ToUpper(strings.TrimPrefix(extension, ".")) + " (*" + extension + ")")
	filter = append(filter, syscall.StringToUTF16("*"+extension)...)
	filter = append(filter, 0)
	titleText := "AURUM — Datei speichern"
	if language == "en" {
		titleText = "AURUM — Save file"
	}
	title, _ := syscall.UTF16PtrFromString(titleText)
	ext, _ := syscall.UTF16PtrFromString(strings.TrimPrefix(extension, "."))
	initial, _ := windows.KnownFolderPath(windows.FOLDERID_Downloads, 0)
	directory, _ := syscall.UTF16PtrFromString(initial)
	options := openFileName{Owner: owner, Filter: &filter[0], FilterIndex: 1, File: &buffer[0], MaxFile: uint32(len(buffer)), Title: title, DefaultExt: ext, InitialDir: directory, Flags: 0x2 | 0x8 | 0x800 | 0x80000}
	options.Size = uint32(unsafe.Sizeof(options))
	result, _, _ := getSaveFileNameW.Call(uintptr(unsafe.Pointer(&options)))
	if result == 0 {
		code, _, _ := commDlgExtendedError.Call()
		if code != 0 {
			return "", false, fmt.Errorf("Speicherdialog konnte nicht geöffnet werden (0x%x)", code)
		}
		return "", true, nil
	}
	destination := syscall.UTF16ToString(buffer)
	if filepath.Ext(destination) == "" {
		destination += extension
	}
	return destination, false, nil
}
