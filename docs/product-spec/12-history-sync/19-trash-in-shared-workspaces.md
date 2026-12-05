# 12.19 Trash in a shared workspace

**Status:** reachable - `apps/web/src/server/handlers/pages/[id]/route.ts` exists and the import graph reaches it; `packages/db/tests/deletion-log.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (`deletedAt` on the page table only), HIS-001 (trash for every deletable object type), HIS-004 (retention window), HIS-005 (emptying the trash), HIS-081 (restoring a container restores its contents), COL-031 (roles and permission matrix), COL-210 (owner, editor and contributor). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Trash was written for one person's notes. In a shared workspace the same action means something else: whose trash, who can restore, what a member sees after an owner deletes their page. These entries state the shared rules without changing the single-user behavior.

### HIS-250 Whose trash an item goes to

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-250.1 to HIS-250.3
- **What it does:** States that a deleted shared item goes to the workspace trash, not to the deleter's personal trash, so the item stays where its owners can find it.
- **Rules and edge cases:**
  1. An item deleted inside a workspace goes to that workspace's trash, whoever deleted it.
  2. An item deleted in a personal space goes to the personal trash, even if the same account owns both.
  3. A member who deletes their own comment creates no trash entry; a comment delete is immediate and reversible by undo only (HIS-012).
  4. A page moved between a workspace and a personal space keeps one trash home: the space it was in when deleted.
  5. The workspace trash is one list, filtered by kind, not one list per member.
  6. A member without the delete permission never produces a trash entry, because the action is refused before it runs (COL-031).
  7. An item deleted by an owner who is later removed stays in the workspace trash and is restorable by the remaining owners (COL-214).
  8. A test asserts a workspace delete never writes to a personal trash and the reverse.
- **Data:** trash rows carry `workspace_id` or null; `deletedAt` extended to notes, decks, attachments and channels; migration: created at merge; number assigned then as main max+1; file name, object id and array position set then; no number stated here. number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** delete routes take the scope from the object, not from the caller; event `trash.item_added` with scope.
- **UI:** trash screen shows the workspace name in its header; a personal trash never lists workspace items.
- **Repo placement:** `packages/core/src/trash/index.ts` (new), `packages/db/src/schema.ts`, `packages/db/src/migrations/` (new), trash page `apps/web/app/trash/page.tsx`.
- **Dependencies:** HIS-001, HIS-004, COL-031, COL-214.
- **Acceptance:**
  - [ ] A workspace delete lands in the workspace trash.
  - [ ] A personal delete never lands in a workspace trash.
  - [ ] A comment delete creates no trash entry.
  - [ ] A removed owner's item stays restorable.
- **Test plan:** unit tests over the delete path per scope; a test for the comment case; a handler test for the trash scope field.
- **Sources:** none external.
- **Baseline:** [~] `deletedAt` exists on the page table; trash behavior is single-user and has no workspace scope.
- **Arabic and RTL:** The trash header names the workspace as a plain string that keeps its own direction; dates use the learner's calendar setting.

### HIS-251 The trash says whose item it was

- **Parent / sub-features:** parent HIS-250, children HIS-251.1 to HIS-251.2
- **What it does:** Shows, for each trashed item, who deleted it and who wrote it, so an owner can tell an accident from a decision.
- **Rules and edge cases:**
  1. Each row shows the author, the deleter and the delete time, all three, because in a workspace they differ.
  2. A row shows the item's last known location, so a restore puts it back where a reader expects.
  3. A row deleted by a scheduled cleanup shows `system` as the deleter.
  4. A member sees only rows they can restore; a contributor sees none (COL-210).
  5. Author and deleter names are the display names current at read time, with the stored id kept for the record.
  6. A row whose author has left the workspace still shows the author's name at the time of deletion, marked as a former member.
  7. Sorting by delete time is the default; sorting by author groups a member's items together.
  8. A test asserts author, deleter and time all appear and that a contributor sees an empty list.
- **Data:** trash rows keep `author_id`, `deleted_by`, `deleted_at`, `last_parent_id`.
- **API and events:** `GET /api/trash?scope=workspace`; no event.
- **UI:** trash table with author, deleter, time and location columns; empty state per role.
- **Repo placement:** `packages/core/src/trash/view.ts` (new); handler `apps/web/src/server/handlers/trash/route.ts` (new); table component in `apps/web/src/components/`.
- **Dependencies:** HIS-250, COL-210, COL-033.
- **Acceptance:**
  - [ ] Author, deleter and time are all shown.
  - [ ] A contributor sees an empty trash.
  - [ ] A former member's name is marked as such.
- **Test plan:** component tests per role; a unit test for the former-member label; a sort test.
- **Sources:** none external.
- **Baseline:** [ ] Trash rows carry no deleter and no author display.
- **Arabic and RTL:** Names keep their own direction inside an isolating span; the three columns mirror in RTL and times use Western digits.

### HIS-252 Restoring an item whose author has left

- **Parent / sub-features:** parent HIS-250, children HIS-252.1 to HIS-252.2
- **What it does:** Lets an owner restore an item after its author is gone, and states who owns it afterwards.
- **Rules and edge cases:**
  1. A restore by an owner succeeds even when the author is no longer a member.
  2. The restored item is owned by the workspace, with the original author kept as the recorded author.
  3. Comments and attachments of a restored page come back with it (HIS-081); a removed comment stays removed (COL-254).
  4. A restore into a parent that is gone puts the item at the workspace root and says so in one line.
  5. A restore of a page whose channel subscription was revoked leaves the page local and says so.
  6. A restore never re-adds the author as a member.
  7. A test asserts ownership after restore and that the author is not re-added.
- **Data:** `owner_kind` (`user`, `workspace`) on restored rows; no new table.
- **API and events:** `POST /api/trash/:id/restore`; event `trash.item_restored`.
- **UI:** restore action with a one-line notice when the parent is gone.
- **Repo placement:** `packages/core/src/trash/restore.ts` (new); handler `apps/web/src/server/handlers/trash/[id]/route.ts` (new).
- **Dependencies:** HIS-250, HIS-081, COL-214, COL-254.
- **Acceptance:**
  - [ ] An owner can restore after the author left.
  - [ ] The workspace owns the restored item.
  - [ ] The author is not re-added as a member.
  - [ ] A gone parent is stated, not silently replaced.
- **Test plan:** unit tests for the three restore cases; a membership test asserting no re-add; a handler test for the notice.
- **Sources:** none external.
- **Baseline:** [ ] Restore assumes the deleter is the author and the parent still exists.
- **Arabic and RTL:** The parent-gone notice is one translatable sentence; the item name keeps its own direction.

### HIS-253 Retention per workspace

- **Parent / sub-features:** parent HIS-250, children HIS-253.1 to HIS-253.2
- **What it does:** Lets a workspace set its own trash window within a stated range, and shows that number wherever a member deletes something.
- **Rules and edge cases:**
  1. The window is a workspace setting with a range of 7 to 90 days (proposal), default 30.
  2. Lowering the window expires older trash rows on the next cleanup run, never on the settings write.
  3. Raising the window does not bring back rows already purged.
  4. The delete confirmation names the workspace's window, not a generic number.
  5. The window change is recorded with old and new values (HIS-220).
  6. A personal space keeps the personal window, unaffected by any workspace setting.
  7. A cleanup run is bounded per pass and logged with the count it purged (HIS-205 pattern).
  8. A test asserts lowering expires on the next run and that raising revives nothing.
- **Data:** workspace settings key `trash_retention_days`; no new table.
- **API and events:** settings write path; event `trash.retention_changed`.
- **UI:** settings field with the range; delete confirmation reads the current window.
- **Repo placement:** settings module, cleanup job in `apps/worker/src/trash-cleanup.ts` (new).
- **Dependencies:** HIS-004, HIS-205, HIS-220, COL-130.
- **Acceptance:**
  - [ ] The window is per workspace with a stated range.
  - [ ] Lowering expires on the next run only.
  - [ ] Raising revives nothing.
  - [ ] The confirmation shows the workspace number.
- **Test plan:** unit tests for both directions; a cleanup-run test with a fixed clock; a UI test for the confirmation copy.
- **Sources:** none external; the 7 to 90 range is our proposal.
- **Baseline:** [ ] The retention window is a single value for the whole app.
- **Arabic and RTL:** The confirmation sentence is Arabic-ready; the day count uses Western digits with a localized plural form.

### HIS-254 Permanently deleting someone else's content

- **Parent / sub-features:** parent HIS-250, children HIS-254.1 to HIS-254.2
- **What it does:** Restricts permanent delete of a member's item to owners, and records it so the deletion can be explained later.
- **Rules and edge cases:**
  1. Only an owner can permanently delete an item another member wrote.
  2. The confirmation names the author and states that the item and its versions will not come back (HIS-094).
  3. A permanent delete of a page also drops its versions and its attachment objects when no other row points at them (HIS-245).
  4. A permanent delete writes an entry to the deletion log with actor, author, item name and time (HIS-073).
  5. The author is notified once, with no reporter or moderator identity involved.
  6. An editor can permanently delete their own item; a contributor cannot.
  7. A permanent delete of a channel version is refused, because a published version is a record (HIS-127).
  8. A test asserts an editor cannot permanently delete another member's item.
- **Data:** deletion log rows; no new table.
- **API and events:** `DELETE /api/trash/:id/permanent`; event `trash.item_purged`.
- **UI:** confirmation sheet with the author's name and the consequence sentence; owner-only action.
- **Repo placement:** `packages/core/src/trash/purge.ts` (new); handler under `apps/web/src/server/handlers/trash/`; log view in `apps/web/src/components/`.
- **Dependencies:** HIS-250, HIS-094, HIS-073, HIS-245, HIS-127.
- **Acceptance:**
  - [ ] An editor cannot permanently delete another member's item.
  - [ ] The confirmation names the author.
  - [ ] The deletion log entry holds actor and author.
  - [ ] A channel version cannot be purged.
- **Test plan:** authorization tests per role; a purge test that drops objects only when unreferenced; a log test.
- **Sources:** none external.
- **Baseline:** [~] A permanent delete is logged: the delete handlers write a `deletion_log` row through `logDeletion` (`packages/db/src/deletion-log.ts`), with `permanent` set when nothing restorable is kept, and the page path writes it beside the trash move and the page audit (`apps/web/src/server/handlers/pages/[id]/route.ts:62-72`). [ ] No role check exists on a permanent delete of someone else's content, which is this entry's other half.
- **Arabic and RTL:** The consequence sentence is one translatable string; the author's name keeps its own direction.

### HIS-255 Trash and history agree

- **Parent / sub-features:** parent HIS-250, children HIS-255.1 to HIS-255.2
- **What it does:** Makes the trash and the history tell one story: a delete appears in both, a restore appears in both, and a purge leaves a record in history only.
- **Rules and edge cases:**
  1. A delete writes one trash row and one activity entry, in one transaction.
  2. A restore writes one trash state change and one activity entry, in one transaction.
  3. A purge removes the trash row and writes an activity entry that says the item was purged.
  4. The activity log links to the trash row while it exists, and the link is plain text after a purge.
  5. A version history entry for a trashed page stays readable while the page is in trash.
  6. A history read never lists an item twice when it was trashed, restored and trashed again; the entries are in time order.
  7. A test asserts one activity entry per delete and per restore, and that a purge leaves exactly one.
- **Data:** activity entries reference `trash_id`; no new table.
- **API and events:** both writes in the same transaction; events `trash.item_added`, `trash.item_restored`, `trash.item_purged`.
- **UI:** activity log rows with a trash link or a purged label.
- **Repo placement:** `packages/core/src/trash/index.ts`, activity log writer in `packages/core/src/history/` (new).
- **Dependencies:** HIS-250, HIS-029, HIS-020.
- **Acceptance:**
  - [ ] A delete writes exactly one activity entry in the same transaction.
  - [ ] A purge leaves one entry and a dead link becomes text.
  - [ ] A repeated trash cycle lists entries in time order.
- **Test plan:** transaction tests for delete and restore; a purge test; a history read test for the repeated cycle.
- **Sources:** none external.
- **Baseline:** [~] On the page path the trash move, the page audit entry and the deletion log row are written in one handler (`apps/web/src/server/handlers/pages/[id]/route.ts:62-72`), so they are no longer separate paths. [ ] Not verified: whether they share one database transaction, and the other delete paths (notes, decks, canvases) were not read for the same ordering.
- **Arabic and RTL:** The purged label is one translatable word; activity sentences are Arabic-ready with Western digits for times.
