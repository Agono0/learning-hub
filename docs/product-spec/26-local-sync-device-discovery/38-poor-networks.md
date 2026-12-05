# 26. Local sync: poor network behavior

**Status:** reachable - `packages/core/src/local-sync/session.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per degraded-network failure mode. Session pause and resume semantics: LSYN-011. Byte budgets: LSYN-012. Duty cycling and radio cost: DISC-015 and DISC-061. These entries cover degraded networks, not offline-first rules.

### LSYN-076 High-latency link behavior

- **Parent / sub-features:** LSYN-011, LSYN-012.
- **What it does:** How sync adapts when the local link has high round-trip latency.
- **Rules and edge cases:**
  1. Round-trip latency above 300 ms (proposal) switches the session to latency-tolerant mode: fewer, larger messages replace chatty exchanges.
  2. Latency mode never changes conflict semantics; only the batching of the wire format changes (aligns with 29-wire-format).
  3. The latency estimate is a rolling average over the last 20 round trips (proposal); a single slow sample never flips the mode.
  4. Latency mode exits when the rolling average falls below 150 ms (proposal); hysteresis prevents flapping (new rule).
  5. Latency adaptation is invisible in the UI beyond ordinary sync progress (new rule).
- **Data:** Rolling latency estimate in memory.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-011, LSYN-012.
- **Acceptance:**
  - [ ] Latency mode engages and exits on the thresholds with hysteresis.
- **Test plan:** Simulated 300 ms link via the test hooks in 20-testing-hooks.
- **Sources:** Thresholds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-077 Packet loss and retransmission policy

- **Parent / sub-features:** LSYN-011.
- **What it does:** Stall detection and retransmission behavior on lossy links.
- **Rules and edge cases:**
  1. Reliability is the transport's job on TCP; the app layer still detects stalled streams: no bytes for 30 seconds (proposal) counts as a stall.
  2. A stalled stream is torn down and redialed once before the session pauses per LSYN-011 (new rule).
  3. Message-level dedup uses message IDs, so retransmitted chunks after a redial never apply twice (new rule).
  4. Loss above 10 percent (proposal) on a UDP discovery path lengthens announcement intervals rather than retry storms (aligns with DISC-061 radio cost).
  5. Loss statistics feed the observability events in 15-observability, never the UI directly (new rule).
- **Data:** Loss counters in memory.
- **API and events:** Observability events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** LSYN-011, DISC-061.
- **Acceptance:**
  - [ ] Retransmitted chunks never double-apply.
- **Test plan:** Loss injection at 1, 10 and 30 percent.
- **Sources:** Thresholds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-078 Intermittent connectivity session survival

- **Parent / sub-features:** LSYN-011, LSYN-005.
- **What it does:** How long a session survives link drops and what happens after.
- **Rules and edge cases:**
  1. A session survives link drops shorter than 60 seconds (proposal) without user-visible failure; resume continues from the last checkpoint (LSYN-081).
  2. Drops beyond the survival window end the session cleanly; auto-sync (LSYN-005) schedules the next attempt (new rule).
  3. Each device applies its own survival window independently; asymmetric windows never deadlock because checkpoint resume is idempotent (new rule).
  4. Flapping links (more than 5 drops in 5 minutes, proposal) mark the peer unstable and back off per LSYN-083 (new rule).
  5. The indicator shows syncing state during survival waits, not an error (aligns with 14-sync-status-ui).
- **Data:** Survival timers in memory.
- **API and events:** None.
- **UI:** Indicator state.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-005, LSYN-011, LSYN-081, LSYN-083.
- **Acceptance:**
  - [ ] A 30-second drop resumes invisibly; a 5-minute drop reschedules.
- **Test plan:** Scripted link drops of 10 s, 60 s and 300 s.
- **Sources:** Windows are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator text localized.

### LSYN-079 Captive portal interaction

- **Parent / sub-features:** LSYN-078.
- **What it does:** Sync behavior on networks behind captive portals.
- **Rules and edge cases:**
  1. A captive portal on the LAN does not block device-to-device sync between peers already reachable by link-local addressing.
  2. Discovery announcements continue during portal captivity; portal state affects only internet-dependent fallbacks (new rule).
  3. The app never auto-opens the portal login page; portal handling is the OS's job (new rule).
  4. If all peers sit behind a portal-blocked subnet boundary, sync waits and the indicator shows the waiting state, never an error (new rule).
  5. Portal detection itself is not implemented in-app; the app reacts to reachability changes only (unverified which platforms expose portal state).
- **Data:** None.
- **API and events:** Reachability events.
- **UI:** Indicator waiting state.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** LSYN-078.
- **Acceptance:**
  - [ ] Link-local peers keep syncing behind a portal.
- **Test plan:** Portal simulation in the network test rig.
- **Sources:** Portal API availability unverified per platform.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Waiting text localized.

### LSYN-080 Metered and budgeted networks

- **Parent / sub-features:** LSYN-005, LSYN-012.
- **What it does:** How sync treats metered connections.
- **Rules and edge cases:**
  1. On OS-flagged metered connections, auto-sync (LSYN-005) defers unless the user enabled metered sync in settings (aligns with 11-settings).
  2. Manual sync always runs on metered networks; explicit user intent overrides the deferral (new rule).
  3. The metered flag is re-read before every session start; a mid-session change applies to the next session only (new rule).
  4. Roaming counts as metered regardless of OS flags (proposal).
  5. Byte accounting per session (LSYN-012) still applies; metered deferral is a scheduling rule, not a size rule (new rule).
- **Data:** Metered flag read at session start.
- **API and events:** None.
- **UI:** Settings toggle.
- **Repo placement:** `packages/core/src/local-sync/auto-sync.ts` (`new`).
- **Dependencies:** LSYN-005, LSYN-012.
- **Acceptance:**
  - [ ] Auto-sync defers on metered; manual sync never defers.
- **Test plan:** Metered flag simulation per platform.
- **Sources:** Metered APIs unverified per platform version.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings strings localized.

### LSYN-081 Partial transfer resume checkpoints

- **Parent / sub-features:** LSYN-011.
- **What it does:** Chunk checkpoints that let interrupted transfers resume.
- **Rules and edge cases:**
  1. Large payloads transfer in fixed-size chunks (proposal 256 KB) with a checkpoint per acknowledged chunk.
  2. Resume restarts from the last acknowledged chunk, never the whole payload (new rule).
  3. Checkpoints live in memory only; a crashed session restarts the payload from the last persisted vault state (new rule).
  4. A payload whose content changed between interruption and resume restarts from zero, detected by content hash (new rule).
  5. Checkpoint overhead counts toward the session byte budget (LSYN-012) (new rule).
- **Data:** Checkpoint offsets in memory.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transfer.ts` (`new`).
- **Dependencies:** LSYN-011, LSYN-012.
- **Acceptance:**
  - [ ] Resume continues from the last chunk, not from zero.
- **Test plan:** Kill mid-transfer at 10, 50 and 90 percent.
- **Sources:** Chunk size is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-082 Bandwidth adaptation

- **Parent / sub-features:** LSYN-012.
- **What it does:** Rate adaptation so sync does not crowd out other network use.
- **Rules and edge cases:**
  1. Transfer rate starts conservative and ramps while loss stays under 1 percent (proposal).
  2. Local links have no hard rate cap; adaptation protects interactive use of the same network, not the link itself (new rule).
  3. On links shared with video calls, sync yields; the test matrix includes a concurrent-call scenario (new rule).
  4. Adaptation never drops below a floor of one chunk per 10 seconds (proposal); below that the session pauses per LSYN-011 (new rule).
  5. Rate decisions are per session; two sessions to two peers adapt independently (new rule).
- **Data:** Rate state in memory.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transfer.ts` (`new`).
- **Dependencies:** LSYN-011, LSYN-012.
- **Acceptance:**
  - [ ] Rate ramps on clean links and floors under contention.
- **Test plan:** Concurrent traffic simulation.
- **Sources:** Thresholds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-083 Retry and backoff policy

- **Parent / sub-features:** LSYN-005.
- **What it does:** Backoff between failed session attempts.
- **Rules and edge cases:**
  1. Failed attempts retry with exponential backoff: 30 s, 2 min, 10 min, capped at 1 hour (proposal).
  2. Backoff resets on any successful session with that peer (new rule).
  3. Manual sync bypasses backoff; the retry counter still records the attempt (new rule).
  4. Backoff state persists across restarts in the sync-state store (new migration, number assigned at implementation) (new rule).
  5. A peer in backoff still accepts inbound sessions; backoff throttles outbound attempts only (new rule).
- **Data:** Retry counters persisted per peer.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/auto-sync.ts` (`new`).
- **Dependencies:** LSYN-005.
- **Acceptance:**
  - [ ] Backoff sequence and cap hold across restarts.
- **Test plan:** Forced failures with clock control.
- **Sources:** Sequence is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
