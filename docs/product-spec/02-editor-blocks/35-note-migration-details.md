# 02.35 Existing-note migration to blocks details (full template entries)

Header: repo checked at commit d5f719f. Repo anchors (verified): `packages/core/src/notes.ts` (`parseBullets`, `bulletSyncPlan`, `extractBacklinks`, `wikilinkParse`, supertag templates), `apps/web/src/server/handlers/notes/[id]/route.ts`, `apps/web/app/notes/page.tsx`. No `blocks_editor` flag exists in code yet (verified by search). Template: `../00-entry-template.md`. Research: none; internal migration per BLK-010.

These entries expand BLK-010 (existing-note migration to blocks, short entry, P0). Pinned from BLK-010: lazy per-note migration plus a background job; the Markdown importer does the content conversion; failures keep the old editor with a banner (no note becomes unreadable); rollback reads the legacy content with the flag off; `bulletId` becomes the block id. The lane file's "migration 041" is a placeholder per the standing rule: new entries say "new migration, number assigned at implementation".

### BLK-458 Migration scope and detection

- **Parent / sub-features:** BLK-010. Children: BLK-459.
- **What it does:** deciding what migrates and when.
- **Rules and edge cases:**
  1. Every existing note is in scope (BLK-010 summary, pinned); a note is "unmigrated" until its block tree exists and validates (proposal; a migration marker column records state: pending, migrated, failed, with the error class for failures, new migration, number assigned at implementation).
  2. Detection is cheap: one query for the marker state, no content sniffing (proposal; content sniffing for "already looks migrated" is a false-positive trap).
  3. Empty notes migrate trivially: one empty paragraph block (proposal; they still get markers, so reporting counts them honestly).
  4. Notes under active editing when migration runs are skipped and retried on next open (proposal; the lazy path, never a write conflict).
  5. The marker is per note, not per workspace: a workspace holds mixed states during the rollout (proposal; BLK-464 owns mixed-state behavior).
- **Data:** the marker column (new migration, number assigned at implementation).
- **API and events:** migration state changes feed the progress indicator (BLK-461).
- **UI:** none directly.
- **Repo placement:** `packages/db` schema (new migration, number assigned at implementation), core detection (new), tests (new).
- **Dependencies:** BLK-001, BLK-009, BLK-010, notes layer (`packages/core/src/notes.ts`, verified).
- **Acceptance:**
  - [ ] Marker state machine test.
  - [ ] Active-edit skip test.
- **Test plan:** unit; db tests.
- **Sources:** scope per BLK-010 (verified from the lane file); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-459 The content mapping

- **Parent / sub-features:** BLK-010. Children: BLK-009 (Markdown contract pinned), BLK-160 (mapping registry).
- **What it does:** legacy note content becomes a block tree through the Markdown importer.
- **Rules and edge cases:**
  1. Conversion runs the note's stored content through the Markdown importer (BLK-010 summary, pinned; one parser, the BLK-160 family mappings, no migration-specific dialect).
  2. Wikilinks (`[[...]]`, parsed today by `wikilinkParse`, verified) become page mention refs (proposal; the BLK-024 family, matched by title resolution with unresolved links kept as literal text plus a report entry, never dropped).
  3. Supertag fields (the `SUPERTAG_TEMPLATES` structure, verified in `notes.ts`) map to a callout or a properties section per the target page model (proposal; the exact target is a 05-lane page-model decision, coordinate; the mapping must be total: every field lands somewhere).
  4. Backlinks (`extractBacklinks`, verified) recompute from the new tree post-migration (proposal; the migrated mention refs regenerate them, no backlink table copy).
  5. Fixture equivalence: the existing notes tests' fixtures import and render the same text (BLK-010 acceptance, pinned; the test suite is the contract).
- **Data:** none beyond the tree.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core migration mapper `packages/core/src/blocks/migrate-note.ts` (new), fixtures (new).
- **Dependencies:** BLK-009, BLK-010, BLK-024, BLK-160, notes layer (verified anchors).
- **Acceptance:**
  - [ ] Fixture equivalence suite passes (pinned from BLK-010).
  - [ ] Wikilink resolution report test.
  - [ ] Supertag totality test (every field mapped).
- **Test plan:** golden-file fixtures.
- **Sources:** mapping approach per BLK-010 (verified); wikilink and supertag handling proposal grounded in `notes.ts` (verified).
- **Baseline:** [ ] new.
- **Arabic and RTL:** Arabic content maps unchanged; RTL markers in text survive per the BLK-117 family.

### BLK-460 Bullet-to-card link migration

- **Parent / sub-features:** BLK-010, BLK-010.4. Children: LRN lane (cards owner, coordinate).
- **What it does:** `bulletId` references become block ids without breaking card sync.
- **Rules and edge cases:**
  1. `bulletSyncPlan` run against the new tree yields the same plan as against the old string (BLK-010 acceptance, pinned; this is the correctness oracle, tested per fixture).
  2. The mapping from legacy bullet identity to block id builds during conversion: `parseBullets` order and content hash align bullets to their new blocks (proposal; order-plus-content matching, with ambiguous duplicates resolving by position).
  3. Card records referencing a `bulletId` rewrite to the block id in the same transaction as the note's migration (proposal; atomic per note, no window where cards point at ghosts).
  4. A bullet that matches no block (content changed mid-migration) keeps the card attached to the nearest positional block and logs a review entry (proposal; never a dropped card link).
  5. The LRN lane's card model consumes the new ids (coordinate; the id space change is a breaking contract, versioned).
- **Data:** the id rewrite (same transaction as BLK-461's unit of work).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** core (new), db transaction (new), tests (new).
- **Dependencies:** BLK-010, `bulletSyncPlan` and `parseBullets` (verified in `notes.ts`), LRN lane.
- **Acceptance:**
  - [ ] Plan-equivalence test per fixture (pinned from BLK-010).
  - [ ] Atomic rewrite test.
  - [ ] Ambiguous-bullet resolution test.
- **Test plan:** unit; fixtures.
- **Sources:** the id migration per BLK-010.4 (verified from the lane file); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-461 Lazy and background migration execution

- **Parent / sub-features:** BLK-010.1, BLK-010.2. Children: BLK-458.
- **What it does:** the two execution paths and their unit of work.
- **Rules and edge cases:**
  1. Lazy path: opening an unmigrated note migrates it synchronously before render, under 500 ms for typical notes (proposal; the BLK-010 model, budget proposal; oversized notes show a progress state, never a hang).
  2. Idempotence: a note migrates once (BLK-010.1, pinned); the marker write and the tree write commit in one transaction (proposal; a crash mid-migration leaves the note pending, never half-migrated).
  3. Background path: a job migrates pending notes in batches of 100 with yields between batches (proposal; BLK-010.2's job, gentle on the database, no table locks).
  4. The job pauses on demand (BLK-010.2's pause button, pinned) and resumes where it stopped (proposal; the marker states make resumption trivial).
  5. Failed notes retry with backoff, three attempts, then stay failed with the error class (proposal; BLK-463's report consumes these).
- **Data:** job state (new migration, number assigned at implementation).
- **API and events:** job progress events.
- **UI:** the Settings progress indicator (BLK-010.2, pinned; the settings surface is 13 lane, coordinate).
- **Repo placement:** job in `packages/db` or a worker (new), lazy path in the note route (new), tests (new).
- **Dependencies:** BLK-010, BLK-458, BLK-459, BLK-460, 13 lane.
- **Acceptance:**
  - [ ] Idempotence test (double-run is a no-op).
  - [ ] Crash-mid-transaction test.
  - [ ] Pause-resume test.
- **Test plan:** unit; integration.
- **Sources:** the two paths per BLK-010.1 and BLK-010.2 (verified from the lane file); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the progress indicator localizes.

### BLK-462 Rollback and the feature flag

- **Parent / sub-features:** BLK-010.3. Children: BLK-461.
- **What it does:** the escape hatch: old editor, untouched legacy content.
- **Rules and edge cases:**
  1. The `blocks_editor` flag (BLK-010.3, pinned; verified absent in code today) defaults off until the lazy path and editor basics ship (pinned dependency).
  2. With the flag off, the old editor reads the legacy content unchanged (BLK-010 acceptance, pinned; migration never deletes or rewrites the legacy column, proposal; the legacy content is the rollback asset).
  3. Migration writes are additive only: new tables, new columns, never destructive changes to note tables (proposal; rollback is a flag flip, not a data restore).
  4. Rollback after edits in the block editor: edits made post-migration live in the block tree; rolling back shows the legacy content as of migration with a dated banner stating so (proposal; honest degradation, edits are not silently lost, the tree stays stored for re-enabling).
  5. The flag is per workspace (proposal; 13 lane settings, coordinate; per-user flags split a shared document's editor, refused).
- **Data:** the flag (13 lane).
- **API and events:** none.
- **UI:** the rollback banner.
- **Repo placement:** flag plumbing (new), tests (new).
- **Dependencies:** BLK-010, BLK-461, 13 lane.
- **Acceptance:**
  - [ ] Flag-off read test.
  - [ ] Additivity migration-lint test.
  - [ ] Post-edit rollback banner test.
- **Test plan:** unit; integration.
- **Sources:** rollback per BLK-010 acceptance and BLK-010.3 (verified from the lane file); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** the banner localizes.

### BLK-463 Migration reporting and verification

- **Parent / sub-features:** BLK-461. Children: BLK-459, BLK-460.
- **What it does:** knowing the migration worked, per note and in aggregate.
- **Rules and edge cases:**
  1. Per-note verification: the migrated tree re-renders to text matching the legacy content's normalized form (proposal; whitespace-normalized comparison, the fixture-equivalence idea applied in production).
  2. The aggregate report: counts by state (pending, migrated, verified, failed) with failure classes (proposal; the Settings indicator drills into this).
  3. Failures classify: parse errors, id-mapping ambiguities, size limits hit, unknown (proposal; each class has a remedy path documented).
  4. A failed note never blocks others and never hides: the report lists it, the note opens per BLK-010's banner rule (pinned).
  5. The report exports as JSON for support (proposal; no content, only ids, states and error classes, the BLK-256 family payload discipline).
- **Data:** verification results (with the marker).
- **API and events:** report query.
- **UI:** the drill-down.
- **Repo placement:** core verification (new), web report (new), tests (new).
- **Dependencies:** BLK-010, BLK-256, BLK-459, BLK-460, BLK-461.
- **Acceptance:**
  - [ ] Normalized-match test.
  - [ ] Classification test.
  - [ ] Export payload test.
- **Test plan:** unit.
- **Sources:** proposal; failure-banner rule per BLK-010 (verified).
- **Baseline:** [ ] new.
- **Arabic and RTL:** the report localizes.

### BLK-464 Mixed-state operation

- **Parent / sub-features:** BLK-458. Children: BLK-462.
- **What it does:** the workspace runs with migrated and unmigrated notes side by side.
- **Rules and edge cases:**
  1. Links between notes work across states: a migrated page linking to an unmigrated note resolves by note id, and the target migrates on open per the lazy path (proposal; links never force eager migration).
  2. Search indexes both states (proposal; the search lane owns indexing, coordinate; unmigrated notes index from legacy content, migrated from the tree, same result shape).
  3. Backlink panels union both states' backlinks (proposal; `extractBacklinks` on legacy, tree-derived on migrated, merged view).
  4. The mixed state has no user-visible distinction beyond the block editor's presence (BLK-010 UX, pinned: nothing changes visibly except the editor).
  5. Mixed-state is time-boxed operationally: the background job drives pending to zero; the report (BLK-463) is the tracking surface (proposal; mixed is a phase, not a mode).
- **Data:** none.
- **API and events:** none.
- **UI:** none directly.
- **Repo placement:** core (new), tests (new); search indexing (search lane, coordinate).
- **Dependencies:** BLK-010, BLK-458, BLK-459, BLK-463, search lane.
- **Acceptance:**
  - [ ] Cross-state link test.
  - [ ] Union backlinks test.
  - [ ] Search parity test.
- **Test plan:** integration.
- **Sources:** invisibility per BLK-010 UX (verified); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-465 Migration and sync

- **Parent / sub-features:** BLK-461. Children: 12 lane (sync transport, coordinate).
- **What it does:** migration meets offline clients and multi-device sync.
- **Rules and edge cases:**
  1. A client holding unsynced offline edits to a legacy note keeps them: migration of that note waits for the edits to land (proposal; the 12 lane's pending-edit state gates the lazy path).
  2. Sync payloads post-migration carry block trees for migrated notes; legacy clients receive rendered Markdown (proposal; the BLK-009 contract as the compatibility format, 12 lane coordinate).
  3. Two devices, one migrated and one legacy, editing the same note: the legacy device's edits apply to legacy content, and the note re-migrates on next open with the merged content (proposal; re-migration is safe per BLK-461's transaction model, the marker moves back to pending on legacy writes).
  4. The flag state (BLK-462) syncs as workspace settings (13 lane, coordinate).
  5. Migration never runs on the client: it is a server-side or local-db job with the same code (proposal; one implementation, no divergent migrators).
- **Data:** none.
- **API and events:** sync payloads (12 lane).
- **UI:** none.
- **Repo placement:** core (new), tests (new); transport (12 lane).
- **Dependencies:** BLK-009, BLK-010, BLK-461, BLK-462, 12 lane, 13 lane.
- **Acceptance:**
  - [ ] Pending-edit gating test.
  - [ ] Legacy-write re-migration test.
  - [ ] Compatibility-format test.
- **Test plan:** integration.
- **Sources:** proposal; transport ownership per LANES (12 lane).
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-466 Migration performance budgets

- **Parent / sub-features:** BLK-461. Children: BLK-276 (budget family).
- **What it does:** migration speed and cost limits.
- **Rules and edge cases:**
  1. Lazy migration: under 500 ms p95 for notes up to 100 KB (proposal; CI-measured per BLK-115's philosophy; larger notes show progress per BLK-461 rule 1).
  2. Background throughput: 10,000 notes per hour per worker without user-facing latency impact (proposal; batch size and yields per BLK-461 rule 3, tuned by measurement).
  3. Memory: migration processes one note at a time, streaming content (proposal; no whole-table loads).
  4. The verification pass (BLK-463 rule 1) runs inline for lazy, sampled at 10 percent for background (proposal; full verification of millions of notes doubles the cost, sampling catches systemic breaks).
  5. Database impact: migration writes use normal priority with the job's yields; a load spike pauses the job automatically (proposal; the BLK-461 pause, self-triggered).
- **Data:** none.
- **API and events:** none.
- **UI:** the progress state.
- **Repo placement:** worker (new), performance tests (new).
- **Dependencies:** BLK-115, BLK-276, BLK-461, BLK-463.
- **Acceptance:**
  - [ ] Lazy budget test.
  - [ ] Throughput test with latency monitoring.
  - [ ] Auto-pause test.
- **Test plan:** performance tests.
- **Sources:** proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** none.

### BLK-467 Migration UX and communication

- **Parent / sub-features:** BLK-461, BLK-462. Children: none.
- **What it does:** what users see and are told.
- **Rules and edge cases:**
  1. Per BLK-010 UX (pinned): nothing changes visibly except the block editor; no per-note migration notices, no celebration dialogs (proposal; silence is the design, the editor appearing is the signal).
  2. The Settings progress indicator shows counts and the pause button (BLK-010.2, pinned); it lives under an advanced or workspace section, not on the dashboard (proposal; 13 lane placement, coordinate).
  3. The failure banner on a note names the problem in plain language with a "details" expansion and a retry action (proposal; retry re-runs the lazy path).
  4. The rollback banner (BLK-462 rule 4) states the content's date and that block-editor edits are preserved for re-enabling (proposal; plain, dated, no blame).
  5. All user-facing strings localize including Arabic from day one (proposal; migration UX is not exempt from the RTL standard).
- **Data:** none.
- **API and events:** none.
- **UI:** the indicator, banners.
- **Repo placement:** web (new), tests (new).
- **Dependencies:** BLK-010, BLK-461, BLK-462, BLK-463, 13 lane.
- **Acceptance:**
  - [ ] Silence test (no per-note notices).
  - [ ] Retry flow test.
  - [ ] Arabic string coverage test.
- **Test plan:** UI tests.
- **Sources:** UX invisibility per BLK-010 (verified); mechanics proposal.
- **Baseline:** [ ] new.
- **Arabic and RTL:** this entry carries the Arabic requirement for migration UX.
