package sessionbroker

import (
	"context"
	"errors"
	"testing"
)

func activeSeat(uid uint32) *DetectedSession {
	return &DetectedSession{UID: uid, Session: "2", Seat: "seat0", State: "active", Class: "user", LogindType: "wayland"}
}

func linuxCardBroker(t *testing.T, seat func(context.Context) (*DetectedSession, error)) *Broker {
	t.Helper()
	b := New(t.TempDir()+"/broker.sock", nil)
	b.SetGOOSForTest("linux")
	b.SetLinuxActiveSeatFuncForTest(seat)
	return b
}

func sessionWithUID(uid uint32) *Session {
	s := NewSession(nil, uid, "uid-key", "alice", "", "assist-alice", nil)
	return s
}

func TestLinuxCardsGoToTheActiveSeatUser(t *testing.T) {
	b := linuxCardBroker(t, func(context.Context) (*DetectedSession, error) { return activeSeat(1000), nil })
	if !b.SessionMayDrawMessageCards(sessionWithUID(1000)) {
		t.Fatal("helper of the active seat user must be allowed to draw cards")
	}
	if b.SessionMayDrawMessageCards(sessionWithUID(1001)) {
		t.Fatal("helper of another user must not draw cards")
	}
	if b.SessionMayDrawMessageCards(sessionWithUID(0)) {
		t.Fatal("a root helper must never draw cards")
	}
	if b.SessionMayDrawMessageCards(nil) {
		t.Fatal("nil session must not draw cards")
	}
}

func TestLinuxCardsFailClosed(t *testing.T) {
	cases := map[string]func(context.Context) (*DetectedSession, error){
		"no active session": func(context.Context) (*DetectedSession, error) { return nil, nil },
		"loginctl error":    func(context.Context) (*DetectedSession, error) { return nil, errors.New("boom") },
		"remote session": func(context.Context) (*DetectedSession, error) {
			d := activeSeat(1000)
			d.IsRemote = true
			return d, nil
		},
		"switched away (online)": func(context.Context) (*DetectedSession, error) {
			d := activeSeat(1000)
			d.State = "online"
			return d, nil
		},
		"greeter": func(context.Context) (*DetectedSession, error) {
			d := activeSeat(1000)
			d.Class = "greeter"
			return d, nil
		},
		"incomplete answer": func(context.Context) (*DetectedSession, error) {
			d := activeSeat(1000)
			d.PropertiesUnknown = true
			return d, nil
		},
		"root seat": func(context.Context) (*DetectedSession, error) { return activeSeat(0), nil },
	}
	for name, seat := range cases {
		t.Run(name, func(t *testing.T) {
			b := linuxCardBroker(t, seat)
			if b.SessionMayDrawMessageCards(sessionWithUID(1000)) {
				t.Fatalf("%s: card must not be drawn", name)
			}
		})
	}
}

func TestLinuxSeatAnswerIsCachedBriefly(t *testing.T) {
	calls := 0
	b := linuxCardBroker(t, func(context.Context) (*DetectedSession, error) {
		calls++
		return activeSeat(1000), nil
	})
	for i := 0; i < 5; i++ {
		b.SessionMayDrawMessageCards(sessionWithUID(1000))
	}
	if calls != 1 {
		t.Fatalf("loginctl asked %d times in one scan, want 1", calls)
	}
}

func TestMessageCardsStayOffOnMacOS(t *testing.T) {
	b := linuxCardBroker(t, func(context.Context) (*DetectedSession, error) { return activeSeat(1000), nil })
	b.SetGOOSForTest("darwin")
	if b.SessionMayDrawMessageCards(sessionWithUID(1000)) {
		t.Fatal("macOS keeps the native toast")
	}
}

func TestWindowsCardRuleUnchanged(t *testing.T) {
	b := New(t.TempDir()+"/broker.sock", nil)
	b.SetGOOSForTest("windows")
	b.SetConsoleSessionIDFunc(func() string { return "1" })
	on := sessionWithUID(0)
	on.WinSessionID = "1"
	off := sessionWithUID(0)
	off.WinSessionID = "2"
	if !b.SessionMayDrawMessageCards(on) || b.SessionMayDrawMessageCards(off) {
		t.Fatal("Windows console rule changed")
	}
}
