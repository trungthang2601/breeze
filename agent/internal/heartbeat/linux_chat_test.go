package heartbeat

import (
	"context"
	"testing"
	"time"

	"github.com/breeze-rmm/agent/internal/ipc"
	"github.com/breeze-rmm/agent/internal/sessionbroker"
)

// Fork: on Linux the Assist helper of the user in front of the local seat
// hosts chats and message cards; everyone else keeps the native toast.

func linuxSeatOf(uid uint32) func(context.Context) (*sessionbroker.DetectedSession, error) {
	return func(context.Context) (*sessionbroker.DetectedSession, error) {
		return &sessionbroker.DetectedSession{UID: uid, Session: "2", Seat: "seat0", State: "active", Class: "user", LogindType: "wayland"}, nil
	}
}

func asLinux(h *Heartbeat, seatUID uint32) {
	h.sessionBroker.SetGOOSForTest("linux")
	h.sessionBroker.SetLinuxActiveSeatFuncForTest(linuxSeatOf(seatUID))
}

func TestLinuxChatOpensInTheActiveSeatAssist(t *testing.T) {
	// The probe helpers run as UID 1000 with no Windows session id.
	assist := newChatProbe(t, "alice", "", chatScopes)
	h, _ := newChatHeartbeat(t, assist.session)
	asLinux(h, 1000)

	res := handleChatOpen(h, chatCmd("chat_open", chatPayload(testConvID, testMsgID, "Hello from IT")))
	if res.Status != "completed" {
		t.Fatalf("status = %s (%s)", res.Status, res.Error)
	}
	out := decodeResult(t, res.Stdout)
	if out["delivered"] != true || out["surface"] != "assist" || out["username"] != "alice" {
		t.Fatalf("result = %v", out)
	}
	if _, ok := out["winSessionId"]; ok {
		t.Fatalf("a Linux delivery must not claim a Windows session: %v", out)
	}
	if len(assist.ofType(ipc.TypeChatOpen)) != 1 {
		t.Fatalf("helper got %v, want one chat_open", assist.types())
	}
}

func TestLinuxChatRefusesAssistOfAnotherUser(t *testing.T) {
	assist := newChatProbe(t, "alice", "", chatScopes)
	h, _ := newChatHeartbeat(t, assist.session)
	asLinux(h, 1001) // someone else is in front of the seat

	res := handleChatOpen(h, chatCmd("chat_open", chatPayload(testConvID, testMsgID, "hi")))
	if res.Status != "failed" || res.Error != "chat_requires_assist" {
		t.Fatalf("result = %s / %q", res.Status, res.Error)
	}
	if n := len(assist.ofType(ipc.TypeChatOpen)); n != 0 {
		t.Fatalf("background user's helper got %d chat_open", n)
	}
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
