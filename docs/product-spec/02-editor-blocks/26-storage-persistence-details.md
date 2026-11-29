# 02.26 Document storage and persistence details (full template entries)

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Research: `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (offline and recovery concepts, verified where cited).

These entries cover how documents persist: the stored format, the local cache, size enforcement and recovery. Autosave triggers live in BLK-284, two-tab conflicts in BLK-285, windowing in BLK-287 (all pinned); this file owns what happens underneath them.

### BLK-368 The stored document format

- **Parent / sub-features:** BLK-002. Children: BLK-282 (schema versioning).
- **What it does:** the exact shape of a document at rest.
- **Rules and edge cases:**
  1. A document stores as one JSON value: `{ schemaVersion, blocks: {...}, roots: [...], props }` (proposal; the BLK-002 tree normalized by id, roots ordered).
  2. The stored form is the merged state, never a delta log (proposal; the sync lane owns operation logs, 09 lane, unknown there).
  3. Size guard: a document over the BLK-371 budget refuses the write with a typed error, never a truncated save (proposal; partial writes are corruption).
  4. Unknown fields survive load and save (BLK-282 rule 3's forward-compatibility rule, pinned at the storage layer too).
  5. The format serializes deterministically (stable key order, proposal; byte-equal states produce byte-equal files, which sync and tests rely on).
- **Data:** the document record (existing per BLK-002's family).
- **API and events:** load and save routes (existing paths, verify at implementation).
- **UI:** none.
- **Repo placement:** core `packages/core/src/blocks/storage.ts` (new), tests (new).
- **Dependencies:** BLK-002, BLK-282, BLK-371, sync lane (`unknown`).
- **Acceptance:**
  - [ ] Deterministic serialization test (same state, same bytes).
  - [ ] Oversize refusal test (no truncation).
  - [ ] Unknown-field survival test.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** fixtures include Arabic content (UTF-8 byte accounting).

### BLK-369 Local persistence and the offline cache

- **Parent / sub-features:** BLK-284. Children: BLK-332 (offline editing), BLK-370.
- **What it does:** documents cache on the device so the editor opens offline and instantly.
- **Rules and edge cases:**
  1. The cache stores: the last-merged document state, the pending offline queue (BLK-332), and the schema version it was written under (proposal; IndexedDB or the platform equivalent, decided at implementation, recorded).
  2. Opening a document renders from cache immediately, then reconciles with the server (proposal; the BLK-332 merge rules apply to the reconciliation).
  3. Cache writes are atomic per document (proposal; a crash mid-write leaves the previous good state, verified by a kill-during-write test).
  4. The cache evicts least-recently-used documents beyond a 200 MB device budget, never evicting documents with pending offline queues (proposal; pinned budget and rule).
  5. Logging out clears the cache completely (proposal; shared-device hygiene).
- **Data:** the cache store (device-local).
- **API and events:** none beyond sync.
- **UI:** none.
- **Repo placement:** web persistence layer (new), tests (new).
- **Dependencies:** BLK-284, BLK-332, BLK-368, BLK-370.
- **Acceptance:**
  - [ ] Kill-during-write atomicity test.
  - [ ] Eviction rules test (queue-holding documents survive).
  - [ ] Logout clearing test.
- **Test plan:** unit; integration.
- **Sources:** offline cache concepts per `gap2a-notion-airtable-recovery-conflict-offline.md` (ideas); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-370 Cache invalidation and version skew

- **Parent / sub-features:** BLK-369. Children: BLK-282.
- **What it does:** a cached document written by an older app version upgrades safely.
- **Rules and edge cases:**
  1. On load, a cache entry with an older schema version migrates through the BLK-282 migration chain before rendering (proposal; the same chain as server data, one implementation).
  2. A cache entry NEWER than the running app (rolled-back deployment) renders read-only with a banner instead of risking a downgrade write (proposal; BLK-113's presentation).
  3. Migration failures quarantine the entry: the editor falls back to the server state and keeps the bad entry for diagnostics, flagged in the DBS-279 family support info (proposal).
  4. Cache and server state compare by version vector, not timestamps (proposal; device clocks lie).
- **Data:** none.
- **API and events:** none.
- **UI:** the read-only banner.
- **Repo placement:** web persistence layer (new), tests (new).
- **Dependencies:** BLK-113, BLK-282, BLK-369, DBS-279.
- **Acceptance:**
  - [ ] Migration-chain test over fixture versions.
  - [ ] Newer-cache read-only test.
  - [ ] Quarantine fallback test.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the banner localizes.

### BLK-371 Document size budgets and enforcement

- **Parent / sub-features:** BLK-008. Children: BLK-368 rule 3.
- **What it does:** how big a document may grow, and what happens at the edge.
- **Rules and edge cases:**
  1. Budgets: 5,000 blocks soft (the BLK-287 windowing target), 20,000 blocks hard; 5 MB stored JSON hard (proposal; pinned numbers, aligned with BLK-115's performance budget).
  2. At the soft budget a hint suggests splitting the page (proposal; BLK-291's sub-page flows linked).
  3. At a hard budget the write refuses with a typed error naming the limit and the current size (BLK-368 rule 3, pinned); the user can still delete content (deletes always pass, proposal).
  4. Import and paste paths pre-check against the budget and refuse whole with the same error (BLK-221's family, proposal; no partial imports).
  5. Counters localize and use grapheme-aware block counts (proposal; the Arabic fixture in BLK-368).
- **Data:** none.
- **API and events:** typed size errors.
- **UI:** the hint and the error.
- **Repo placement:** core enforcement (new), web surfaces (new), tests (new).
- **Dependencies:** BLK-008, BLK-115, BLK-221, BLK-287, BLK-291, BLK-368.
- **Acceptance:**
  - [ ] Boundary tests at both budgets.
  - [ ] Deletes-always-pass test.
  - [ ] Import pre-check test.
- **Test plan:** unit.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** error text localizes.

### BLK-372 Attachment reference counting and cleanup

- **Parent / sub-features:** BLK-056. Children: DBS-187 (database file property cousin).
- **What it does:** uploaded files referenced by blocks get collected when the last reference dies.
- **Rules and edge cases:**
  1. Every asset reference lives in block props (BLK-056, pinned); a daily job counts references per asset (proposal; event-driven counting is the v2 optimization).
  2. An asset with zero references for 30 days deletes (proposal; the grace period covers undo and trash restores, DBS-226 family).
  3. Trashed blocks still count as references until purge (proposal; trash restore must never find a missing file).
  4. The cleanup job logs deletions and refuses to run over 1,000 deletions without a human flag review (proposal; a runaway cleanup is a data-loss bug).
  5. Shared assets (synced blocks, BLK-061 family, and templates, DBS-075 family) count every instance's reference (proposal).
- **Data:** the reference counts (derived).
- **API and events:** the cleanup job (backend, proposal).
- **UI:** none.
- **Repo placement:** backend job (new), core counting (new), tests (new).
- **Dependencies:** BLK-056, BLK-061, DBS-075, DBS-187, DBS-226.
- **Acceptance:**
  - [ ] Grace-period test.
  - [ ] Trash-reference test.
  - [ ] Runaway guard test.
- **Test plan:** unit with fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-373 Page-level export formats

- **Parent / sub-features:** BLK-009. Children: BLK-160 (Markdown), BLK-114 (print).
- **What it does:** the complete list of ways a page leaves the app.
- **Rules and edge cases:**
  1. Formats: Markdown (BLK-160 family, pinned), print and PDF via the print path (BLK-114, pinned), HTML export (proposal; self-contained single file, images as data URLs up to 10 MB total, then linked files in a folder).
  2. Every format carries the BLK-322 family report of what degraded (proposal; one report shape).
  3. Export includes sub-pages only on explicit choice (proposal; the dialog offers "this page" versus "with sub-pages, depth N").
  4. RTL pages export with direction metadata preserved (BLK-320's envelope for Markdown, dir attributes for HTML, pinned).
  5. Export of a page the user can read but not export (DBS-254's family, coordinate) refuses with the permission message (proposal).
- **Data:** none.
- **API and events:** export endpoints (proposal).
- **UI:** the export dialog.
- **Repo placement:** core exporters (new), web dialog (new), tests (new).
- **Dependencies:** BLK-009, BLK-114, BLK-160, BLK-291, BLK-320, BLK-322, DBS-254.
- **Acceptance:**
  - [ ] HTML export fixture (self-contained, size rule).
  - [ ] Sub-page choice test.
  - [ ] Permission refusal test.
- **Test plan:** unit fixtures; UI.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** rule 4 is the RTL test.

### BLK-374 Backup and recovery surfaces

- **Parent / sub-features:** BLK-369. Children: BLK-333 (conflict surface cousin).
- **What it does:** how a user gets their content back when something went wrong.
- **Rules and edge cases:**
  1. Layers: undo (session), trash (30 days, DBS-226 family), page history (HIS lane, coordinate), the local cache (BLK-369) (proposal; the help page lists them in order of recency).
  2. A "document failed to load" state offers: retry, load from cache copy, contact support with the DBS-279 family diagnostic bundle (proposal; never a blank page).
  3. The cache-copy load marks the document read-only until it reconciles (BLK-370 rule 2 family, pinned).
  4. Recovery surfaces never auto-overwrite the server state (proposal; every recovery path ends in a merge or a human choice, BLK-333's posture).
  5. The diagnostic bundle excludes content by default (proposal; structure, versions and error traces only, content opt-in).
- **Data:** none.
- **API and events:** none.
- **UI:** the failure state and recovery options.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-333, BLK-369, BLK-370, DBS-226, DBS-279, HIS lane.
- **Acceptance:**
  - [ ] Each recovery path tested.
  - [ ] No-auto-overwrite test.
  - [ ] Bundle content audit test.
- **Test plan:** UI; integration.
- **Sources:** recovery concepts per `gap2a-notion-airtable-recovery-conflict-offline.md` (verified as concepts); rules proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the failure state localizes and mirrors.

### BLK-375 Document compaction and history pruning

- **Parent / sub-features:** BLK-368. Children: HIS lane (history owns retention policy, coordinate).
- **What it does:** old internal state shrinks without touching user-visible history.
- **Rules and edge cases:**
  1. Tombstoned blocks (deleted and past the undo window, BLK-007) compact out of the stored document after 30 days (proposal; aligned with trash timing).
  2. Compaction preserves every id ever used (a tombstone index remains) so references never resurrect wrong (proposal; BLK-002's stable-id rule).
  3. History retention is the HIS lane's policy (coordinate); compaction never deletes what history shows (proposal).
  4. Compaction runs on save when the tombstone share exceeds 20 percent (proposal; amortized, not scheduled).
- **Data:** the tombstone index.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core storage (new), tests (new).
- **Dependencies:** BLK-002, BLK-007, BLK-368, HIS lane.
- **Acceptance:**
  - [ ] Tombstone-index preservation test.
  - [ ] 20-percent trigger test.
- **Test plan:** unit fixtures.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-376 Multi-tab state coordination

- **Parent / sub-features:** BLK-285 (owns conflict semantics). Children: BLK-369.
- **What it does:** the machinery that keeps same-device tabs in step.
- **Rules and edge cases:**
  1. Tabs of one document coordinate over a broadcast channel (proposal; platform API, fallback polling at 5 seconds).
  2. One tab leads writes (leader election by tab age, proposal); a leader loss promotes the next oldest within 2 seconds.
  3. Document changes broadcast after each commit; receiving tabs apply them through the normal change path (BLK-281, pinned) so rendering and announcements stay uniform.
  4. The offline queue (BLK-332) is shared per device, not per tab (proposal; two tabs never queue the same edit twice).
  5. Conflict SEMANTICS (divergent edits) are BLK-285's (pinned); this entry owns only transport and leadership.
- **Data:** none.
- **API and events:** the broadcast channel.
- **UI:** none.
- **Repo placement:** web persistence layer (new), tests (new).
- **Dependencies:** BLK-281, BLK-285, BLK-332, BLK-369.
- **Acceptance:**
  - [ ] Leader failover test.
  - [ ] Single-queue test.
  - [ ] Broadcast-apply uniformity test.
- **Test plan:** unit; integration with two simulated tabs.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-377 Storage quota errors

- **Parent / sub-features:** BLK-369. Children: BLK-371.
- **What it does:** when the device says no more room.
- **Rules and edge cases:**
  1. A failed cache write (quota) degrades to memory-only operation with a persistent indicator (proposal; editing continues, offline durability pauses).
  2. The indicator explains in one line and offers the cleanup path (proposal; eviction per BLK-369 rule 4 runs first, automatically).
  3. The offline queue bypasses eviction always (BLK-369 rule 4, pinned); a quota failure on the QUEUE itself blocks offline edits with a full-screen state offering sync-now (proposal; queue loss is data loss).
  4. Quota errors report through the DBS-279 family diagnostics (proposal).
  5. Recovery is automatic: space freeing up resumes normal caching without a reload (proposal).
- **Data:** none.
- **API and events:** none.
- **UI:** the indicator and the full-screen state.
- **Repo placement:** web persistence layer (new), tests (new).
- **Dependencies:** BLK-332, BLK-369, BLK-371, DBS-279.
- **Acceptance:**
  - [ ] Degraded-mode test.
  - [ ] Queue-protection test.
  - [ ] Auto-recovery test.
- **Test plan:** unit with quota simulation.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the states localize and mirror.
