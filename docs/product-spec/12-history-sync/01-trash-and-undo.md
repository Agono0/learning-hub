# 12.01 Trash and undo

**Status:** reachable - `apps/web/app/settings/deletions/page.tsx` exists and the import graph reaches it; `apps/web/tests/recovery-deletions-page.test.ts` imports it; not driven in a browser.

Baseline read at commit 37105ab in `packages/core/src/tasks/trash.ts` (30 day TTL, `TRASH_TTL_DAYS = 30`, device-local, four `deletedVia` surfaces, fail-closed on a corrupt stamp), `packages/core/src/tasks/undo.ts` (`UNDO_STACK_LIMIT = 20`, six op kinds, kind-only push guard, stale-reversal guard in `reverseUpdateOp`) and `packages/db/src/sync.ts` (whole-snapshot merge with tombstones). Today only tasks have a trash and an undo stack, both device-local. Everything else in this file is new work, and every entry says what it reuses.

### HIS-001 Trash for every deletable object type

- **Parent / sub-features:** parent HIS-000 (recovery epic), children HIS-001.1 to HIS-001.3
- **What it does:** Any object a user can delete goes to the trash first: page, block subtree, database, row, deck, card, note, attachment, canvas, saved chat. Restoring returns it to where it was.
- **Rules and edge cases:**
  1. The trash entry shape is shared across types: `{objectType, objectId, parentType, parentId, position, snapshot, title, deletedAt, deletedVia, deletedBy}`.
  2. `deletedVia` keeps the existing four task surfaces and adds `page-menu`, `api`, `sync-merge` and `cascade`, so the reason a thing disappeared is always knowable.
  3. `objectType` is a closed enum. A new deletable type must be added to the enum and to the restore switch in the same change, or the type cannot be deleted.
  4. A block subtree delete stores the root block and its descendants in one entry, so restore is atomic.
  5. Deleting a page stores the page and its block tree; its child pages become separate entries with a `parentDeleted` marker rather than being nested twice.
  6. The trash never stores a snapshot of more than 5 MB per entry (proposal). A larger object is stored by reference to its last history snapshot (HIS-020) with a marker saying so.
  7. Every delete writes exactly one entry, even when several surfaces trigger at once, because the entry id is the delete operation id.
  8. A delete of an object that is already in the trash is a no-op, not a second entry.
- **Data:** `trash_entries(id, object_type, object_id, parent_type, parent_id, position, snapshot_json, snapshot_kind, title, deleted_at, deleted_via, deleted_by, expires_at)`, migration 040. Replaces the storage-agnostic task shape in `tasks/trash.ts`, which stays as the pure helper over entries.
- **API and events:** `GET /api/trash?type=`, `POST /api/trash/:id/restore`, `DELETE /api/trash/:id`; events `trash.entry.created`, `trash.restored`, `trash.purged`.
- **UI:** trash page grouped by type, entry rows with title, type, deletion time and days left.
- **Repo placement:** core `packages/core/src/trash/index.ts` (new, generalizing `tasks/trash.ts`), repo `packages/db/src/repos/trash.ts` (new), handler `apps/web/src/server/handlers/trash/route.ts` (new), page `apps/web/app/trash/page.tsx` (new).
- **Dependencies:** HIS-002, HIS-004, HIS-020.
- **Acceptance:**
  - [ ] Every deletable type in the enum deletes to exactly one entry and restores.
  - [ ] A subtree delete and restore is atomic.
  - [ ] An object over the snapshot cap stores a reference and says so.
  - [ ] A second delete of the same object creates no second entry.
- **Test plan:** table-driven unit test over the type enum; restore round-trip test per type; large object fixture test.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (staged trash versus archive described, dated, untested).
- **Baseline:** [~] Tasks only (`tasks/trash.ts`). No table, no handler, no page; the module comment says the handler persists to a JSON side table until a dedicated table is granted.
- **Arabic and RTL:** Titles use `dir="auto"`. Times use the interface locale. The trash table mirrors under RTL with logical columns.

### HIS-002 Trash survives sync

- **Parent / sub-features:** parent HIS-001, children HIS-002.1 to HIS-002.2
- **What it does:** A deletion on one device is a deletion everywhere, and a restore on one device is a restore everywhere, without a snapshot merge bringing deleted rows back.
- **Rules and edge cases:**
  1. Deleting writes a tombstone `{table, record_key, deleted_at, deleted_by}` through the existing `recordDeletionTombstone` path, so `mergeBackup` already understands it.
  2. A tombstone newer than a live row deletes it on merge. An edit newer than the tombstone restores the row and is marked restored in the activity log.
  3. Restoring writes a restore marker with the restore time; a merge treats the later of tombstone and restore as the current intent.
  4. The trash entry itself syncs as a row in `trash_entries`, so the trash list is the same on every device.
  5. Purging after the retention window deletes the entry and keeps the tombstone, so a stale device cannot resurrect a purged object.
  6. A three-device test is required: delete on A, edit on B, merge all three, expected result is a restored object carrying B's edit, with one activity entry per step.
  7. Clock skew is bounded: if a device clock is more than 5 minutes off the server or peer time, its tombstones are stamped with the received time instead, and the substitution is logged.
- **Data:** existing `sync_tombstones` plus `trash_entries`; a `restore_markers(table, record_key, restored_at)` table or a column, decided at implementation, migration 040.
- **API and events:** none new; merge path in `packages/db/src/sync.ts` extended; events `trash.restored` on the receiving device.
- **UI:** a "restored after a sync" line in the activity log entry.
- **Repo placement:** `packages/db/src/sync.ts` (extend `mergeBackup`), `packages/db/src/repos/sync-meta.ts` (extend), tests `packages/db/tests/trash-sync.test.ts` (new).
- **Dependencies:** HIS-001, HIS-030, HIS-035.
- **Acceptance:**
  - [ ] Delete on A and merge removes the row on B and C.
  - [ ] Edit newer than the delete restores with the edit.
  - [ ] Purge plus tombstone prevents resurrection from a stale device.
  - [ ] Skew over 5 minutes substitutes the received time and logs it.
- **Test plan:** three-database merge test in `packages/db/tests`; fake-clock skew test; purge test.
- **Sources:** repo `packages/db/src/sync.ts` header guarantees and `tasks/trash.ts` comment on why deletions were local.
- **Baseline:** [~] `sync_tombstones`, `recordDeletionTombstone` and `mergeBackup` exist in `packages/db/src/sync.ts` and `packages/db/src/repos/sync-meta.ts`. No trash entry sync, no restore marker, no skew bound.
- **Arabic and RTL:** No direction-specific behavior.

### HIS-003 Restoring a child whose parent is gone

- **Parent / sub-features:** parent HIS-001, children HIS-003.1
- **What it does:** Handles the case where a user restores a row, block or page whose parent is still in the trash or was purged, without creating orphans.
- **Rules and edge cases:**
  1. If the parent is in the trash, restore offers two actions: restore the chain, or restore to a chosen destination.
  2. Restoring the chain restores ancestors in order, each with its own entry marked restored, and reports the count.
  3. If the parent was purged, the object restores to a stated fallback: a row to its table, a block to a "restored blocks" page, a page to the workspace root.
  4. The fallback is shown before restore, with the destination named, and never happens silently.
  5. A restored page whose original parent is purged gets a breadcrumb note "restored from trash" that can be removed.
  6. Restoring into a destination the user cannot write to is refused with a specific error, and the picker excludes those destinations.
- **Data:** no new fields beyond `parent_type` and `parent_id` in HIS-001.
- **API and events:** `POST /api/trash/:id/restore` with `{mode: 'chain' | 'destination', destinationId?}`.
- **UI:** restore dialog with the two modes and a destination picker.
- **Dependencies:** HIS-001, HIS-004.
- **Acceptance:**
  - [ ] Chain restore restores ancestors in order and reports the count.
  - [ ] Purged parent restore uses the stated fallback and says so before acting.
  - [ ] Restoring to an unwritable destination is refused and excluded from the picker.
- **Test plan:** unit tests for the three cases; handler test for the refusal; manual restore into a fallback.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (restore scope described; a database container restore is not full content recovery).
- **Baseline:** [ ] Not built. `restoreFromTrash` returns the snapshot only.
- **Arabic and RTL:** Fallback page names are translated. Titles use `dir="auto"`.

### HIS-004 Retention window and its display

- **Parent / sub-features:** parent HIS-001, children HIS-004.1
- **What it does:** Keeps deleted objects restorable for a stated period and shows the remaining days everywhere the object is mentioned.
- **Rules and edge cases:**
  1. Retention is 30 days for every type, from one constant, replacing the task-only `TRASH_TTL_DAYS`.
  2. The trash list shows "N days left" per entry and sorts by deletion time descending.
  3. Expiry is computed from the entry's `deleted_at` in UTC, and displayed in the user's time zone.
  4. A corrupt or missing timestamp fails closed: the entry counts as expired, matching the existing `isExpired` behavior, and is purged on the next pass.
  5. Purge runs on app start, after any delete, and on a daily scheduled job when a scheduler exists; each pass is idempotent.
  6. Purge reports the count and the reclaimed bytes to the activity log.
  7. The retention window is stated in the trash page header and in the delete confirmation, so a user is never surprised.
  8. Changing the retention constant is a migration, not a setting, until a plan system exists. A per-user longer window is `[unverified]`.
- **Data:** `trash_entries.expires_at` computed at insert; index on `expires_at`.
- **API and events:** `POST /api/trash/purge` (internal), event `trash.purged` with count and bytes.
- **UI:** header sentence with the window, per-entry days left, purge report line.
- **Repo placement:** Real: `TRASH_TTL_DAYS`, `daysUntilExpiry` and `isExpired` in `packages/core/src/tasks/trash.ts`, task only, and a deletions list at `apps/web/app/settings/deletions/page.tsx` (30 days, search, CSV). Not built: one constant across types, and an "N days left" display in the list.
- **Dependencies:** HIS-001.
- **Acceptance:**
  - [ ] One constant drives every type.
  - [ ] Days left matches the UTC computation across a daylight saving change.
  - [ ] Corrupt timestamps purge instead of showing rot.
  - [ ] Purge is idempotent across two runs.
- **Test plan:** fake-clock tests around the boundary and a DST change; corrupt-stamp test; idempotence test.
- **Sources:** repo `tasks/trash.ts` for the 30 day value and fail-closed behavior.
- **Baseline:** [x] 30 days for tasks in `tasks/trash.ts`. [ ] Same constant for all types.
- **Arabic and RTL:** "N days left" uses the interface locale's plural rules, and Arabic needs six plural forms handled by area 13's plural helper.

### HIS-005 Emptying the trash

- **Parent / sub-features:** parent HIS-001, children HIS-005.1
- **What it does:** Permanently removes everything in the trash after a confirmation that states the count, and cannot be undone.
- **Rules and edge cases:**
  1. The confirmation requires typing the entry count, not a fixed word, so the user sees what they are removing.
  2. The dialog lists the counts per type and the total size in bytes.
  3. Emptying is not undoable and the dialog says so in one sentence, before the confirm button.
  4. Emptying runs in one transaction per batch of 100 entries (proposal), reports progress and can be cancelled between batches; entries already purged stay purged.
  5. Attachments referenced only by purged entries are deleted from storage and the reclaimed bytes are reported.
  6. An object still referenced by a live page (an attachment reused in two pages) is not deleted from storage; the reference count decides.
  7. The activity log records one entry per empty action with the count and bytes, not one per object.
- **Data:** no new fields; storage reference counts read from existing asset tables.
- **API and events:** `POST /api/trash/empty`; event `trash.emptied`.
- **UI:** confirmation with counts and typed number, progress with cancel, result summary.
- **Repo placement:** `packages/core/src/trash/purge.ts` (new), handler under `apps/web/src/server/handlers/trash/`.
- **Dependencies:** HIS-001, HIS-006.
- **Acceptance:**
  - [ ] Wrong typed number keeps the confirm disabled.
  - [ ] Cancel between batches leaves purged entries purged and the rest in place.
  - [ ] A still-referenced attachment is not deleted from storage.
  - [ ] One activity entry per empty action.
- **Test plan:** unit tests for batching and reference counting; handler test; manual cancel mid-run.
- **Sources:** none external.
- **Baseline:** [ ] No empty action exists; tasks have `purgeExpired` only.
- **Arabic and RTL:** Counts and byte sizes use locale formatting. The dialog mirrors.

### HIS-006 Permanent delete and attachment reclamation

- **Parent / sub-features:** parent HIS-005, children HIS-006.1
- **What it does:** Makes a permanent delete actually free the bytes it promised, including images, audio and file attachments, and reports what was freed.
- **Rules and edge cases:**
  1. Deleting a page permanently deletes its blocks, its comment threads, its history snapshots and its assets not referenced elsewhere.
  2. Every asset has a reference count computed from live rows, not a stored counter, so a stale counter cannot keep garbage forever or delete a live file.
  3. Reclamation reports bytes per type: images, audio, files, database rows.
  4. A storage delete failure leaves the database row intact and retries on the next purge pass, rather than orphaning a file with no row.
  5. Shared material assets (area 15 channels) are not deleted by a local permanent delete; the channel manifest owns them.
  6. The result summary is also written to the activity log, so a user can see when space was actually freed.
- **Data:** asset tables already exist (`images`, plus file and audio assets); reference counting query in `packages/db/src/repos/`.
- **API and events:** part of `POST /api/trash/empty` and `DELETE /api/trash/:id?permanent=true`.
- **UI:** result summary with bytes per type.
- **Dependencies:** HIS-005, area 15 asset rules.
- **Acceptance:**
  - [ ] A shared attachment survives a permanent delete of one referencing page.
  - [ ] Storage failure keeps the row and retries later.
  - [ ] Bytes per type are reported and match the file sizes.
- **Test plan:** unit test of the reference query; failure injection test for storage delete; byte accounting test.
- **Sources:** none external.
- **Baseline:** [ ] No asset reclamation. `purgeExpired` returns ids only.
- **Arabic and RTL:** Byte and size formatting uses the interface locale.

### HIS-007 Trash for attachments and assets alone

- **Parent / sub-features:** parent HIS-001, children HIS-007.1
- **What it does:** Covers deleting a file or image directly from an asset list or a picker, where the object has no page parent.
- **Rules and edge cases:**
  1. Deleting an asset that is still referenced by a live block is refused with the count of references and a list of the first 5 pages.
  2. Deleting an unreferenced asset moves it to the trash with `objectType = asset` and a thumbnail in the entry.
  3. Restoring an asset restores the file and leaves it unreferenced until the user reattaches it; the restore result says so.
  4. Assets deleted by cascade (page permanent delete) do not get their own trash entry, because HIS-006 already reclaims them.
  5. The trash entry for an asset stores the storage key, not the bytes, so the trash does not double the storage use.
- **Data:** `trash_entries` with `object_type = 'asset'` and `snapshot_kind = 'storage_ref'`.
- **API and events:** `DELETE /api/assets/:id`, restore through HIS-001.
- **UI:** asset list with delete, trash entry with thumbnail, reference warning dialog.
- **Dependencies:** HIS-001, HIS-006.
- **Acceptance:**
  - [ ] Referenced asset delete is refused with counts and page names.
  - [ ] Restored asset is unreferenced and says so.
  - [ ] Trash stores a storage key, not a copy, checked by size before and after.
- **Test plan:** unit tests for the reference check; storage size assertion; manual restore.
- **Sources:** none external.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** File names use `dir="auto"`.

### HIS-008 Trash search, filter and sort

- **Parent / sub-features:** parent HIS-001, children HIS-008.1
- **What it does:** Makes a 30 day trash usable: find the thing you deleted by name, type, person or date.
- **Rules and edge cases:**
  1. Search matches title text and, for pages, the first 200 characters of the snapshot body.
  2. Filters: type, deleted by, deleted via, date range, and expiry within 3 days.
  3. Sort options: newest first (default), oldest first, largest first, expiring soonest.
  4. Results paginate at 50 and the count is shown before paging.
  5. Search runs over the snapshot text stored in the entry, not over live tables, so a purged page cannot reappear in results.
  6. An empty result states the active filters and offers to clear them.
- **Data:** an FTS index on `trash_entries(title, snapshot_text)` or a LIKE query for the first version, decision noted at implementation.
- **API and events:** `GET /api/trash?q=&type=&deletedBy=&from=&to=&sort=&cursor=`.
- **UI:** search field, filter chips, sort menu, empty state.
- **Dependencies:** HIS-001.
- **Acceptance:**
  - [ ] Search finds a deleted page by body text.
  - [ ] Filters combine and the empty state names them.
  - [ ] Pagination caps at 50 with a total count.
- **Test plan:** handler tests per filter; FTS fixture test; empty state check.
- **Sources:** none external.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Arabic search must normalize alef variants and tashkeel, using the same normalizer as area 04 search.

### HIS-009 Trash for schema objects

- **Parent / sub-features:** parent HIS-001, children HIS-009.1
- **What it does:** Extends the trash to properties, types and views, whose deletion is not covered by row or page history.
- **Rules and edge cases:**
  1. A deleted property or type goes to the trash with its definition and, by reference, the values it held (HIS-080).
  2. Restore brings back the definition and the values, not an empty column.
  3. Before deletion the dialog shows how many rows hold a value and requires a typed confirmation of that count.
  4. A view delete is restorable without touching rows.
  5. Schema entries expire on the same 30 day window and are purged with the rest.
- **Data:** `trash_entries` with `object_type` values `property`, `type`, `view`.
- **API and events:** delete and restore through HIS-001 routes with the schema object types.
- **UI:** confirmation with value counts, restore result.
- **Dependencies:** HIS-001, HIS-080.
- **Acceptance:**
  - [ ] Deleting a property with values and restoring returns the values, checked by a row query.
  - [ ] The confirmation requires the exact value count.
  - [ ] Purging a schema entry does not touch rows.
- **Test plan:** integration test per schema type; typed confirmation test.
- **Sources:** `../research/gap2c-anytype-coda-capacities-craft-recovery.md` (repeats; credited as caution only).
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Property names use `dir="auto"`.

### HIS-010 Undo scope and reload survival

- **Parent / sub-features:** parent HIS-000, children HIS-010.1 to HIS-010.2
- **What it does:** Undo works per page, survives a reload for the current session, and never silently reverses someone else's change.
- **Rules and edge cases:**
  1. Each page has its own undo stack. Switching pages does not clear it, and undo in page B never applies to page A.
  2. The stack persists to `sessionStorage` on every push, capped at 100 KB per page (proposal), and restores on reload within the same tab session.
  3. A restored stack is marked "session" in the UI; closing the tab ends it.
  4. Undo never crosses a sync boundary silently: if a remote operation touched the same block after the local operation, undo asks "This block changed elsewhere. Undo anyway?" and shows both versions.
  5. Remote operations are never pushed onto the local stack, matching the `tasks/undo.ts` rule that undo is session-scoped and not synced.
  6. The stack is per user per page, so two people in one browser profile do not share it.
  7. An operation whose target no longer exists is skipped with a toast naming the reason, never applied blindly.
- **Data:** undo entries in `sessionStorage` under `undo:<pageId>`; no SQLite table.
- **API and events:** none; undo applies through normal editor operations.
- **UI:** undo and redo controls with labels ("Undo: deleted 3 blocks"), the remote-change confirmation.
- **Repo placement:** `packages/core/src/history/undo.ts` (new, generalizing `tasks/undo.ts`), client `apps/web/src/lib/undo-store.ts` (new).
- **Dependencies:** HIS-011, HIS-012, COL-010.
- **Acceptance:**
  - [ ] Reload within a tab session keeps the stack and undo works.
  - [ ] Undo after a remote edit asks before applying.
  - [ ] Remote operations never appear on the local stack.
  - [ ] A missing target is skipped with a named reason.
- **Test plan:** unit tests for stack persistence and caps; Playwright reload and undo; two-client remote-change test.
- **Sources:** repo `packages/core/src/tasks/undo.ts` for the session-scoped model and the stale-reversal guard.
- **Baseline:** [~] Task undo exists (`tasks/undo.ts`, limit 20, kind-only guard). No page undo, no persistence, no remote-change check.
- **Arabic and RTL:** Undo labels are translated with the object name inside, using `dir="auto"`.

### HIS-011 Bulk operations as one undo step

- **Parent / sub-features:** parent HIS-010, children HIS-011.1
- **What it does:** A bulk action (delete 20 rows, move 40 blocks, retag 100 cards) is one undo step, and undo restores every item.
- **Rules and edge cases:**
  1. A bulk operation carries one operation id and a list of item changes, pushed as one stack entry.
  2. Undo reverses the whole list or reports which items could not be reversed, with counts.
  3. Partial reversal is possible when one item changed elsewhere; the user sees "18 of 20 restored" and the two conflicts.
  4. A bulk delete pairs with trash entries (HIS-001) so undo restores from the trash rather than from the stack payload.
  5. Bulk operations over 1,000 items (proposal) are chunked for application but remain one undo entry, with the entry holding a reference to the chunk log.
  6. Redo of a bulk operation reapplies the same item list, not a re-run of the query, so a changed table does not change what redo does.
- **Data:** undo entry payload `{opId, kind, items: [...]}`; chunk log referenced by id.
- **API and events:** none; the operation id comes from the client.
- **UI:** undo label with counts, partial result summary.
- **Dependencies:** HIS-010, HIS-001.
- **Acceptance:**
  - [ ] Bulk delete is one stack entry and undo restores all items.
  - [ ] A conflicted item produces a partial result with counts.
  - [ ] Redo reapplies the recorded list, not a fresh query.
- **Test plan:** unit tests for the payload and partial reversal; integration test with a 1,000 item bulk.
- **Sources:** none external.
- **Baseline:** [ ] Task undo handles single ops only; bulk paths call it per item.
- **Arabic and RTL:** Counts use locale numerals.

### HIS-012 Undo toast and its timing

- **Parent / sub-features:** parent HIS-010, children HIS-012.1
- **What it does:** After a destructive action, shows an undo affordance long enough to use, without blocking the screen.
- **Rules and edge cases:**
  1. The toast appears for destructive actions only: delete, bulk delete, move to trash, remove from deck, clear history.
  2. Minimum visible time is 8 seconds (proposal), extended to 15 seconds while the pointer or focus is inside the toast.
  3. The toast never covers the primary action area; it sits at the inline-end bottom and moves up when a keyboard is open on mobile.
  4. One toast at a time; a second destructive action replaces the first and states "previous action is still in the trash".
  5. The toast is reachable by keyboard and its action has an accessible name that includes the object.
  6. Dismissing the toast does not undo, and the action stays available in the trash for its retention window.
  7. Under reduced motion the toast appears without sliding.
- **Data:** none.
- **API and events:** none.
- **UI:** toast component with action and dismiss, timing rules.
- **Repo placement:** `apps/web/src/components/feedback/UndoToast.tsx` (new or existing toast extended, verify at implementation).
- **Dependencies:** HIS-010, area 16 a11y rules.
- **Acceptance:**
  - [ ] The toast stays at least 8 seconds and extends while hovered.
  - [ ] A second destructive action replaces it with the stated sentence.
  - [ ] Keyboard users can trigger undo from the toast.
  - [ ] Reduced motion removes the slide.
- **Test plan:** fake-timer UI test; keyboard test; visual check on mobile with a keyboard open.
- **Sources:** none external.
- **Baseline:** [~] Task rows have an undo path. No timed toast with these rules.
- **Arabic and RTL:** The toast sits on the inline-end side and mirrors. Object names use `dir="auto"`.

### HIS-013 Undo of a delete restores position

- **Parent / sub-features:** parent HIS-010, children HIS-013.1
- **What it does:** Undoing a delete puts the object back where it was, in the same order, not at the end of the list.
- **Rules and edge cases:**
  1. The trash entry stores `parent_type`, `parent_id` and `position`, captured before deletion.
  2. Restore uses the stored position when the parent still exists; if the position is now occupied, the object is inserted before the occupant.
  3. For fractional order lists, the stored position is the neighbor pair, and restore computes a new fraction between the current neighbors.
  4. For pages in a tree, position is the index among siblings, and a deleted parent falls back to HIS-003.
  5. Restoring a card into a deck respects the deck's new-card order and marks it "restored" so it is not treated as new for scheduling.
  6. If the position cannot be restored, the object goes to the end and the result says "added at the end" with the reason.
- **Data:** `position_json` in `trash_entries`.
- **API and events:** part of restore.
- **UI:** result line stating where the object landed.
- **Dependencies:** HIS-001, HIS-003, area 03 order rules.
- **Acceptance:**
  - [ ] Restore returns the object to its index in a list.
  - [ ] Occupied position inserts before the occupant.
  - [ ] A card restored into a deck is not scheduled as new.
  - [ ] Unrestorable position lands at the end with a stated reason.
- **Test plan:** unit tests per container type; integration test with fractional order; card scheduling assertion.
- **Sources:** none external.
- **Baseline:** [ ] `restoreFromTrash` returns a snapshot with no position handling.
- **Arabic and RTL:** No direction-specific behavior; list order is logical.

### HIS-014 Redo

- **Parent / sub-features:** parent HIS-010, children HIS-014.1
- **What it does:** Redo reverses an undo, with the same staleness rules, and is cleared by any new edit.
- **Rules and edge cases:**
  1. Redo is available only after an undo and holds at most the undone entries in that session.
  2. Any new edit clears the redo stack, because replaying an old operation over new work is a conflict by construction.
  3. Redo of a delete re-deletes through the normal delete path, so a fresh trash entry is created and the old one stays until purge.
  4. Redo of an update checks the same "current equals the undo's before value" guard that `reverseUpdateOp` uses, and skips when stale.
  5. Redo of a bulk operation uses the recorded item list (HIS-011 rule 6).
  6. Redo is per page, like undo, and does not survive reload.
- **Data:** redo stack in memory only, capped at 20.
- **API and events:** none.
- **UI:** redo control with label and disabled state.
- **Dependencies:** HIS-010, HIS-011.
- **Acceptance:**
  - [ ] A new edit clears redo.
  - [ ] Redo of a delete creates a fresh trash entry.
  - [ ] Stale redo is skipped, not forced.
  - [ ] Redo does not survive reload.
- **Test plan:** unit tests for clearing and staleness; Playwright undo and redo sequence.
- **Sources:** repo `tasks/undo.ts` for the guard pattern.
- **Baseline:** [ ] No redo. `tasks/undo.ts` has undo only.
- **Arabic and RTL:** Labels translated.

### HIS-015 Undo across navigation

- **Parent / sub-features:** parent HIS-010, children HIS-015.1
- **What it does:** Defines what the undo shortcut does when the user has moved to another page or another surface since the edit.
- **Rules and edge cases:**
  1. Undo applies to the page currently in focus. If that page has an empty stack, the control is disabled rather than undoing something on another page.
  2. A global "undo last action" is not offered, because it would act on a surface the user cannot see.
  3. Navigating away from a page with a pending undo keeps its stack in `sessionStorage` for the tab session.
  4. The keyboard shortcut is the platform standard (Ctrl+Z, Cmd+Z) inside editors and text fields, and never hijacks a native text undo inside an input.
  5. In a database view, undo applies to the last row operation, not to the last page text edit.
  6. Undo is not available in read-only views and the shortcut falls through to the browser.
- **Data:** none.
- **API and events:** none.
- **UI:** disabled undo with a tooltip naming the reason.
- **Dependencies:** HIS-010.
- **Acceptance:**
  - [ ] Undo on an empty page stack is disabled, not redirected.
  - [ ] The shortcut does not override native text undo inside inputs.
  - [ ] Read-only views let the browser handle the shortcut.
- **Test plan:** keyboard tests in three surfaces; Playwright navigation test.
- **Sources:** none external.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** No direction-specific behavior.

### HIS-016 Undo when a remote change touched the same block

- **Parent / sub-features:** parent HIS-010, children HIS-016.1
- **What it does:** Prevents undo from silently reverting a collaborator's work, by detecting overlap and asking with both versions shown.
- **Rules and edge cases:**
  1. Overlap is detected when a remote operation on the same block arrived after the local operation was pushed.
  2. The prompt shows the local operation, the remote change and the current text, side by side.
  3. Choices are: undo my change only, keep everything, or open the block history.
  4. "Undo my change only" applies an inverse that preserves the remote text, computed by the merge model, and is one operation.
  5. The prompt appears at most once per operation; dismissing it leaves the change in place.
  6. If the remote change deleted the block, undo restores the block with the local pre-edit text and marks it restored.
  7. No prompt is shown when the page has no collaborators active and no remote operations arrived, so single-user undo stays instant.
- **Data:** overlap check uses the operation log sequence (COL-005) and block ids.
- **API and events:** none new.
- **UI:** three-way prompt with the three choices.
- **Dependencies:** HIS-010, COL-005, COL-010.
- **Acceptance:**
  - [ ] A remote edit to the same block triggers the prompt.
  - [ ] "Undo my change only" preserves the remote text.
  - [ ] A remote delete makes undo restore the block and mark it.
  - [ ] Single-user undo shows no prompt.
- **Test plan:** two-client integration tests per rule; unit test of the overlap detector.
- **Sources:** none external.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** The three-way view uses logical columns and per-block direction.

### HIS-017 Undoing an assistant edit

- **Parent / sub-features:** parent HIS-010, children HIS-017.1
- **What it does:** An applied AI proposal (COL-047) is one undo step attributed to the assistant, and undo removes exactly that change.
- **Rules and edge cases:**
  1. Applying a proposal pushes one undo entry with actor "assistant" and the proposal id.
  2. Undo removes every block the proposal inserted, restores every block it replaced and re-adds every block it deleted, as one operation.
  3. If a human edited an inserted block after the proposal, undo asks first, using the HIS-016 prompt.
  4. The history entry for the apply and the undo names the assistant as actor, so the audit trail is honest.
  5. Undo of an assistant edit is available for the session; after reload the history view (HIS-021) is the recovery path.
  6. A rejected or expired proposal has no undo entry because nothing was applied.
- **Data:** undo entry carries `actor = 'assistant'` and `proposal_id`.
- **API and events:** none new.
- **UI:** undo label "Undo assistant edit", history entry actor label.
- **Dependencies:** HIS-010, COL-047, HIS-020.
- **Acceptance:**
  - [ ] Undo of an applied proposal reverses inserts, replaces and deletes in one step.
  - [ ] A later human edit to an inserted block triggers the prompt.
  - [ ] History names the assistant as actor.
- **Test plan:** unit test over a mixed proposal; Playwright apply then undo; history assertion.
- **Sources:** none external.
- **Baseline:** [ ] Not built.
- **Arabic and RTL:** Labels translated; assistant name stays English.

### HIS-018 Undo depth and memory limits

- **Parent / sub-features:** parent HIS-010, children HIS-018.1
- **What it does:** Bounds how far back undo goes and how much memory it may hold, with a stated policy when the limit is reached.
- **Rules and edge cases:**
  1. Default depth is 50 entries per page (proposal), with the existing task stack moving from 20 to the same constant.
  2. Total undo memory per tab is capped at 2 MB (proposal); when the cap is hit, the oldest entries are dropped first and the UI says "older steps are no longer undoable".
  3. Entries store diffs, not full snapshots, except for deletes which reference the trash entry.
  4. An entry larger than 256 KB (proposal) is stored as a reference to the trash or history entry rather than inline.
  5. Dropping entries never breaks the chain: each entry is independent and applies against current state with its own staleness guard.
  6. The caps are constants in one module and are asserted by a unit test so a change is deliberate.
- **Data:** constants in `packages/core/src/history/limits.ts` (new).
- **API and events:** none.
- **UI:** the stated sentence when entries were dropped.
- **Dependencies:** HIS-010, HIS-011.
- **Acceptance:**
  - [ ] Depth and memory caps are enforced by tests.
  - [ ] Dropping old entries produces the stated sentence once.
  - [ ] Large entries are stored by reference.
- **Test plan:** unit tests with synthetic large entries; UI check of the sentence.
- **Sources:** none external.
- **Baseline:** [~] `UNDO_STACK_LIMIT = 20` for tasks. No memory cap, no diff storage.
- **Arabic and RTL:** The sentence is translated.

### HIS-019 Undo coverage matrix

- **Parent / sub-features:** parent HIS-010, children HIS-019.1
- **What it does:** States, per object type, which actions are undoable, which go through the trash instead, and which are not recoverable, so no screen promises more than it delivers.
- **Rules and edge cases:**
  1. The matrix covers: page create, page delete, block insert, block delete, block move, text edit, row insert, row delete, cell edit, property delete, deck delete, card delete, attachment delete, comment delete, settings change, import, bulk import.
  2. Each cell is one of `undo`, `trash`, `both`, `none`, with a reason for `none`.
  3. `none` is allowed only for actions whose recovery is a backup restore, and the UI must say so at the point of action.
  4. The matrix is generated from a single data file and the same file drives the UI hints, so the documentation cannot drift from behavior.
  5. A test asserts that every action in the app's action registry has a matrix row, failing when a new action is added without one.
  6. Import is `none` for undo and recoverable only through the import report plus a backup, and the import dialog says this.
- **Data:** `packages/core/src/history/coverage.ts` (new) as the single source.
- **API and events:** none.
- **UI:** inline hints from the matrix at the point of destructive action.
- **Dependencies:** HIS-001, HIS-010, HIS-050.
- **Acceptance:**
  - [ ] Every action in the registry has a matrix row, checked by a test.
  - [ ] `none` cells appear as hints at the point of action.
  - [ ] The matrix drives the UI hints from the same file.
- **Test plan:** registry coverage test; UI hint test for two actions.
- **Sources:** none external.
- **Baseline:** [ ] No coverage matrix.
- **Arabic and RTL:** Hint sentences are translated from the matrix codes, not hardcoded per screen.
