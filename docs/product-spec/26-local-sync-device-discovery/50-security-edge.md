# 26. Local sync: security edge cases on the LAN

**Status:** reachable - `packages/core/src/local-sync/pairing.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-pairing-qr.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per LAN threat scenario. Trust foundations live in 06-pairing-trust; these entries cover attacks and abuses beyond ordinary failures.

### DISC-136 Rogue access point (evil twin)

- **Parent / sub-features:** 06-pairing-trust.
- **What it does:** Syncing while attached to a hostile AP.
- **Rules and edge cases:**
  1. All peer traffic is mutually authenticated and encrypted with pairing keys; a hostile AP can only deny service, never read or inject (new rule).
  2. Denial of service from a hostile AP surfaces as ordinary unreachable states (new rule).
  3. No certificate or trust prompt ever appears for network infrastructure; trust is device-to-device only (new rule).
  4. Switching back to a trusted network follows ordinary network-change rules (DISC-112) (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/tls.ts` (`new`).
- **Dependencies:** DISC-112.
- **Acceptance:**
  - [ ] Evil-twin rigs can block but never read or inject.
- **Test plan:** Hostile AP lab rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-137 Replay attacks on pairing and sync

- **Parent / sub-features:** 06-pairing-trust.
- **What it does:** Captured traffic replayed later.
- **Rules and edge cases:**
  1. Pairing ceremonies use fresh nonces; replayed ceremonies fail (new rule).
  2. Session messages carry sequence numbers; replays and reordering are rejected at the transport (new rule).
  3. Sequence state is per session; session restart resets it safely (new rule).
  4. Rejected replays log counts only (new rule).
- **Data:** Sequence state per session.
- **API and events:** Observability counters.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** DISC-105.
- **Acceptance:**
  - [ ] Replayed traffic never applies.
- **Test plan:** Capture-and-replay rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-138 Downgrade attempts on protocol negotiation

- **Parent / sub-features:** DISC-104.
- **What it does:** Forcing peers onto an older, weaker protocol.
- **Rules and edge cases:**
  1. The negotiated version is authenticated inside the encrypted handshake; a middlebox cannot alter it (new rule).
  2. Versions below the minimum supported floor are refused outright (aligns with 19-protocol-versioning) (new rule).
  3. The floor rises only with releases; devices record the floor they enforced (new rule).
  4. Downgrade refusals log the offered and required versions (new rule).
- **Data:** Negotiated version records.
- **API and events:** Observability event.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-104.
- **Acceptance:**
  - [ ] Forced downgrades fail closed.
- **Test plan:** Version-tampering middlebox rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-139 Session hijack on the LAN

- **Parent / sub-features:** DISC-137.
- **What it does:** Another device taking over an established session.
- **Rules and edge cases:**
  1. Sessions bind to the peer's device keys; address spoofing without keys fails authentication (new rule).
  2. Address changes mid-session require reauthentication before any further data flows (new rule).
  3. Roaming between networks triggers reauthentication silently when keys are valid (aligns with DISC-112) (new rule).
  4. Failed reauthentication ends the session per DISC-103 (new rule).
- **Data:** Session binding state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-103, DISC-112, DISC-137.
- **Acceptance:**
  - [ ] Spoofed addresses never inherit a session.
- **Test plan:** Mid-session address spoof rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-140 Unsolicited pairing requests

- **Parent / sub-features:** 13-pairing-ux.
- **What it does:** Strangers on the network requesting to pair.
- **Rules and edge cases:**
  1. Pairing requires an out-of-band code or link; unsolicited requests without one are ignored silently (new rule).
  2. Repeated unsolicited requests from one source are rate-limited like DISC-106 (new rule).
  3. The user is never notified of ignored requests (new rule).
  4. Pairing mode is only open while the pairing screen is visible (proposal), limiting the attack window (new rule).
- **Data:** Request counters.
- **API and events:** Observability counters.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-106.
- **Acceptance:**
  - [ ] No unsolicited request ever prompts or pairs.
- **Test plan:** Unsolicited request flood.
- **Sources:** Open-window scope is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-141 Physical access during pairing

- **Parent / sub-features:** 06-pairing-trust.
- **What it does:** Someone physically interfering during the ceremony.
- **Rules and edge cases:**
  1. The ceremony's confirmation step requires action on both devices; a single-device attacker cannot complete it (new rule).
  2. Codes displayed during pairing are short-lived per DISC-092 (new rule).
  3. The ceremony never displays long-term keys, only the ephemeral code (new rule).
  4. A ceremony left idle aborts per DISC-122 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Confirmation step.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-092, DISC-122.
- **Acceptance:**
  - [ ] One-sided physical access cannot complete pairing.
- **Test plan:** Ceremony observation and interference rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Confirmation strings localized.

### DISC-142 Device key compromise response

- **Parent / sub-features:** DISC-094.
- **What it does:** What to do when a device is lost or compromised.
- **Rules and edge cases:**
  1. Revocation per DISC-094 is the complete response; revoked keys cannot sync anywhere after propagation (new rule).
  2. Vault encryption keys are independent of device keys; device compromise alone does not expose vault content at rest (aligns with folder 25, 22-security-hardening) (new rule).
  3. The device list marks revoked devices permanently for audit (new rule).
  4. Support documentation covers the lost-device flow step by step (new rule).
- **Data:** Revocation records.
- **API and events:** None.
- **UI:** Device list revocation flow.
- **Repo placement:** `packages/core/src/local-sync/devices.ts` (`new`).
- **Dependencies:** DISC-094.
- **Acceptance:**
  - [ ] Revoked devices are fully locked out after propagation.
- **Test plan:** Revoke and attempt all entry paths.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Documentation translated.

### DISC-143 Malicious peer resource exhaustion

- **Parent / sub-features:** DISC-105.
- **What it does:** A paired peer turned hostile or buggy, flooding sessions.
- **Rules and edge cases:**
  1. Per-peer session concurrency is capped (proposal 2); excess session requests queue or refuse (new rule).
  2. Per-peer transfer rates adapt per LSYN-082; a hostile peer cannot starve others (new rule).
  3. A peer exceeding the malformed-input rules (DISC-105) is quarantined for 1 hour (proposal) (new rule).
  4. Quarantine lifts automatically; the device list shows quarantine state (new rule).
- **Data:** Quarantine records.
- **API and events:** None.
- **UI:** Device list quarantine marker.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-105, LSYN-082.
- **Acceptance:**
  - [ ] One hostile peer never starves the rest.
- **Test plan:** Hostile peer flood rig.
- **Sources:** Thresholds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Quarantine marker localized.
