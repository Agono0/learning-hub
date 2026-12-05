# 26. Local sync: conflict storms and concurrent editing

**Status:** reachable - `packages/core/src/local-sync/session.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per concurrency failure mode. Merge semantics live in 12-merge-rules; these entries cover the operational behavior when conflicts pile up.

### LSYN-103 Simultaneous edit convergence

- **Parent / sub-features:** 12-merge-rules.
- **What it does:** Convergence when two devices edit the same item at once.
- **Rules and edge cases:**
  1. Two devices editing the same item concurrently converge to identical content on both after one session, for CRDT types (aligns with 12-merge-rules).
  2. Last-writer-wins fields converge after one session using the skew rules in LSYN-084 (new rule).
  3. Convergence is verified by content hash equality, not by field comparison order (new rule).
  4. A session that ends mid-merge leaves both sides resumable; the next session completes the merge (new rule).
- **Data:** Merge state per item.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-084.
- **Acceptance:**
  - [ ] Concurrent edits converge in one session.
- **Test plan:** Simultaneous edit rig from 20-testing-hooks.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-104 Conflict accumulation while offline

- **Parent / sub-features:** LSYN-103.
- **What it does:** Behavior when a device accumulates days of offline changes.
- **Rules and edge cases:**
  1. Offline accumulation is unbounded by policy; storage pressure rules (LSYN-093) are the only limit (new rule).
  2. Reconnection after long offline runs a reconciliation pass sized by the byte budget per session (LSYN-012), spanning multiple sessions if needed (new rule).
  3. The indicator shows remaining reconciliation work honestly, including multi-session backlog (new rule).
  4. Conflict resolution for accumulated changes follows the same rules as live conflicts; age never changes semantics (new rule).
- **Data:** Backlog counters.
- **API and events:** None.
- **UI:** Indicator backlog state.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-012, LSYN-093, LSYN-103.
- **Acceptance:**
  - [ ] A 7-day offline backlog reconciles without special handling.
- **Test plan:** Large generated backlog, reconnect, verify.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator text localized.

### LSYN-105 Merge storm rate limiting

- **Parent / sub-features:** LSYN-103.
- **What it does:** Preventing merge loops between three or more devices.
- **Rules and edge cases:**
  1. A change that merges cleanly never re-triggers sync to other peers; merge output is marked merged, not new (new rule).
  2. Echo suppression uses content hashes; identical content never re-sends regardless of path taken (new rule).
  3. If more than 10 merge rounds (proposal) occur for one item in a minute, syncing that item pauses and logs an anomaly (new rule).
  4. Anomaly pauses surface in observability only; the UI stays on ordinary sync states (new rule).
- **Data:** Round counters in memory.
- **API and events:** Observability anomaly event.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-103.
- **Acceptance:**
  - [ ] Three-device topologies never loop.
- **Test plan:** Three-device concurrent edit rig.
- **Sources:** Round threshold is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-106 Delete versus edit conflicts

- **Parent / sub-features:** LSYN-103.
- **What it does:** One device deletes while another edits.
- **Rules and edge cases:**
  1. Delete-versus-edit resolves by the merge rules in 12-merge-rules; this entry owns the UX surface (new rule).
  2. When deletion wins, the other device's edit survives in version history per the retention rules (23-data-lifecycle) (new rule).
  3. When the edit wins, the item reappears on the deleting device; no prompt, since conflicts are automatic (aligns with 12-merge-rules) (new rule).
  4. Mass deletion (folder purge) versus edits resolves item by item with the same rule (new rule).
- **Data:** Version history entries.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-103.
- **Acceptance:**
  - [ ] Delete-edit conflicts resolve per rule with history intact.
- **Test plan:** Scripted delete-versus-edit per outcome.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-107 Conflict during vault encryption key rotation

- **Parent / sub-features:** LSYN-103.
- **What it does:** Sync behavior while a vault re-keys.
- **Rules and edge cases:**
  1. Key rotation pauses outbound sessions for that vault; inbound sessions complete then pause (new rule).
  2. Peers see the pause as ordinary waiting, never an error (new rule).
  3. Sessions resume after rotation with full reconciliation, since ciphertext changes are wholesale (new rule).
  4. Rotation never runs concurrently on two devices for one vault; the device list elects the rotator (new rule).
- **Data:** Rotation state per vault.
- **API and events:** None.
- **UI:** Waiting state.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-103.
- **Acceptance:**
  - [ ] Rotation never splits or duplicates data.
- **Test plan:** Rotation mid-backlog.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Waiting text localized.

### LSYN-108 Conflict telemetry limits

- **Parent / sub-features:** LSYN-105.
- **What it does:** What conflict telemetry may contain.
- **Rules and edge cases:**
  1. Conflict telemetry records counts, types and outcomes, never content (aligns with the LSYN-040 privacy rules) (new rule).
  2. Item identifiers in telemetry are hashed with a per-install salt (new rule).
  3. Telemetry opt-out (15-observability settings) silences conflict telemetry too (new rule).
  4. Retention of conflict telemetry follows 23-data-lifecycle (new rule).
- **Data:** Telemetry records.
- **API and events:** Telemetry events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-105.
- **Acceptance:**
  - [ ] Telemetry carries no content or raw identifiers.
- **Test plan:** Telemetry capture review.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-109 Large-item conflict handling

- **Parent / sub-features:** LSYN-103, LSYN-081.
- **What it does:** Conflicts on items bigger than memory-friendly sizes.
- **Rules and edge cases:**
  1. Large items merge by field, not whole-item replacement, where the format supports it (new rule).
  2. Whole-item conflicts on large items duplicate neither copy in transfer; the loser ships as a history entry only (new rule).
  3. Chunked transfer (LSYN-081) applies to conflict payloads unchanged (new rule).
  4. Items above the large threshold (proposal 10 MB) show merge progress in the indicator (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Merge progress.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-081, LSYN-103.
- **Acceptance:**
  - [ ] Large-item conflicts never duplicate transfer.
- **Test plan:** Large binary-note conflict rig.
- **Sources:** Threshold is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator text localized.

### LSYN-110 Conflict-free guarantee verification

- **Parent / sub-features:** LSYN-103.
- **What it does:** The test gate that proves convergence claims.
- **Rules and edge cases:**
  1. Property tests generate random concurrent edit sequences and assert hash-equality convergence (new rule).
  2. The property suite runs in CI on every sync-code change (new rule).
  3. A convergence failure blocks release until fixed or the spec changes (new rule).
  4. Seeds of past failures stay in the test suite as regressions (new rule).
- **Data:** Test seeds.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/tests/` (`unknown`).
- **Dependencies:** LSYN-103.
- **Acceptance:**
  - [ ] Property suite green on every merge change.
- **Test plan:** This entry is the test plan.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.
