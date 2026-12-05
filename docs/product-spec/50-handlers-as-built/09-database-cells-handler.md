# 50.9 Database batched cell write handler (AS-BUILT)

FINAL: Spec batch 1 closed. Documentation only, not implementation complete; grounding and unverified notes remain as stated.

Header: read at origin/main `fbc23572355a94d67dc050de080681caf2c50f0c`. Template: `../00-entry-template.md`. Rules come from `apps/web/src/server/handlers/databases/[id]/cells/route.ts` (62 lines), the planner in `packages/core/src/databases/grid-paste.ts`, the storage code in `packages/db/src/repos/database-grid.ts` and the error mapping in `databases/route.ts`. The caller is `apps/web/src/components/databases/useGridEdit.tsx` through `apps/web/src/lib/databases-api.ts`. The intended contract is DBS-228 (multi-cell paste and fill) in `03-databases/14-cell-row-editing.md`, which is not edited here and still lists the route as a proposal. These entries record what the route does today. Nothing here was run; `apps/web/tests/database-grid-api.test.ts` (four tests) was read for coverage only.

### GRC-101 The two-step paste and fill: dry run, then commit

- **Parent / sub-features:** GRC (grid cell write handler as built). Children: GRC-102. Contract: DBS-228 rules 1 to 5.
- **What it does:** `POST /api/databases/:id/cells?workspaceId=` plans or commits a paste of tab separated text, or a fill down or across, into a block of cells. A call without `fingerprint` only plans. A call with the plan's fingerprint commits exactly that plan.
- **Rules and edge cases:**
  1. `workspaceId` must be a 26 character id in the query string, otherwise 400 "A valid workspaceId is required". An unknown database or workspace is 404; a locked database is 409; other database rule failures are 400 with `{ code }`.
  2. The body is a strict union, so any unknown key returns 400. Paste: `op`, `text` (up to 512 KB), `rowIds` (1 to 10000), `propertyIds` (1 to 100), optional `locale` (`decimal` of `.` or `,`, `dateOrder` of `iso`, `dmy` or `mdy`). Fill: `op`, `direction` (`down` or `right`), `rowIds`, `propertyIds`, optional `series`. Both take optional `fingerprint` (64 hex characters) and `confirmCells` (0 to 10000).
  3. The browser sends row ids from the anchor cell downward and property ids from the anchor rightward. Every row must exist and not be trashed and every property must be active, otherwise the whole call fails (`row_not_found`, or the property rule) before any plan is made.
  4. Paste cuts one trailing newline, splits rows on tabs, and refuses with `add_property_first` when the widest line is wider than the property list. With no `locale` it reads numbers as `.` decimals and dates as ISO; the grid hook does not send a locale, so a comma-decimal clipboard is read with the default.
  5. Paste past the last row appends rows, up to 200 (`grid_new_rows`, "Import a file for more"). More than 10000 cells fails with `grid_limit`.
  6. A cell that cannot be read, or that targets a computed property, is listed under `issues` with row, column, raw text and a reason (`bad_date`, `bad_number`, `bad_checkbox`, `unknown_option_policy`, `too_long`, otherwise `invalid_value`). It is not written. The other cells still commit, so a commit can be partial by design (DBS-228 rule 2).
  7. Fill copies the first row (down) or first property (across) over the rest. It needs at least 2 rows or properties (`grid_empty`). With `series: true` a number base becomes base plus the step number; for any other type `series` is ignored. The cell value is checked against the target property, and a failure becomes an issue.
  8. The dry run returns 200 `{ committed: false, plan, undoToken: null }` where the plan holds `writes` (row, property, value before and after), `newRows`, `issues`, `cellCount`, `needsConfirm` and `fingerprint`.
  9. A commit needs a fingerprint equal to a fresh plan made inside the same transaction, else 400 `stale_grid`. The fingerprint covers the id, update time and trash state of every row in the database, so an edit to any row, even one outside the pasted block, makes it stale.
  10. A plan over 1000 cells needs `confirmCells` equal to the plan's `cellCount` (`confirm_required`). The count includes cells that ended as issues. The server states the threshold only in the plan.
  11. A commit with no writes and no new rows returns `committed: true` and a null `undoToken`.
- **Data:** inserts `database_rows` and a row page per appended row; upserts or deletes `database_values` (a null value deletes the stored value); a title cell updates the row page title instead.
- **API and events:** the POST above. No events.
- **UI:** `useGridEdit.tsx` always sends the dry run first, shows the confirm dialog when `needsConfirm`, then commits with the fingerprint, adding `confirmCells`. It reports issues and shows "nothing to write" when the plan has no writes.
- **Repo placement:** `cells/route.ts` lines 15 to 62; `grid-paste.ts` lines 28 to 223; `database-grid.ts` lines 67 to 153.
- **Dependencies:** `DBS-034`, `DBS-220`, `DBS-228`; import parsers `parseImportCell`.
- **Acceptance:**
  - [ ] A dry run changes nothing and returns a fingerprint; the same body with that fingerprint commits.
  - [ ] An edit to another row between the dry run and the commit returns 400 `stale_grid`.
  - [ ] A paste of 1001 cells without a matching `confirmCells` returns 400 `confirm_required`.
  - [ ] A paste of 201 rows beyond the block returns `grid_new_rows`.
  - [ ] Target: the grid hook sends the learner's locale on paste; today it sends none and documents the present state.
- **Test plan:** `database-grid-api.test.ts` covers a paste with a bad cell and one-step undo, row append with a too-wide paste, fills with and without `series`, and the 1000 cell confirmation with the new row cap. Add cases for the stale fingerprint after an unrelated edit, a locked database, a computed property target and a comma-decimal paste.
- **Sources:** the files above (read).
- **Baseline:** [x] works; DBS-228 still says proposal for the route and the Alt-key series (the route uses a `series` flag).
- **Arabic and RTL:** pasted text is read as given; Arabic-Indic digits are not converted by this route (the parser rules are DBS-181's and were not traced here).

### GRC-102 Undoing a grid write

- **Parent / sub-features:** GRC. Parent GRC-101. Contract: DBS-228 rule 6.
- **What it does:** `POST` with only `{ undoToken }` reverses one earlier commit as a single step.
- **Rules and edge cases:**
  1. The body must be exactly `{ undoToken }` with a 26 character id. Mixing it with other keys returns 400.
  2. The receipt behind a token lives in the memory of the server process only. It holds the database id, workspace id, every written cell with its old and new value, the ids of appended rows and an expiry of 7 days. A restart, a token older than 7 days, a different database or workspace, or more than 200 newer receipts (the oldest are dropped) returns 400 `undo_unavailable`.
  3. Undo first checks every written cell. If a row is trashed or any cell no longer equals the value this call wrote, nothing is undone and the call returns 400 `undo_conflict` "A cell changed after the paste or fill". A later edit is never overwritten.
  4. When the check passes the old values are restored in reverse order and the appended rows are moved to the trash, all in one transaction. Title cells restore the page title.
  5. The token is removed after a successful undo, so a second undo with the same token returns `undo_unavailable`.
  6. A locked database refuses undo like it refuses a write.
  7. Success returns 200 `{ committed: true, undoToken: null }`; `committed: true` here means the undo was applied.
  8. Because receipts are not stored, the contract's "every write is one undo step" holds only while the process lives and for 7 days.
- **Data:** restores `database_values`; sets appended rows deleted and their pages to trash.
- **API and events:** the POST above.
- **UI:** after a commit the status bar offers Undo with the token. A failure after a restart reaches the learner as the generic error text of the request helper; no special case was found.
- **Repo placement:** `cells/route.ts` lines 50 to 58; `database-grid.ts` lines 36 to 44 and 155 to 210.
- **Dependencies:** GRC-101; page tree functions for trash.
- **Acceptance:**
  - [ ] Undo right after a commit restores every cell and trashes appended rows.
  - [ ] Undo after any one pasted cell was edited returns `undo_conflict` and changes nothing.
  - [ ] A second undo with the same token fails with `undo_unavailable`.
  - [ ] Target: receipts persist across a restart so undo works for its full 7 days; today they are lost and documents the present state.
- **Test plan:** the existing test undoes in one step. Add a conflict case, a repeat undo, a different database and a restart simulation by clearing the receipt map.
- **Sources:** the files above (read).
- **Baseline:** [x] works inside one process run; undo after restart is unavailable by design of the in-memory map.
- **Arabic and RTL:** not applicable.
