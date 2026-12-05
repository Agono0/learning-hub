# 26. Local sync: multi-peer topology edge cases

**Status:** reachable - `packages/core/src/local-sync/session.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per topology failure mode. Multi-peer basics live in 21-multi-peer; these entries cover what happens with three or more devices in motion.

### LSYN-151 Star topology behavior

- **Parent / sub-features:** 21-multi-peer.
- **What it does:** Many devices syncing through one always-on device.
- **Rules and edge cases:**
  1. Any device may act as the hub; the protocol does not designate one (new rule).
  2. Hub disappearance shifts flows to remaining peers without user action (new rule).
  3. Hub congestion is bounded by per-peer session caps (DISC-143) (new rule).
  4. The device list never labels a device as hub; topology is emergent (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** DISC-143.
- **Acceptance:**
  - [ ] Hub loss reroutes within one auto-sync window.
- **Test plan:** Hub-removal rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-152 Transitive sync correctness

- **Parent / sub-features:** LSYN-151.
- **What it does:** A syncs with B, B syncs with C; A and C never meet.
- **Rules and edge cases:**
  1. Changes propagate transitively with identical outcomes; path never changes merge results (aligns with LSYN-103) (new rule).
  2. Echo suppression (LSYN-105) prevents re-delivery loops in transitive paths (new rule).
  3. Tombstones propagate transitively with the same guarantees (LSYN-123) (new rule).
  4. Convergence testing includes a never-meeting A-C pair (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-103, LSYN-105, LSYN-123.
- **Acceptance:**
  - [ ] Never-meeting pairs converge via a middle device.
- **Test plan:** Three-device transitive rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-153 Partition healing

- **Parent / sub-features:** LSYN-152.
- **What it does:** Two device groups that sync internally, then reunite.
- **Rules and edge cases:**
  1. Reunion after partition triggers ordinary reconciliation; partitions need no special markers (new rule).
  2. Conflicting changes made during the partition resolve per 12-merge-rules (new rule).
  3. Healing is incremental by cursor; full re-sync is never required after a partition (new rule).
  4. Long partitions (beyond tombstone retention) reconcile fully per LSYN-119 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-119, LSYN-152.
- **Acceptance:**
  - [ ] Partitioned groups reconverge without duplication.
- **Test plan:** Split-and-reunite rig.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-154 Peer prioritization under contention

- **Parent / sub-features:** LSYN-151.
- **What it does:** Which peer syncs first when capacity is limited.
- **Rules and edge cases:**
  1. Priorities: manual sync target first, then most-recently-used, then last-seen order (aligns with LSYN-099) (new rule).
  2. Starvation protection: every reachable peer gets a session within 1 hour (proposal) (new rule).
  3. Priority never preempts a running session (new rule).
  4. Priorities are local to each device; no global coordinator exists (new rule).
- **Data:** Peer priority queue.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/auto-sync.ts` (`new`).
- **Dependencies:** LSYN-099, LSYN-151.
- **Acceptance:**
  - [ ] No peer starves beyond the window.
- **Test plan:** Many-peer contention rig.
- **Sources:** Starvation window is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-155 Session scheduling fairness

- **Parent / sub-features:** LSYN-154.
- **What it does:** Keeping one peer from monopolizing sync time.
- **Rules and edge cases:**
  1. Sessions to one peer cap at 50 percent of sync time (proposal) when others wait (new rule).
  2. Fairness accounting is per-hour rolling, in memory (new rule).
  3. Manual sync is exempt from fairness caps (new rule).
  4. Fairness never interrupts mid-chunk; yields happen at chunk boundaries (new rule).
- **Data:** Rolling time counters.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/auto-sync.ts` (`new`).
- **Dependencies:** LSYN-154.
- **Acceptance:**
  - [ ] Waiting peers get scheduled despite a chatty peer.
- **Test plan:** Chatty-peer simulation.
- **Sources:** Cap is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-156 Reconnect thundering herd

- **Parent / sub-features:** LSYN-154.
- **What it does:** Many devices rejoining a network at once.
- **Rules and edge cases:**
  1. Session starts jitter by up to 30 seconds (proposal) to spread load after mass reconnect (new rule).
  2. Discovery bursts after network changes follow the DISC-015 duty cycle, not a free-for-all (new rule).
  3. The LAN server accepts connections up to its cap and queues beyond it, never crashes (new rule).
  4. Herd scenarios are part of soak testing (37-release-testing) (new rule).
- **Data:** Jitter state.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/auto-sync.ts` (`new`).
- **Dependencies:** DISC-015, LSYN-154.
- **Acceptance:**
  - [ ] Mass reconnect settles without meltdown.
- **Test plan:** Simultaneous rejoin rig.
- **Sources:** Jitter is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-157 Split-brain prevention for settings

- **Parent / sub-features:** LSYN-136.
- **What it does:** Settings diverging across a partition.
- **Rules and edge cases:**
  1. Synced settings carry version vectors so divergence is detectable (new rule).
  2. Diverged settings resolve per LSYN-136 rules; no human merge UI exists for settings (new rule).
  3. Security-relevant settings never resolve to the weaker value on conflict (aligns with LSYN-138 rule 3) (new rule).
  4. Divergence events log with setting keys only, never values (new rule).
- **Data:** Setting version vectors.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/settings.ts` (`new`).
- **Dependencies:** LSYN-136, LSYN-138.
- **Acceptance:**
  - [ ] Partitioned settings converge deterministically.
- **Test plan:** Partitioned setting changes.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-158 Device count telemetry

- **Parent / sub-features:** LSYN-133.
- **What it does:** Measuring real-world topology sizes.
- **Rules and edge cases:**
  1. Telemetry records device counts per vault as a number only (aligns with LSYN-040) (new rule).
  2. Counts feed capacity planning for the DISC-129 bound reviews (new rule).
  3. No per-device identifiers appear in topology telemetry (new rule).
  4. Counts aggregate daily, not per session (new rule).
- **Data:** Aggregated counts.
- **API and events:** Telemetry events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/telemetry.ts` (`new`).
- **Dependencies:** DISC-129, LSYN-133.
- **Acceptance:**
  - [ ] Topology telemetry carries counts only.
- **Test plan:** Telemetry capture review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
