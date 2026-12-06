# 18.51 Annotation versions and history

**Baseline recheck, 2026-12-05, main 02520e002e:** 4 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/src/ui/InkPad.tsx` exists and the import graph reaches it; `packages/core/tests/conflict.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover history of annotations and restoring earlier states. Core reading is 18.4.

### VRS-001 Annotation change log

- **Parent / sub-features:** VRS-000 annotation history. Children VRS-002 to VRS-008.
- **What it does:** Each annotation keeps a short change log of edits with times.
- **Rules and edge cases:**
  1. Create, edit, delete events.
  2. Limit 50 per annotation.
  3. Local first.
  4. Sync merges.
  5. No content in logs beyond diff size.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/log.ts` (new), tests `packages/core/tests/log.test.ts` (new)
- **Dependencies:** ANN-001
- **Acceptance:**
  - [ ] Edit adds log row.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/history/annotation-log.ts`, `packages/db/src/migrations/511-annotation-log.ts`, `packages/db/src/repos/reading.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-002 Restore a deleted annotation

- **Parent / sub-features:** VRS-001.
- **What it does:** Deleted annotations stay in a trash for 30 days.
- **Rules and edge cases:**
  1. Restore keeps anchor.
  2. Anchor failure message.
  3. List with filters.
  4. Purge.
  5. Count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/restore.ts` (new), tests `packages/core/tests/restore.test.ts` (new)
- **Dependencies:** VRS-001
- **Acceptance:**
  - [ ] Restore works.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/history/highlight-trash.ts`, `packages/db/src/migrations/512-highlight-trash.ts`, `packages/db/src/schema.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-003 Version view for a document's notes

- **Parent / sub-features:** VRS-001.
- **What it does:** A view shows notes as they were on a chosen date.
- **Rules and edge cases:**
  1. Read only.
  2. Date picker.
  3. Compare to now.
  4. Copy from old.
  5. Large history paging.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/view.ts` (new), tests `packages/core/tests/view.test.ts` (new)
- **Dependencies:** VRS-001
- **Acceptance:**
  - [ ] Old view read only.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-004 Ink page history

- **Parent / sub-features:** VRS-001.
- **What it does:** Ink pages keep snapshots at session ends.
- **Rules and edge cases:**
  1. Snapshots at close.
  2. Limit by size.
  3. Restore snapshot.
  4. Compact old ones.
  5. Storage warning.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/ink.ts` (new), tests `packages/core/tests/ink.test.ts` (new)
- **Dependencies:** DRW-001
- **Acceptance:**
  - [ ] Restore works.
- **Test plan:** Manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-005 Conflict history

- **Parent / sub-features:** VRS-001.
- **What it does:** Resolved conflicts keep both sides for 14 days.
- **Rules and edge cases:**
  1. Listed.
  2. Restore either.
  3. Auto purge.
  4. Notice on conflict.
  5. Count.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/conflict.ts` (new), tests `packages/core/tests/conflict.test.ts` (new)
- **Dependencies:** VRS-001
- **Acceptance:**
  - [~] Both sides kept. Rule layer only: `packages/core/src/history/conflict.ts` keeps both sides for 14 days, lists kept conflicts newest first, restores either side, counts them and splits off the purged ones (`conflict.test.ts`). Not wired: writing the conflict when a sync resolves it, the purge job, the notice on conflict (rule 4), and the screen or setting.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/NearbyPanel.tsx`, `packages/core/src/history/conflict.ts`, `packages/core/src/history/highlight-trash.ts`. 1 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-006 Undo across sessions

- **Parent / sub-features:** VRS-001.
- **What it does:** Undo inside an ink session works on stroke snapshots as `InkPad` does today, and a longer history is kept separately so a closed session can still be rolled back.
- **Rules and edge cases:**
  1. Verified today: `InkPad` saves an `ImageData` snapshot of the whole canvas after each stroke and keeps `history.slice(-20)` plus the new one, so undo depth is 20 strokes. This replaces the earlier proposal of 100 in this entry.
  2. Undo is disabled when `history.length <= 1` (only the starting state) and in `readOnly` mode.
  3. Undo restores the previous snapshot with `putImageData`, then calls `onChange` with a new PNG data URL.
  4. Clear canvas is a new snapshot, not a history wipe, so it can be undone (new behavior; today `handleClear` resets the canvas).
  5. Each snapshot is full canvas size times the device pixel ratio, so at 3x on a 600 by 280 pad it is about 6 MB (1800 x 840 x 4 bytes); 21 snapshots is about 127 MB. A cap of 20 stays, and large pads use stroke lists instead of bitmaps (see INK entries).
  6. Redo is not in v1; the entry says so in help.
  7. Session history (VRS-004) stores one PNG per session close, not per stroke.
- **Data:** Today in memory only: `history: ImageData[]`. New: `ink_page_snapshots(page_id, taken_at, png_blob, bytes)` for closed sessions (migration `084` placeholder).
- **API and events:** Component props `onChange(dataUrl)` (verified). Event `ink.undo`, `ink.cleared`.
- **UI:** Undo stroke button (title 'Undo stroke') disabled at the start state; Clear canvas button with undo toast.
- **Repo placement:** `packages/core/src/history/undo.ts` (new), tests `packages/core/tests/undo.test.ts` (new)
- **Dependencies:** UND-001
- **Acceptance:**
  - [~] After 25 strokes, 20 undos are possible and the 21st does nothing. Rule layer only: `undo.test.ts` passes; InkPad not yet wired (InkPad.tsx already has its own stroke undo on main, and this PR does not change it).
  - [~] Undo at the start state does nothing and the button is disabled. Rule layer only (`canUndo` false at start); button not yet wired.
  - [~] Clear followed by Undo brings the strokes back. Rule layer only; Clear still resets the canvas in InkPad.
  - [ ] `onChange` fires after each undo with a PNG.
  - [ ] In read only mode neither button works.
- **Test plan:** Component tests with a mocked canvas context: `undo_depth_is_20_after_25_strokes`, `undo_disabled_at_initial_state`, `clear_is_undoable`, `onChange_called_after_undo`, `readonly_blocks_undo_and_clear`, `snapshot_memory_estimate_at_dpr_3` (assert estimated bytes formula). Manual: draw 25 strokes on a tablet.
- **Sources:** our design
- **Baseline:** `[~]` stroke snapshot undo with depth about 20, disabled at the start state, and the PNG `onChange` exist (`apps/web/src/ui/InkPad.tsx`, verified). Undoable clear and session snapshots are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-007 History storage limits

- **Parent / sub-features:** VRS-001.
- **What it does:** History is capped by size with oldest removal and a notice.
- **Rules and edge cases:**
  1. Cap setting.
  2. Notice before removal.
  3. Pin to keep.
  4. Export before purge.
  5. Stats screen.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/history/limits.ts` (new), tests `packages/core/tests/limits.test.ts` (new)
- **Dependencies:** VRS-001
- **Acceptance:**
  - [~] Oldest removed first. Rule layer only: `planHistoryCap` removes the oldest unpinned lines first and keeps pinned lines (`limits.test.ts`). The storage delete, the notice on screen, the export step and the stats screen are not wired yet.
- **Test plan:** Unit.
- **Sources:** our design
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `apps/web/src/components/settings/HistoryRetentionSection.tsx`, `apps/web/src/lib/history-settings-api.ts`, `apps/web/src/server/handlers/settings/history/route.ts`. 3 tagged test file(s). Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### VRS-008 History tests

- **Parent / sub-features:** VRS-001.
- **What it does:** Tests for change logs, restore and caps, starting from the real deletion model, which is a permanent sync tombstone and not a 30 day trash.
- **Rules and edge cases:**
  1. Verified in `packages/db/src/schema.ts`: `sync_tombstones` stores `{table_name, record_key, deleted_at}` with a unique index on table and key; nothing in the table expires, and the highlights table has no `deleted_at`, so a deleted highlight is gone from its table and only the tombstone remains.
  2. Verified in `packages/db/src/sync.ts` (comment near line 549): a tombstoned local row is pruned even when the incoming set is empty; so restore after a sync must remove the tombstone first or the merge deletes the restored row again.
  3. Rule for VRS-002 (30 day trash): the trash stores the full row in a separate table with `expires_at = deleted_at + 30 days`; restore re-inserts the row, deletes the tombstone for key `src:<id>:txt:<text>` and writes a log line; the purge job deletes only trash rows, never tombstones.
  4. Change log (VRS-001): one line per edit `{annotationId, at, field, before, after}`, at most 50 lines per annotation, oldest dropped first; a note edit stores the before text up to 2000 characters.
  5. Caps (VRS-007): history per document is capped at 5 MB (proposal); at the cap the oldest lines go first and one notice says how many were removed.
  6. Conflict history (VRS-005): both sides are kept 14 days.
  7. Rule: history never syncs the previous text of a deleted note to a device that has opted out of notes (proposal, privacy).
- **Data:** Tables (proposal): `annotation_log {id, annotation_id, at, field, before, after}`, `highlight_trash {id, row_json, deleted_at, expires_at}`.
- **API and events:** `restoreHighlight(trashId)`; event `history.restored {annotationId}`.
- **UI:** Test only; the history view of VRS-003 and the trash list render these rows.
- **Repo placement:** `packages/core/src/history/tests.ts` (new), tests `packages/core/tests/tests.test.ts` (new)
- **Dependencies:** VRS-001
- **Acceptance:**
  - [ ] Deleting a highlight creates a tombstone and a trash row.
  - [ ] Restore inserts the row and removes the tombstone; a following merge keeps it.
  - [ ] Day 29 restore works; day 31 the row is purged but the tombstone stays.
  - [ ] The 51st edit drops the oldest log line.
  - [ ] At the 5 MB cap one notice states the removed count.
- **Test plan:** Named cases: `delete_writes_tombstone_and_trash`, `restore_removes_tombstone`, `restore_survives_next_merge`, `restore_day_29_ok`, `purge_day_31_keeps_tombstone`, `log_cap_50_drops_oldest`, `log_note_before_2000_chars`, `history_cap_5mb_notice`, `conflict_sides_kept_14_days`. Inputs: fixed dates with a fake clock; outputs: table rows.
- **Sources:** `packages/db/src/schema.ts` (highlights table, sync_tombstones), `packages/db/src/sync.ts` (natural key) and `packages/db/tests/sync-delete-tombstones.test.ts` (read) and our design.
- **Baseline:** `[~]` permanent deletion tombstones and a prune on merge exist (`packages/db/src/schema.ts`, `packages/db/src/sync.ts`, verified); trash table, logs, caps and restore are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.
