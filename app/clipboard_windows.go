//go:build windows

package main

import (
	"errors"
	"golang.org/x/sys/windows"
	"runtime"
	"syscall"
	"unsafe"
)

const clipboardLimit = 2 * 1024 * 1024

var clipboardUser = windows.NewLazySystemDLL("user32.dll")
var clipboardKernel = windows.NewLazySystemDLL("kernel32.dll")
var clipboardMemory = windows.NewLazySystemDLL("ntdll.dll").NewProc("RtlMoveMemory")

// Clipboard access is exposed only through the trusted journal RPC and is
// requested by explicit Copy/Cut/Paste commands, never on hover or menu open.
func readClipboard(owner uintptr) (string, error) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	ok, _, _ := clipboardUser.NewProc("OpenClipboard").Call(owner)
	if ok == 0 {
		return "", errors.New("Zwischenablage ist gerade nicht verfügbar. Bitte erneut versuchen.")
	}
	defer clipboardUser.NewProc("CloseClipboard").Call()
	available, _, _ := clipboardUser.NewProc("IsClipboardFormatAvailable").Call(13)
	if available == 0 {
		return "", nil
	}
	handle, _, _ := clipboardUser.NewProc("GetClipboardData").Call(13)
	if handle == 0 {
		return "", errors.New("Text konnte nicht aus der Zwischenablage gelesen werden.")
	}
	size, _, _ := clipboardKernel.NewProc("GlobalSize").Call(handle)
	if size < 2 || size > clipboardLimit {
		return "", errors.New("Der Text in der Zwischenablage ist zu groß.")
	}
	ptr, _, _ := clipboardKernel.NewProc("GlobalLock").Call(handle)
	if ptr == 0 {
		return "", errors.New("Text konnte nicht aus der Zwischenablage gelesen werden.")
	}
	defer clipboardKernel.NewProc("GlobalUnlock").Call(handle)
	data := make([]uint16, int(size/2))
	clipboardMemory.Call(uintptr(unsafe.Pointer(&data[0])), ptr, uintptr(len(data)*2))
	runtime.KeepAlive(data)
	return syscall.UTF16ToString(data), nil
}
func writeClipboard(owner uintptr, value string) error {
	data, err := syscall.UTF16FromString(value)
	if err != nil || len(data)*2 > clipboardLimit {
		return errors.New("Der Text ist zu groß oder enthält ungültige Zeichen.")
	}
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	handle, _, _ := clipboardKernel.NewProc("GlobalAlloc").Call(0x0042, uintptr(len(data)*2))
	if handle == 0 {
		return errors.New("Text konnte nicht kopiert werden.")
	}
	transferred := false
	defer func() {
		if !transferred {
			clipboardKernel.NewProc("GlobalFree").Call(handle)
		}
	}()
	ptr, _, _ := clipboardKernel.NewProc("GlobalLock").Call(handle)
	if ptr == 0 {
		return errors.New("Text konnte nicht kopiert werden.")
	}
	clipboardMemory.Call(ptr, uintptr(unsafe.Pointer(&data[0])), uintptr(len(data)*2))
	runtime.KeepAlive(data)
	clipboardKernel.NewProc("GlobalUnlock").Call(handle)
	ok, _, _ := clipboardUser.NewProc("OpenClipboard").Call(owner)
	if ok == 0 {
		return errors.New("Zwischenablage ist gerade nicht verfügbar. Bitte erneut versuchen.")
	}
	defer clipboardUser.NewProc("CloseClipboard").Call()
	ok, _, _ = clipboardUser.NewProc("EmptyClipboard").Call()
	if ok == 0 {
		return errors.New("Text konnte nicht kopiert werden.")
	}
	ok, _, _ = clipboardUser.NewProc("SetClipboardData").Call(13, handle)
	if ok == 0 {
		return errors.New("Text konnte nicht kopiert werden.")
	}
	transferred = true
	return nil
}
