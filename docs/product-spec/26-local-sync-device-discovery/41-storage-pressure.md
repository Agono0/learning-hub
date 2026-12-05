# 26. Local sync: storage pressure

**Status:** reachable - `packages/core/src/local-sync/attachments.ts` exists and the import graph reaches it; `packages/core/tests/local-sync-session.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per storage failure mode. Storage locations live in folder 25, 11-storage-locations; web quotas in folder 25, 36-web-storage-limits. These entries cover what sync does when disk space runs out.

### LSYN-093 Low disk space preflight

- **Parent / sub-features:** LSYN-012.
- **What it does:** Free-space check before a session starts.
- **Rules and edge cases:**
  1. Before a session, the device checks free space against a floor of twice the largest expected payload (proposal); below the floor, the session defers.
  2. The deferral surfaces in settings with the needed and available bytes (new rule).
  3. Preflight reads the filesystem free-space API; it never estimates by probing writes (unverified per platform) (new rule).
  4. Peers are told the session deferred for storage so their indicators show waiting, not error (new rule).
- **Data:** None persisted.
- **API and events:** Deferred-session event to peers.
- **UI:** Settings storage notice.
- **Repo placement:** `packages/core/src/local-sync/session.ts` (`new`).
- **Dependencies:** LSYN-012.
- **Acceptance:**
  - [ ] Sessions defer below the floor with a clear notice.
- **Test plan:** Fill test volume to below the floor.
- **Sources:** Floor is a proposal; free-space APIs unverified.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Notice text localized.

### LSYN-094 Mid-sync disk full

- **Parent / sub-features:** LSYN-093, LSYN-081.
- **What it does:** Atomic abort when the disk fills during a transfer.
- **Rules and edge cases:**
  1. A write failure from a full disk aborts the session atomically; partial payloads roll back to the last checkpoint (LSYN-081) (new rule).
  2. The abort is reported as a storage error, distinct from network failure, in the indicator and observability (new rule).
  3. After cleanup frees space, auto-sync (LSYN-005) retries on its next window without user action (new rule).
  4. The vault never deletes user data to make room; only sync temp files are reclaimed (new rule).
- **Data:** None.
- **API and events:** Storage-error event.
- **UI:** Indicator storage error.
- **Repo placement:** `packages/core/src/local-sync/transfer.ts` (`new`).
- **Dependencies:** LSYN-005, LSYN-081, LSYN-093.
- **Acceptance:**
  - [ ] Disk-full aborts roll back cleanly and retry later.
- **Test plan:** Disk-full injection mid-transfer.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Error text localized.

### LSYN-095 Temp file lifecycle

- **Parent / sub-features:** LSYN-094.
- **What it does:** How sync temp files are created and removed.
- **Rules and edge cases:**
  1. Sync temp files live under a dedicated temp directory named in folder 25, 11-storage-locations (new rule).
  2. Every temp file older than 24 hours (proposal) is deleted at app start (new rule).
  3. Temp files count in the storage indicator so users see sync's real footprint (new rule).
  4. A crash leaves temp files behind; startup cleanup, not crash-time code, owns removal (new rule).
- **Data:** Temp files on disk.
- **API and events:** None.
- **UI:** Storage indicator line.
- **Repo placement:** `packages/core/src/local-sync/transfer.ts` (`new`).
- **Dependencies:** LSYN-094.
- **Acceptance:**
  - [ ] Startup cleanup removes stale temp files.
- **Test plan:** Crash with temp files present, restart, verify cleanup.
- **Sources:** Age threshold is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Indicator strings localized.

### LSYN-096 Cache eviction policy

- **Parent / sub-features:** LSYN-093.
- **What it does:** What gets evicted when space runs low.
- **Rules and edge cases:**
  1. Cached thumbnails and preview blobs evict least-recently-used under storage pressure (new rule).
  2. Eviction never touches original user content or unsynced changes (new rule).
  3. Eviction targets a watermark: free space above the LSYN-093 floor plus 10 percent (proposal) (new rule).
  4. Evicted content re-fetches on demand from peers; a missing peer leaves a placeholder, never an error state (new rule).
- **Data:** LRU metadata persisted.
- **API and events:** None.
- **UI:** Placeholder for evicted content.
- **Repo placement:** `packages/core/src/local-sync/cache.ts` (`new`).
- **Dependencies:** LSYN-093.
- **Acceptance:**
  - [ ] Eviction frees to the watermark without touching user content.
- **Test plan:** Pressure simulation with cache present.
- **Sources:** Watermark is a proposal.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Placeholder text localized.

### LSYN-097 Quota accounting per device

- **Parent / sub-features:** LSYN-093.
- **What it does:** How storage quotas are tracked per device.
- **Rules and edge cases:**
  1. Each device tracks its own storage use; no shared quota exists across peers (new rule).
  2. Web app storage follows the browser quota rules in folder 25, 36-web-storage-limits; local sync defers to them (new rule).
  3. Quota warnings come from the platform layers (PLAT-165; storage locations family PLAT-160); sync reacts, it does not warn itself (new rule).
  4. Telemetry records storage-pressure events without file names or content (aligns with the LSYN-040 privacy rules) (new rule).
- **Data:** Usage counters persisted.
- **API and events:** Telemetry events.
- **UI:** None.
- **Repo placement:** `packages/core/src/local-sync/cache.ts` (`new`).
- **Dependencies:** LSYN-093.
- **Acceptance:**
  - [ ] Per-device accounting matches observed usage.
- **Test plan:** Known-content sync with counter verification.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### LSYN-098 Attachment fetch under pressure

- **Parent / sub-features:** LSYN-096.
- **What it does:** Lazy attachment fetching when space is tight.
- **Rules and edge cases:**
  1. Attachment blobs fetch lazily; storage pressure defers non-essential fetches (new rule).
  2. A deferred fetch shows a placeholder with a manual retry action (new rule).
  3. Fetches resume automatically when free space recovers above the watermark (LSYN-096) (new rule).
  4. Open-in-place of an unfetched attachment triggers an immediate fetch attempt; explicit user action bypasses the deferral (new rule).
- **Data:** Deferred-fetch flags.
- **API and events:** None.
- **UI:** Placeholder with retry.
- **Repo placement:** `packages/core/src/local-sync/attachments.ts` (`new`).
- **Dependencies:** LSYN-096.
- **Cross-references:** Overlapping but distinct: LSYN-232 cover the same scenario from their own edge-file angles; this entry is canonical for the general case (recorded in the duplicate-reconciliation pass).
- **Acceptance:**
  - [ ] Deferred fetches resume after space recovers.
- **Test plan:** Pressure, recover, verify auto-resume.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Placeholder and action strings localized.
