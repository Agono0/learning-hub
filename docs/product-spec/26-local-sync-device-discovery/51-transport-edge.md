# 26. Local sync: transport edge cases

**Status:** reachable - `packages/core/src/local-sync/session.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per transport failure mode. Transport selection lives in 16-transport-selection; these entries cover what happens inside a chosen transport.

### LSYN-127 Transport fallback ordering

- **Parent / sub-features:** 16-transport-selection.
- **What it does:** Order and rules for falling back between transports.
- **Rules and edge cases:**
  1. Fallback order is wired LAN, Wi-Fi LAN, Wi-Fi Direct, BLE, manual (aligns with 16-transport-selection); cloud relay only if enabled (22-lan-and-cloud-interaction) (new rule).
  2. A failed transport is skipped for 10 minutes (proposal) before retry on the same network (new rule).
  3. Fallback never crosses trust boundaries: a lower transport gets the same authentication as a higher one (new rule).
  4. The active transport shows in verbose sync status only; ordinary UI stays transport-agnostic (new rule).
- **Data:** Per-transport failure timestamps.
- **API and events:** None.
- **UI:** Verbose status only.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** 16-transport-selection entries.
- **Acceptance:**
  - [ ] Fallback order and skip windows hold.
- **Test plan:** Transport disable matrix.
- **Sources:** Skip window is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Verbose labels localized.

### LSYN-128 Connection migration between networks

- **Parent / sub-features:** DISC-112.
- **What it does:** Moving a live session between networks or interfaces.
- **Rules and edge cases:**
  1. Sessions do not migrate live; a network change ends the session and starts a new one from checkpoints (aligns with DISC-112) (new rule).
  2. Reconnection prefers the same peer identity on the new path, verified by keys (aligns with DISC-139) (new rule).
  3. Migration is invisible in the indicator beyond ordinary pause and resume states (new rule).
  4. Migration frequency on flapping networks is bounded by the LSYN-078 flapping rules (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Indicator pause and resume.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-112, DISC-139, LSYN-078.
- **Acceptance:**
  - [ ] Network moves resume from checkpoints without loss.
- **Test plan:** Interface switch mid-transfer.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-129 MTU and fragmentation problems

- **Parent / sub-features:** 29-wire-format.
- **What it does:** Links that fragment or drop large packets.
- **Rules and edge cases:**
  1. The wire format chunks below the conservative MTU (proposal 1400 bytes) so fragmentation never matters (new rule).
  2. A link that blackholes large packets is detected by probe timeouts and switches to smaller chunks (new rule).
  3. Chunk-size adaptation is per link, remembered per network for the session (new rule).
  4. Discovery packets stay small enough for the worst path by design (aligns with 30-mdns-hygiene) (new rule).
- **Data:** Per-link chunk size.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** 29-wire-format entries.
- **Acceptance:**
  - [ ] Blackhole links adapt down and complete.
- **Test plan:** MTU-clamp simulation.
- **Sources:** MTU target is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-130 TCP head-of-line blocking under loss

- **Parent / sub-features:** LSYN-077.
- **What it does:** One lost packet stalling the whole stream.
- **Rules and edge cases:**
  1. Independent payload streams use separate connections (proposal 2) so one stall does not block all progress (new rule).
  2. Small control messages share the control connection, never the payload connection (new rule).
  3. Connection count per session is capped to stay friendly to home routers (proposal cap 4) (new rule).
  4. Stall detection per LSYN-077 applies per connection, not per session (new rule).
- **Data:** Connection roles.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** LSYN-077.
- **Acceptance:**
  - [ ] Single-stream stalls leave other streams flowing.
- **Test plan:** Loss injection on one stream.
- **Sources:** Counts are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-131 Half-open connection detection

- **Parent / sub-features:** LSYN-078.
- **What it does:** Peers that vanish without closing.
- **Rules and edge cases:**
  1. Heartbeats run every 15 seconds (proposal) on idle sessions (new rule).
  2. Two missed heartbeats mark the connection half-open; it is redialed per LSYN-077 stall rules (new rule).
  3. Heartbeats pause during known quiescence (LSYN-114) to avoid false positives (new rule).
  4. Heartbeat payloads are tiny and counted in the byte budget (LSYN-012) (new rule).
- **Data:** Heartbeat timers.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-077, LSYN-078, LSYN-114.
- **Acceptance:**
  - [ ] Half-open connections detect within two intervals.
- **Test plan:** Silent-drop simulation.
- **Sources:** Intervals are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-132 Transport negotiation with older peers

- **Parent / sub-features:** DISC-104.
- **What it does:** Choosing a transport across protocol versions.
- **Rules and edge cases:**
  1. Transport capability is part of version negotiation (DISC-104) (new rule).
  2. Peers without a shared modern transport fall back to the oldest common one, never below the security floor (DISC-138) (new rule).
  3. Transport capabilities are announced in discovery TXT records within size limits (aligns with 30-mdns-hygiene) (new rule).
  4. Capability mismatches log for observability with versions only (new rule).
- **Data:** Capability flags.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** DISC-104, DISC-138.
- **Acceptance:**
  - [ ] Mixed-version peers pick the best safe transport.
- **Test plan:** Version transport matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-133 Transport metrics collection

- **Parent / sub-features:** 15-observability.
- **What it does:** Measuring transport performance honestly.
- **Rules and edge cases:**
  1. Per-session metrics record bytes, duration, transport and loss class; no content (aligns with LSYN-040) (new rule).
  2. Metrics aggregate in memory and flush to diagnostics on session end (new rule).
  3. Opt-out in observability settings silences transport metrics too (new rule).
  4. Metrics power the test-evidence tables, not any user-facing dashboard (new rule).
- **Data:** Aggregated metrics.
- **API and events:** Metrics events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** 15-observability entries.
- **Acceptance:**
  - [ ] Metrics contain no content or addresses.
- **Test plan:** Metrics capture review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-134 Transport security floor

- **Parent / sub-features:** DISC-138.
- **What it does:** Minimum security properties every transport must meet.
- **Rules and edge cases:**
  1. Every transport provides mutual authentication, forward secrecy and integrity; plaintext transports are forbidden (new rule).
  2. BLE and Wi-Fi Direct link-layer security supplements, never replaces, app-layer TLS (new rule).
  3. A transport that cannot meet the floor is excluded from selection, listed in 16-transport-selection (new rule).
  4. Floor compliance is asserted in transport tests, not assumed (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/tls.ts` (`new`).
- **Dependencies:** DISC-138.
- **Acceptance:**
  - [ ] No plaintext path exists in any configuration.
- **Test plan:** Transport audit suite.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
