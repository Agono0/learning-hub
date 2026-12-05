# 26. Cloud sync: Smart Merge engine as implemented

**Status:** reachable - `packages/db/src/repos/sync-meta.ts` exists and the import graph reaches it; `packages/db/tests/context-variability-sync.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries document the shipped multi-device merge engine `mergeBackup` in `packages/db/src/sync.ts` (1,252 lines), which every cloud sync pull (DISC-348) runs. Local sync merges in this folder reuse the same engine rather than a second implementation.

### DISC-358 Smart Merge transaction structure

- **Parent / sub-features:** DISC-348; merge semantics referenced by LSYN-006, LSYN-007, LSYN-008.
- **What it does:** `mergeBackup` takes an untrusted backup envelope (from a cloud provider pull or a manual import) and merges it into the local database without destroying local work. It validates the envelope, rejects unknown tables, runs the relational merge in one atomic transaction, replays review histories asynchronously, and commits the resulting scheduler states in a second transaction. The caller receives per-run counts.
- **Rules and edge cases:**
  1. Envelope validation uses `backupFileSchema` (DISC-354); the first issue is reported with its dotted path, for example `invalid backup file at "tables.cards.0": ...`, so users and support can find the offending row.
  2. Any table name outside `KNOWN_TABLES` aborts the whole merge with `backup contains unknown table(s): ...` before a single row is written.
  3. Step 1 runs inside one SQLite transaction with `defer_foreign_keys = ON`, so a failure anywhere rolls the entire relational merge back; the database never shows a half-merged state.
  4. Step 2 (FSRS replay, DISC-361) runs outside the SQLite transaction because it is async (Hard Rule #6 in code); step 3 commits the replayed scheduler states in one synchronous transaction.
  5. The returned `MergeResult` reports `tablesProcessed`, `inserted`, `updated`, `tombstoned` and `rescheduledCards`; these counts feed the sync result surfaced by DISC-348.
  6. A merge that throws leaves `lastSyncedAt` and `lastSyncRevision` unchanged (DISC-348 only saves them after both pull and push phases complete).
- **Data:** reads and writes all schema tables per merge order; result type `MergeResult`; no schema change.
- **API and events:** invoked by `executeCloudSync` (route `POST /api/sync`, see DISC-348) and manual import; no events.
- **UI:** sync result summary (rows added, updated, deleted, cards rescheduled) in Cloud Sync settings; failure states surface the validation message verbatim.
- **Repo placement:** `packages/db/src/sync.ts` (`mergeBackup` line 482, transaction at line 513, replay commit near line 1170).
- **Dependencies:** DISC-348, DISC-354, DISC-359, DISC-360, DISC-361.
- **Acceptance:**
  - [ ] A payload containing a fabricated table aborts before any write.
  - [ ] A forced mid-merge failure leaves the byte content of the database unchanged.
  - [ ] Result counts match a hand-computed fixture merge.
  - [ ] A failed merge does not advance `lastSyncedAt` or `lastSyncRevision`.
  - [ ] The validation message identifies the failing table and field path.
- **Test plan:** unit tests with fixture envelopes (valid, unknown table, invalid shape); crash-injection test between steps 1 and 3.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/sync.ts`.
- **Arabic and RTL:** merged text content keeps its original direction; no transformation.

### DISC-359 Tombstone propagation semantics

- **Parent / sub-features:** DISC-358; design-level rules in LSYN-007 and LSYN-031.
- **What it does:** Deletes travel between devices as rows in `sync_tombstones` (table name, natural record key, deletion time). During merge, incoming tombstones union with local ones, the newer `deleted_at` wins per key, and any local row whose natural key matches a newer tombstone is deleted. Without this, a delete on one device would be resurrected by the next sync from a device still holding the row.
- **Rules and edge cases:**
  1. Tombstones merge first, before any content table, inside the same atomic transaction (DISC-358 rule 3), using an upsert that keeps the maximum `deleted_at` per `(table_name, record_key)`.
  2. A local row is deleted only when the tombstone's `deleted_at` is strictly newer than the row's own timestamp (resolved by `rowTimestamp` across `updated_at`, `completed_at`, `unlocked_at`, `issued_at`, `reviewed_at`, `created_at` in that order).
  3. Append-only tables (DISC-360) are exempt from tombstone pruning: history is never deleted by a merge.
  4. Pruning runs even when the incoming payload has zero rows for a table, so a remote "delete the last row" still propagates.
  5. `pendingTombstone(table, id)` snapshots a row's natural key before deletion and returns a closure that records the tombstone only after the delete succeeds; a caller-supplied test database skips recording because it is not the global store.
  6. Tombstone retention and garbage collection bounds follow LSYN-119; the merge never deletes tombstone rows.
- **Data:** table `sync_tombstones` (`table_name`, `record_key`, `deleted_at`), managed by `packages/db/src/repos/sync-meta.ts` (DISC-356); no schema change.
- **API and events:** internal to the merge; tombstone writes also come from delete paths in feature repos; no routes.
- **UI:** no direct surface; a propagated delete simply disappears on the other device after its next sync.
- **Repo placement:** `packages/db/src/sync.ts` (tombstone union near line 524, prune checks near lines 564, 740, 815; `pendingTombstone` line 1213).
- **Dependencies:** DISC-356, DISC-358, DISC-360; LSYN-007, LSYN-031, LSYN-119.
- **Acceptance:**
  - [ ] A row deleted on device A disappears on device B after B pulls, without A being online.
  - [ ] An older tombstone never deletes a locally newer row.
  - [ ] Append-only tables keep every row regardless of tombstones.
  - [ ] A failed local delete records no tombstone.
  - [ ] Duplicate tombstones for one key keep only the newest `deleted_at`.
- **Test plan:** two-database integration test with scripted deletes and merges in both orders; unit tests for timestamp precedence per column.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/sync.ts`, `packages/db/src/repos/sync-meta.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DISC-360 Append-only union tables contract

- **Parent / sub-features:** DISC-358; Hard Rule #8 in the module header.
- **What it does:** Thirteen event tables are strictly union-merged: rows are only ever inserted, never updated or deleted by a merge. This is what makes concurrent offline reviewing on two devices safe: both devices' review logs survive, and the combined log replays into one correct scheduler state (DISC-361).
- **Rules and edge cases:**
  1. The list is fixed in code: `revlog`, `revlog_undos`, `xp_events`, `elo_events`, `friction_events`, `course_exam_attempts`, `study_coin_ledger`, `cognitive_telemetry_events`, `circadian_audio_sessions`, `dialectic_arena_debates`, `exposure_events`, `ei_attempts`, `rif_audits`.
  2. Zero rows in these tables are ever deleted or overwritten by a merge, regardless of tombstones (DISC-359 rule 3).
  3. Colliding autoincrement ids created offline on two devices remap through the topological parent-to-child `idMap` translation before insert, so no primary-key collision can drop an event.
  4. Elaborative-interrogation facts dedupe by their text across devices (the one intentional dedupe inside an event table, per code comment at line 243).
  5. Marking a new table append-only requires updating this list and this entry in the same change; the list is the audit reference.
  6. Mutable tables never join this list to escape conflict handling; mutability conflicts resolve per the LWW and domain rules of DISC-358 and LSYN-008.
- **Data:** the thirteen tables listed; id remapping state is in-memory per merge; no schema change.
- **API and events:** internal to the merge; no routes.
- **UI:** no direct surface; user-visible effect is that review history, XP and event logs never shrink after a sync.
- **Repo placement:** `packages/db/src/sync.ts` (`APPEND_ONLY_TABLES` near line 38, idMap translation in the step-1 transaction).
- **Dependencies:** DISC-358, DISC-359, DISC-361; LSYN-008.
- **Acceptance:**
  - [ ] Merging two databases that each reviewed the same card offline yields both reviews in `revlog`.
  - [ ] No merge ever reduces the row count of an append-only table.
  - [ ] Colliding ids on two devices both survive with remapped keys and intact foreign keys.
  - [ ] The list in code and the list in this entry match exactly (CI-checkable).
- **Test plan:** two-database offline-review integration test; property test inserting colliding ids; audit script diffing the set against this entry.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/sync.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DISC-361 Merged review replay into FSRS-6 state

- **Parent / sub-features:** DISC-358; design-level conflict rules in LSYN-008.
- **What it does:** After the relational merge, every card whose review log grew (`touchedCardIds`) has its full combined history replayed chronologically through `rescheduleCardHistory` (ts-fsrs), producing the exact FSRS-6 memory state the combined log implies. The card's stored scheduler fields are then updated in one commit. Users see both devices' studying reflected accurately after a sync, not just the newest single review.
- **Rules and edge cases:**
  1. Replay is async and runs outside the SQLite transaction (Hard Rule #6); only the final field updates run inside a transaction (DISC-358 rule 4).
  2. Per-deck FSRS weights parse from the deck's `fsrs_weights` JSON; an unparseable value falls back to global weights instead of failing the merge.
  3. Desired retention comes from the deck; history comes from the merged `revlog` for that card only.
  4. The commit updates `due`, `stability`, `difficulty`, `scheduled_days`, `learning_step`, `reps`, `lapses`, `state` and `last_review`; each applied patch increments `rescheduledCards` only when the update hits a row.
  5. A card with no history after merge is skipped; replay never invents a scheduler state.
  6. Replay order is deterministic (card id order of the touched set), so repeated merges of the same inputs produce the same states.
- **Data:** writes the nine scheduler columns on `cards`; reads `revlog` and deck `fsrs_weights`; no schema change.
- **API and events:** internal to the merge; the count surfaces in `MergeResult.rescheduledCards` (DISC-358).
- **UI:** no direct surface; the review queue reflects the merged memory state after sync.
- **Repo placement:** `packages/db/src/sync.ts` (replay collection near line 1097, `rescheduleCardHistory` call near line 1162, commit near line 1170); weights from `@learning-hub/core` (`parseFsrsWeights`, `rescheduleCardHistory`).
- **Dependencies:** DISC-358, DISC-360; LSYN-008.
- **Acceptance:**
  - [ ] Two devices reviewing one card offline converge to identical scheduler states after both merge directions.
  - [ ] A deck with corrupt `fsrs_weights` still merges, using global weights.
  - [ ] `rescheduledCards` equals the number of cards actually updated.
  - [ ] Repeating the same merge is a no-op for scheduler state.
  - [ ] Replay never runs inside the step-1 transaction.
- **Test plan:** two-device convergence integration test against a recorded fixture; unit test for the corrupt-weights fallback.
- **Sources:** code as read at 37105ab (verified); ts-fsrs is an external dependency (behavior as integrated).
- **Baseline:** [x] `packages/db/src/sync.ts`.
- **Arabic and RTL:** no direction-specific behavior.

### DISC-362 Singleton row merges

- **Parent / sub-features:** DISC-358.
- **What it does:** Two tables hold one logical row per user and get dedicated merge handling instead of generic rules: `user_settings` (last-writer-wins, but never letting an incoming null erase a local secret) and `streaks` (monotonic best for the record, last-writer-wins for current streak and freezes).
- **Rules and edge cases:**
  1. `user_settings` merges as LWW on the row timestamp, then the AI endpoint columns are overlaid with local values per DISC-355, so an incoming row can update preferences but can never move or erase the device's API key, headers, provider, model or base URL.
  2. An incoming null never overwrites a populated local secret field; the overlay writes local values or defaults, full stop.
  3. `streaks` keeps the monotonic best (the all-time record only grows) while the current streak and freeze count follow the newer row.
  4. Both special cases live in dedicated branches of the merge loop (marked "Special case" in code) and each addition of a singleton table requires the same treatment review.
- **Data:** tables `user_settings` and `streaks`; no schema change.
- **API and events:** internal to the merge; no routes.
- **UI:** settings screen and streak displays stay correct after any merge direction.
- **Repo placement:** `packages/db/src/sync.ts` (user_settings special case near line 594, streaks special case near line 631).
- **Dependencies:** DISC-355, DISC-358.
- **Acceptance:**
  - [ ] An incoming `user_settings` row with null AI fields leaves the local key and headers intact.
  - [ ] A newer incoming preferences change applies while secrets stay local.
  - [ ] The all-time streak record never decreases after any merge.
  - [ ] Current streak follows the device with the newer row timestamp.
- **Test plan:** unit tests per special case with fabricated older and newer rows in both directions.
- **Sources:** code as read at 37105ab (verified).
- **Baseline:** [x] `packages/db/src/sync.ts`.
- **Arabic and RTL:** no direction-specific behavior.
