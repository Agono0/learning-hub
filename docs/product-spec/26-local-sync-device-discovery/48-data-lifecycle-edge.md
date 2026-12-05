# 26. Local sync: data lifecycle edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per lifecycle failure mode. Base lifecycle rules live in 23-data-lifecycle; these entries cover retention, cleanup and propagation failures.

### LSYN-119 Tombstone retention under churn

- **Parent / sub-features:** 23-data-lifecycle.
- **What it does:** How long deletion markers must survive.
- **Rules and edge cases:**
  1. Tombstones live at least 90 days (proposal) so rarely-connected devices still learn deletions (new rule).
  2. Tombstone counts are bounded by a cap (proposal 100k); hitting the cap forces a coordinated compaction, never silent loss (new rule).
  3. Compaction requires all active devices to have synced past the compacted point (new rule).
  4. A device unseen longer than tombstone retention re-syncs as a full reconciliation (aligns with LSYN-090) (new rule).
- **Data:** Tombstone records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-090.
- **Acceptance:**
  - [ ] Deletions propagate to devices offline for under 90 days.
- **Test plan:** Offline-for-89-days device reconnect.
- **Sources:** Thresholds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-120 Orphan blob garbage collection

- **Parent / sub-features:** LSYN-119.
- **What it does:** Removing attachment blobs no item references.
- **Rules and edge cases:**
  1. Blobs with no referencing item and no in-flight transfer are collectable (new rule).
  2. Collection runs only when idle and never during active sessions (new rule).
  3. A blob referenced by a peer's unsynced item is protected by the tombstone window (LSYN-119) (new rule).
  4. Collection is incremental and interruptible; partial runs leave consistent state (new rule).
- **Data:** Blob reference counts.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/attachments.ts` (`new`).
- **Dependencies:** LSYN-119.
- **Acceptance:**
  - [ ] Collection never removes referenced or in-flight blobs.
- **Test plan:** Orphan generation and collection run.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-121 History pruning bounds

- **Parent / sub-features:** 23-data-lifecycle.
- **What it does:** How version history shrinks.
- **Rules and edge cases:**
  1. History keeps at least 30 days and at least 10 versions per item (proposal); both bounds must be exceeded to prune (new rule).
  2. Pruning never removes the version that resolved a known conflict (new rule).
  3. Storage pressure (LSYN-096) may tighten the day bound, never the version-count bound (new rule).
  4. Pruning events log counts only (new rule).
- **Data:** History entries.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/db/src/` history layer (`unknown`).
- **Dependencies:** LSYN-096, LSYN-119.
- **Acceptance:**
  - [ ] Pruning respects both bounds always.
- **Test plan:** Synthetic history growth and prune.
- **Sources:** Bounds are proposals.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-122 Vault compaction coordination

- **Parent / sub-features:** LSYN-119.
- **What it does:** Multi-device agreement before dropping old state.
- **Rules and edge cases:**
  1. Compaction requires every active device to acknowledge the compaction point (new rule).
  2. Stale devices (LSYN-091) do not block compaction; they reconcile fully on return (new rule).
  3. Compaction runs on one elected device at a time, election per the device list order (new rule).
  4. A device that missed compaction entirely reconciles as new (aligns with LSYN-090) (new rule).
- **Data:** Compaction acknowledgments.
- **API and events:** Compaction control messages.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-090, LSYN-091, LSYN-119.
- **Acceptance:**
  - [ ] Compaction never strands an active device.
- **Test plan:** Multi-device compaction scenario.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-123 Deletion propagation failure

- **Parent / sub-features:** LSYN-119.
- **What it does:** What happens when a deletion never reaches a device.
- **Rules and edge cases:**
  1. A device that missed a deletion receives it as a tombstone on its next reconciliation, however late (new rule).
  2. A resurrected item (edit after missed deletion) follows delete-versus-edit rules (LSYN-106) (new rule).
  3. Users can force a full reconciliation from settings when propagation looks wrong (new rule).
  4. Forced reconciliation is rate-limited (proposal once per hour) to prevent churn (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Settings action.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-106, LSYN-119.
- **Acceptance:**
  - [ ] Late deletions still land via tombstones.
- **Test plan:** Delayed tombstone delivery.
- **Sources:** Rate limit is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Settings strings localized.

### LSYN-124 Export before destructive actions

- **Parent / sub-features:** LSYN-123.
- **What it does:** Offering export before irreversible cleanup.
- **Rules and edge cases:**
  1. Bulk deletion flows offer an export-first path (new rule).
  2. Export format and rules follow the export entries in folder 25 (20-file-handling) (new rule).
  3. Skipping export requires an explicit second confirmation (new rule).
  4. Export-before-delete never blocks sync; it is a local UX gate (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Export offer in deletion flows.
- **Repo placement:** Shared UI (`unknown`).
- **Dependencies:** LSYN-123.
- **Acceptance:**
  - [ ] Every bulk deletion offers export first.
- **Test plan:** Bulk delete UX walkthrough.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flow strings localized.

### LSYN-125 Retention clock skew interaction

- **Parent / sub-features:** LSYN-119, LSYN-084.
- **What it does:** Retention decisions under clock skew.
- **Rules and edge cases:**
  1. Retention ages compute from monotonic receipt times plus wall timestamps, taking the conservative (later) bound (new rule).
  2. Skewed devices never cause premature tombstone collection; LSYN-119's window absorbs skew up to its length (new rule).
  3. Skew beyond the retention window marks the device stale instead of corrupting retention decisions (new rule).
  4. Retention logging uses UTC dates only (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/merge.ts` (`new`).
- **Dependencies:** LSYN-084, LSYN-119.
- **Acceptance:**
  - [ ] Skew never collects early.
- **Test plan:** Skewed-clock retention simulation.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-126 Vault size reporting honesty

- **Parent / sub-features:** LSYN-097.
- **What it does:** What the storage indicator counts.
- **Rules and edge cases:**
  1. The indicator counts vault data, temp files, cache and history separately (new rule).
  2. Counts are measured, not estimated; sampling is not allowed for user-facing numbers (new rule).
  3. Shared blobs count once, with dedup explained in the UI copy (new rule).
  4. Counts refresh on demand and after every collection run (LSYN-120) (new rule).
- **Data:** Usage counters.
- **API and events:** None.
- **UI:** Storage indicator breakdown.
- **Repo placement:** `packages/core/src/local-sync/cache.ts` (`new`).
- **Dependencies:** LSYN-097, LSYN-120.
- **Acceptance:**
  - [ ] Reported usage matches measured disk usage.
- **Test plan:** Known-content measurement check.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Breakdown labels localized.
