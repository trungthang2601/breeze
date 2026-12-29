package heartbeat

import (
	"context"
	"testing"
	"time"

	"github.com/breeze-rmm/agent/internal/ipc"
	"github.com/breeze-rmm/agent/internal/sessionbroker"
)

// Fork: on Linux the Assist helper of the user in front of the local seat
// shows message cards; everyone else keeps the native toast. (Upstream retired
// the ticket-less chat in v0.133, #13990, so the fork Linux chat went with it.)

func linuxSeatOf(uid uint32) func(context.Context) (*sessionbroker.DetectedSession, error) {
	return func(context.Context) (*sessionbroker.DetectedSession, error) {
		return &sessionbroker.DetectedSession{UID: uid, Session: "2", Seat: "seat0", State: "active", Class: "user", LogindType: "wayland"}, nil
	}
}

func asLinux(h *Heartbeat, seatUID uint32) {
	h.sessionBroker.SetGOOSForTest("linux")
	h.sessionBroker.SetLinuxActiveSeatFuncForTest(linuxSeatOf(seatUID))
}

func TestLinuxMessageCardGoesToActiveSeatAssist(t *testing.T) {
	assist := newHelperProbe(t, ipc.HelperRoleAssist, "alice", "", messagingScopes)
	h, _ := newMessagingHeartbeat(t, assist.session)
	asLinux(h, 1000)

	res := handleNotifyUser(h, Command{ID: "cmd-linux", Type: CmdNotifyUser, Payload: messagePayload("warning", time.Now().Add(time.Hour))})
	if res.Status != "completed" {
		t.Fatalf("status = %s (%s)", res.Status, res.Error)
	}
	if out := decodeResult(t, res.Stdout); out["surface"] != "assist" {
		t.Fatalf("result = %v, want the Assist card on the Linux seat", out)
	}
	if n := countType(assist, ipc.TypeMessageShow); n != 1 {
		t.Fatalf("assist got %d message_show, want 1", n)
	}
}

func TestLinuxMessageFallsBackToNativeWithoutSeat(t *testing.T) {
	assist := newHelperProbe(t, ipc.HelperRoleAssist, "alice", "", messagingScopes)
	user := newHelperProbe(t, ipc.HelperRoleUser, "alice", "", []string{"notify"})
	h, _ := newMessagingHeartbeat(t, assist.session, user.session)
	h.sessionBroker.SetGOOSForTest("linux")
	h.sessionBroker.SetLinuxActiveSeatFuncForTest(func(context.Context) (*sessionbroker.DetectedSession, error) { return nil, nil })

	res := handleNotifyUser(h, Command{ID: "cmd-linux-headless", Type: CmdNotifyUser, Payload: messagePayload("warning", time.Now().Add(time.Hour))})
	if res.Status != "completed" {
		t.Fatalf("status = %s (%s)", res.Status, res.Error)
	}
	if out := decodeResult(t, res.Stdout); out["surface"] != "native" {
		t.Fatalf("result = %v, want native with no active seat", out)
	}
	if n := countType(assist, ipc.TypeMessageShow); n != 0 {
		t.Fatalf("assist got %d message_show with no active seat", n)
	}
}
