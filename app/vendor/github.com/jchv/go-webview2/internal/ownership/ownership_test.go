package ownership

import (
	"errors"
	"testing"
)

// Models the provider's retained interface and the one reference returned by
// its getter. Over-release corrupts the provider and is observed at later close,
// matching the failure that an ordinary page/UI mock cannot detect.
type settings struct {
	refs, releases int
	configured     bool
}

func (s *settings) release() {
	s.refs--
	s.releases++
	if s.refs < 1 {
		panic("provider settings released prematurely")
	}
}
func TestProviderSurvivesSettingsScopeAndLaterClose(t *testing.T) {
	for _, failAt := range []int{0, 1, 2} {
		s := &settings{refs: 2}
		want := errors.New("setter failed")
		err := Use(func() { s.release() }, func() error {
			for setter := 1; setter <= 2; setter++ {
				if s.refs != 2 || s.releases != 0 {
					t.Fatal("released before settings operation returned")
				}
				if failAt == setter {
					return want
				}
			}
			s.configured = true
			return nil
		})
		if failAt == 0 && err != nil || failAt != 0 && err != want {
			t.Fatal("lost configuration result")
		}
		if s.releases != 1 || s.refs != 1 {
			t.Fatal("getter ownership is unbalanced")
		}
		// Provider disposal consumes its own reference, not the getter reference
		// again. It must still be alive when that later disposal starts.
		if s.refs != 1 {
			t.Fatal("provider close would use freed settings")
		}
		s.refs--
	}
}
func TestSettingsReferenceReleasedOnPanic(t *testing.T) {
	s := &settings{refs: 2}
	func() {
		defer func() {
			if recover() != "operation failed" {
				t.Fatal("panic was swallowed or changed")
			}
		}()
		_ = Use(func() { s.release() }, func() error { panic("operation failed") })
	}()
	if s.refs != 1 || s.releases != 1 {
		t.Fatal("panic leaked or over-released reference")
	}
}
