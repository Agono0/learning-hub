# 26. Local sync: peer failure modes

**Status:** reachable - `packages/core/src/local-sync/pairing.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-pairing-qr.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per way a peer can fail or misbehave. Pairing trust lives in 06-pairing-trust; protocol versioning in 19-protocol-versioning. These entries cover crashes, disappearances, mismatches and hostile input.

### DISC-102 Peer crash mid-pairing

- **Parent / sub-features:** 06-pairing-trust.
- **What it does:** Recovery when a peer dies during the pairing ceremony.
- **Rules and edge cases:**
  1. A peer disappearing mid-ceremony aborts pairing with no state change on the survivor (new rule).
  2. The ceremony restarts from the beginning; partial ceremony state is never resumed (aligns with DISC-096) (new rule).
  3. The UI shows a plain try-again message, not a technical error (new rule).
  4. Aborted ceremonies log to observability with the step reached, no key material (new rule).
- **Data:** None persisted on abort.
- **API and events:** Observability event.
- **UI:** Try-again message.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-096.
- **Acceptance:**
  - [ ] Crash at any step leaves no pairing residue.
- **Test plan:** Kill-point matrix across ceremony steps.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Message localized.

### DISC-103 Peer disappears mid-session

- **Parent / sub-features:** LSYN-078.
- **What it does:** A peer vanishing during an active session.
- **Rules and edge cases:**
  1. A silent peer (no traffic for 30 seconds, proposal) is probed once; no answer ends the session per LSYN-078 survival rules (new rule).
  2. An announced departure (peer closing cleanly) ends the session immediately without probe (new rule).
  3. Discovery marks the peer last-seen at departure time for the staleness rules (LSYN-091) (new rule).
  4. In-flight chunks are discarded on session end; checkpoints (LSYN-081) carry resume (new rule).
- **Data:** Last-seen timestamp.
- **API and events:** Session-end event.
- **UI:** Indicator returns to idle or waiting.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-078, LSYN-081, LSYN-091.
- **Acceptance:**
  - [ ] Vanishing peers end sessions cleanly within the probe window.
- **Test plan:** Network partition mid-session.
- **Sources:** Probe window is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator text localized.

### DISC-104 Peer version mismatch

- **Parent / sub-features:** 19-protocol-versioning.
- **What it does:** Sessions between peers running different protocol versions.
- **Rules and edge cases:**
  1. Version negotiation picks the highest mutually supported protocol version (aligns with 19-protocol-versioning).
  2. A peer with no mutual version is rejected with a clear upgrade-required reason, logged on both sides (new rule).
  3. Downgraded sessions (older mutual version) disable features that require the newer version, listed per version in 19-protocol-versioning (new rule).
  4. Version info exchanged is the protocol version only, never app build details (privacy, aligns with LSYN-040) (new rule).
- **Data:** Negotiated version per session.
- **API and events:** Session negotiation event.
- **UI:** Upgrade-required notice.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** 19-protocol-versioning entries.
- **Acceptance:**
  - [ ] Mismatched peers negotiate or reject with the right reason.
- **Test plan:** Version matrix sessions.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### DISC-105 Malformed peer input handling

- **Parent / sub-features:** 29-wire-format.
- **What it does:** Defending against garbage on the wire.
- **Rules and edge cases:**
  1. Any message failing wire-format validation is dropped and counted; the session continues (new rule).
  2. More than 10 malformed messages in a session (proposal) ends the session and marks the peer unstable (new rule).
  3. Malformed input never reaches the vault layer; validation is at the transport boundary (new rule).
  4. Fuzzing of the wire parser runs in CI on every transport change (new rule).
- **Data:** Malformed counters.
- **API and events:** Observability event.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** 29-wire-format entries.
- **Acceptance:**
  - [ ] Fuzzing never crashes or corrupts a session.
- **Test plan:** CI fuzz lane.
- **Sources:** Threshold is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-106 Impersonation attempts

- **Parent / sub-features:** 06-pairing-trust.
- **What it does:** A device claiming a known identity without its keys.
- **Rules and edge cases:**
  1. Identity proof is cryptographic; name and metadata matches never authenticate (new rule).
  2. Failed identity proofs log with the claimed name and network address, no key material (new rule).
  3. Repeated failures from one network address (more than 5 in 10 minutes, proposal) ignore that address for 1 hour (proposal) (new rule).
  4. The user is never prompted about rejected attempts; prompts would train approval fatigue (new rule).
- **Data:** Failure log.
- **API and events:** Observability event.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** 06-pairing-trust entries.
- **Acceptance:**
  - [ ] Impersonation never prompts and never succeeds.
- **Test plan:** Keyless identity replay.
- **Sources:** Thresholds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-107 Peer clock anomalies as a signal

- **Parent / sub-features:** DISC-090.
- **What it does:** When skew patterns should worry the user.
- **Rules and edge cases:**
  1. Skew alone is never a security signal; clocks drift legitimately (aligns with DISC-090) (new rule).
  2. Skew plus identity-proof failure in one session logs a combined anomaly for observability (new rule).
  3. No user-facing warning exists for skew patterns; the surface would cry wolf (new rule).
  4. Anomaly records retain per 23-data-lifecycle (new rule).
- **Data:** Anomaly records.
- **API and events:** Observability event.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/pairing.ts` (`new`).
- **Dependencies:** DISC-090, DISC-106.
- **Acceptance:**
  - [ ] Combined anomalies log; nothing nags the user.
- **Test plan:** Scripted skew-plus-failure session.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-108 Peer storage exhaustion signaling

- **Parent / sub-features:** LSYN-093.
- **What it does:** How a full peer tells others to stop sending.
- **Rules and edge cases:**
  1. A peer hitting its storage floor (LSYN-093) sends a storage-deferred signal; senders pause outbound transfers to it (new rule).
  2. The signal carries no free-space numbers; only the state (privacy, aligns with LSYN-040) (new rule).
  3. Senders retry per LSYN-083 backoff; the deferred peer sends a cleared signal when space recovers (new rule).
  4. The local indicator shows peer-waiting-for-storage distinctly from offline (new rule).
- **Data:** Deferred flag per peer.
- **API and events:** Deferred and cleared signals.
- **UI:** Indicator waiting-for-storage state.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-083, LSYN-093.
- **Acceptance:**
  - [ ] Deferred peers pause senders until cleared.
- **Test plan:** Storage-full peer simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator text localized.

### DISC-109 Rogue advertisement flooding

- **Parent / sub-features:** 30-mdns-hygiene.
- **What it does:** Coping with a network flooded by bogus service announcements.
- **Rules and edge cases:**
  1. Announcement processing is rate-limited per source address (proposal 10 per second); excess is dropped (new rule).
  2. Announcements for the app's service type with invalid TXT records are ignored after one logged sample (new rule).
  3. Flooding never blocks legitimate peer announcements; per-source limits keep the aggregate path open (new rule).
  4. Flood events log counts per source, never payloads (new rule).
- **Data:** Per-source counters.
- **API and events:** Observability event.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/discovery.ts` (`new`).
- **Dependencies:** 30-mdns-hygiene entries.
- **Acceptance:**
  - [ ] Floods never starve legitimate discovery.
- **Test plan:** Announcement flood rig.
- **Sources:** Rate limit is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
