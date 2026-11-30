# 26. Local sync: poor-network edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per poor-network failure mode. Basics live in 38-poor-networks (LSYN-076..083); these entries cover extreme latency, loss patterns, portal behavior, metering and adaptation boundaries.

### DISC-220 Extreme latency links

- **Parent / sub-features:** 38-poor-networks.
- **What it does:** Links with seconds of round-trip time.
- **Rules and edge cases:**
  1. Handshake timeouts scale with measured RTT beyond a floor (aligns with LSYN-076) (new rule).
  2. Interactive operations degrade to queued batch operations on extreme links (new rule).
  3. The status UI shows degraded state, never a spinner without explanation (new rule).
  4. Extreme latency persists in the transport memory (LSYN-127) for future selection (new rule).
- **Data:** RTT samples.
- **API and events:** None.
- **UI:** Degraded status.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** LSYN-076, LSYN-127.
- **Acceptance:**
  - [ ] Extreme latency degrades gracefully.
- **Test plan:** Latency injection tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.

### DISC-221 Bursty packet loss

- **Parent / sub-features:** LSYN-077.
- **What it does:** Loss arriving in bursts, not evenly.
- **Rules and edge cases:**
  1. Retransmission policy distinguishes burst loss from congestion (aligns with LSYN-077) (new rule).
  2. Burst loss reduces chunk size per LSYN-129 before reducing rate (new rule).
  3. Sustained burst loss above a threshold (proposal: 20 percent over 30s) triggers transport fallback (aligns with LSYN-127) (new rule).
  4. Loss patterns feed LSYN-133 metrics (new rule).
- **Data:** Loss samples.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** LSYN-077, LSYN-127, LSYN-129, LSYN-133.
- **Acceptance:**
  - [ ] Burst loss adapts without session failure.
- **Test plan:** Burst-loss simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-222 Captive portal mid-session

- **Parent / sub-features:** LSYN-079.
- **What it does:** A portal appearing after the session started.
- **Rules and edge cases:**
  1. Portal detection mid-session pauses sync and shows the portal state (aligns with LSYN-079) (new rule).
  2. HTTP probe failures distinguish portals from peer death (aligns with DISC-103 rules) (new rule).
  3. After portal login, sessions resume from checkpoints per LSYN-081 (new rule).
  4. Portal flapping (appearing repeatedly) falls back to offline state without notification spam (new rule).
- **Data:** Portal state.
- **API and events:** Probe results.
- **UI:** Portal notice.
- **Repo placement:** `packages/core/src/local-sync/reachability.ts` (`new`).
- **Dependencies:** LSYN-079, LSYN-081, DISC-103.
- **Acceptance:**
  - [ ] Portals never masquerade as data loss.
- **Test plan:** Portal simulation mid-transfer.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice localized.

### DISC-223 Metered budget enforcement

- **Parent / sub-features:** LSYN-080.
- **What it does:** Hard data budgets on metered links.
- **Rules and edge cases:**
  1. User-set budgets (proposal: per-day MB) cap background sync bytes (aligns with LSYN-080) (new rule).
  2. User-initiated syncs may exceed budgets after a confirmation naming the size (new rule).
  3. Budget exhaustion pauses background sync with a settings-visible state (new rule).
  4. Budget counters reset on the user's cycle and survive restarts (new rule).
- **Data:** Budget counters.
- **API and events:** None.
- **UI:** Budget settings and state.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** LSYN-080.
- **Acceptance:**
  - [ ] Budgets are never exceeded silently.
- **Test plan:** Budget boundary tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings localized.

### DISC-224 Checkpoint granularity under loss

- **Parent / sub-features:** LSYN-081.
- **What it does:** How much work a resume can lose.
- **Rules and edge cases:**
  1. Checkpoints persist at chunk boundaries, bounded to lose at most one chunk (aligns with LSYN-081) (new rule).
  2. Checkpoint writes are atomic; a torn checkpoint discards to the previous one (new rule).
  3. Resume validates checkpoints against the peer's state before continuing (new rule).
  4. Checkpoint storage overhead stays under a budget (proposal: 1 percent of transfer size) (new rule).
- **Data:** Checkpoint records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transfer.ts` (`new`).
- **Dependencies:** LSYN-081.
- **Acceptance:**
  - [ ] Resume never repeats acknowledged data.
- **Test plan:** Torn-checkpoint recovery tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-225 Bandwidth adaptation oscillation

- **Parent / sub-features:** LSYN-082.
- **What it does:** Rate hunting up and down on unstable links.
- **Rules and edge cases:**
  1. Rate changes apply with hysteresis to avoid oscillation (aligns with LSYN-082) (new rule).
  2. Downward moves are immediate; upward moves are gradual (new rule).
  3. Oscillation detection (proposal: 5 direction changes per minute) pins the rate low for a cooldown (new rule).
  4. Rate decisions log with cause for diagnostics (new rule).
- **Data:** Rate history.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** LSYN-082.
- **Acceptance:**
  - [ ] Rates converge instead of hunting.
- **Test plan:** Oscillation simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### DISC-226 Backoff policy exhaustion

- **Parent / sub-features:** LSYN-083.
- **What it does:** Retries running out.
- **Rules and edge cases:**
  1. Backoff sequences end at a documented cap (proposal: 16 attempts over 1 hour) (aligns with LSYN-083) (new rule).
  2. Exhaustion moves the peer to unreachable state per DISC-103 with a next-attempt time (new rule).
  3. User-initiated retry resets the sequence immediately (new rule).
  4. Exhaustion events feed LSYN-133 metrics (new rule).
- **Data:** Retry state.
- **API and events:** None.
- **UI:** Unreachable state with retry.
- **Repo placement:** `packages/core/src/local-sync/transport.ts` (`new`).
- **Dependencies:** LSYN-083, LSYN-133, DISC-103.
- **Acceptance:**
  - [ ] Exhaustion is explicit and recoverable.
- **Test plan:** Exhaustion path tests.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Status localized.

### DISC-227 Poor-network test fixtures

- **Parent / sub-features:** 38-poor-networks, 20-testing-hooks.
- **What it does:** Reproducible bad-network profiles.
- **Rules and edge cases:**
  1. Named profiles (lossy, high-latency, portal, metered, flapping) exist in testing hooks (aligns with 20-testing-hooks) (new rule).
  2. Profiles compose (lossy plus latency) without combinatorial config (new rule).
  3. Profiles run in CI smoke tests for every transport (new rule).
  4. Profile parameters document expected behavior per profile (new rule).
- **Data:** Profile definitions.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/testing.ts` (`new`).
- **Dependencies:** LSYN-076, LSYN-077, LSYN-079.
- **Acceptance:**
  - [ ] Every poor-network mode has a reproducible fixture.
- **Test plan:** Fixture-driven test suite.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
