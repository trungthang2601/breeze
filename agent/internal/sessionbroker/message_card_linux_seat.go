package sessionbroker

import (
	"context"
	"time"
)

// Linux placement rule for endpoint message cards and live chat (fork).
//
// Windows binds the card to the active console session. Linux has no session
// id on the Assist helper, but it does have a kernel-verified UID (SO_PEERCRED)
// and logind knows which session is in front of the local seat. A card or chat
// may therefore go to an Assist helper only when ALL of these hold:
//
//   - logind answered completely about seat0's active session;
//   - that session is a local (not remote), active, user-class session;
//   - it belongs to a real user (UID != 0) and the helper runs as that UID.
//
// Anything else (no seat, an SSH-only host, a greeter, a background user, an
// unreadable loginctl) fails closed, and the user gets the native toast as
// before.

// linuxSeatCacheTTL bounds how long one logind answer is reused. A session
// scan asks once per helper; a fast user switch is picked up within this.
const linuxSeatCacheTTL = 2 * time.Second

// linuxSeatLookupTimeout bounds one loginctl round trip.
const linuxSeatLookupTimeout = 3 * time.Second

type linuxSeatAnswer struct {
	at      time.Time
	session *DetectedSession
	ok      bool
}

// linuxActiveSeatUser returns the UID of the user in front of the local seat,
// or ok=false when there is none or logind could not say.
func (b *Broker) linuxActiveSeatUser() (uid uint32, ok bool) {
	b.linuxSeatMu.Lock()
	defer b.linuxSeatMu.Unlock()

	now := time.Now()
	if b.linuxSeatCache.at.IsZero() || now.Sub(b.linuxSeatCache.at) >= linuxSeatCacheTTL {
		fn := b.linuxActiveSeatFn
		if fn == nil {
			fn = LinuxActiveSeatSession
		}
		ctx, cancel := context.WithTimeout(context.Background(), linuxSeatLookupTimeout)
		ds, err := fn(ctx)
		cancel()
		b.linuxSeatCache = linuxSeatAnswer{at: now, session: ds, ok: err == nil}
		if err != nil {
			log.Debug("linux active seat lookup failed; message cards stay off", "error", err.Error())
		}
	}

	ds := b.linuxSeatCache.session
	if !b.linuxSeatCache.ok || !linuxSeatSessionMayHostCards(ds) {
		return 0, false
	}
	return ds.UID, true
}

// linuxSeatSessionMayHostCards is the pure part of the rule: logind's answer
// describes a local, active, user-class session of a real user.
func linuxSeatSessionMayHostCards(ds *DetectedSession) bool {
	if ds == nil || ds.PropertiesUnknown || ds.IsRemote {
		return false
	}
	if ds.State != "active" || ds.Class != "user" {
		return false
	}
	return ds.UID != 0
}

// sessionOnLinuxActiveSeat reports whether s is a helper running as the user
// in front of the local seat.
func (b *Broker) sessionOnLinuxActiveSeat(s *Session) bool {
	if s == nil || s.UID == 0 {
		return false
	}
	uid, ok := b.linuxActiveSeatUser()
	return ok && s.UID == uid
}

// SetLinuxActiveSeatFuncForTest overrides the logind seat lookup and clears
// the cached answer.
func (b *Broker) SetLinuxActiveSeatFuncForTest(fn func(context.Context) (*DetectedSession, error)) {
	b.linuxSeatMu.Lock()
	b.linuxActiveSeatFn = fn
	b.linuxSeatCache = linuxSeatAnswer{}
	b.linuxSeatMu.Unlock()
}
