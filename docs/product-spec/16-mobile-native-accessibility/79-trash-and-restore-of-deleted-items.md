# 16.79 Trash and restore of deleted items

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover the recoverable delete pattern, grounded in `packages/core/src/tasks/trash.ts`, `apps/web/src/lib/task-trash.ts` and `apps/web/tests/task-trash-view.test.ts` (read). Core accessibility is 16.1.

### TTH-001 Trash with 30 day restore
- **Parent / sub-features:** TTH-000 recoverable deletes. Children TTH-002, TTH-003.
- **What it does:** Deleted tasks go to a device local trash that can restore for 30 days; this is the real recoverable pattern behind CNF-001.
- **Rules and edge cases:**
  1. Verified in `packages/core/src/tasks/trash.ts`: `TRASH_TTL_DAYS` is 30; an entry holds `taskId` (positive integer), `snapshot`, `title`, `deletedAt` (full ISO, the TTL anchor) and `deletedVia` which is one of task-row, bulk, context-menu, finish-day.
  2. Verified: `daysUntilExpiry` rounds up (deleted exactly 29.5 days ago gives 1); `isExpired` is true when deletedAt plus 30 days is at or before now; an unparseable `deletedAt` counts as expired (fail closed) and an unparseable now counts as not expired.
  3. Verified in `apps/web/src/lib/task-trash.ts`: entries live in localStorage key `lh:task-trash`, are validated one by one with the schema (corrupt records dropped), are limited to 200 entries and are purged when expired; trash is device local so a delete on one device is not mirrored (stated in the file comment).
  4. Verified: restore calls `POST /api/tasks/<id>/restore` and removes the local entry only after the call succeeds.
  5. Gap 1: because trash is local, a task deleted on a phone cannot be restored on a laptop; the screen states 'Trash is kept on this device' (proposal text).
  6. Gap 2: localStorage failures (private mode, quota) keep the trash only for the session; the screen must say so when a write fails.
  7. Rule: the 200 entry limit drops the oldest first, and the screen warns when 190 entries exist (proposal).
- **Data:** Entry shape above (verified); key `lh:task-trash`; limit 200.
- **API and events:** `DELETE /api/tasks/<id>` returns the entry; `POST /api/tasks/<id>/restore`; functions `listTrashEntries`, `putTrashEntry`, `removeTrashEntry`, `purgeExpiredEntries`, `restoreFromTrash`.
- **UI:** A Trash list showing title, deleted via, days left with text, Restore and Delete now buttons.
- **Repo placement:** `packages/core/src/packages/core/src/tasks/trash.ts, apps/web/src/lib/task-trash.ts (exist).ts` (new), tests `packages/core/tests/task-trash.ts (exist).test.ts` (new)
- **Dependencies:** CNF-001
- **Acceptance:**
  - [ ] A task deleted 29.5 days ago shows '1 day left'.
  - [ ] A task deleted exactly 30 days ago is expired and purged.
  - [ ] A corrupt record is dropped and others stay.
  - [ ] Restore removes the local entry only after the server call succeeds.
  - [ ] The device local note is visible on the trash screen.
- **Test plan:** Existing tests: `packages/core/src/tasks/trash.ts`, `apps/web/src/lib/task-trash.ts` and `apps/web/tests/task-trash-view.test.ts` (read) ('reads as empty off-storage and never throws', 'store functions are no-ops without a window', 'expiry tone: danger at the purge edge, warning within 3 days', and others). New: `days_left_29_5_is_1`, `exactly_30_days_expired`, `corrupt_deleted_at_expired`, `corrupt_record_dropped_others_stay`, `restore_failure_keeps_entry`, `limit_200_drops_oldest`.
- **Sources:** `packages/core/src/tasks/trash.ts`, `apps/web/src/lib/task-trash.ts` and `apps/web/tests/task-trash-view.test.ts` (read).
- **Baseline:** `[x]` the trash core, store and view exist with tests (`packages/core/src/tasks/trash.ts`, `apps/web/src/lib/task-trash.ts`, verified). The local note, 190 warning and write failure message are `[ ]`.
- **Arabic and RTL:** Days left text uses the language files and the digits setting.

### TTH-002 Expiry tones and wording
- **Parent / sub-features:** TTH-001.
- **What it does:** How close an entry is to expiry is shown in words and tone, using the existing tone rule.
- **Rules and edge cases:**
  1. Verified by test: the expiry tone is danger at 0 days left, warning at 3 days or fewer and neutral at 20 days (`expiryTone`).
  2. Rule: the tone is never color only; the text reads '3 days left' or 'Expires today' and a warning icon has a text name.
  3. Rule: the list is sorted by deletion date, newest first, with expiring soon items marked but not reordered.
  4. Rule: 'Delete now' on an item is the permanent class of CNF-001 and asks for confirmation naming the title.
  5. Rule: 'Empty trash' lists the count ('Delete 12 items for good') in its confirmation and is disabled with 0 items.
  6. Rule: purge of expired entries runs on opening the trash and on app start; it announces 'Removed 2 expired items' once when something was removed.
  7. Rule: nothing is auto purged earlier than 30 days.
- **Data:** No data beyond TTH-001.
- **API and events:** No new API.
- **UI:** List rows with title, via, days left text; confirmation dialogs.
- **Repo placement:** `packages/core/src/apps/web/src/ui trash view (exists, name only).ts` (new), tests `packages/core/tests/ui trash view (exists, name only).test.ts` (new)
- **Dependencies:** TTH-001, UIC-001
- **Acceptance:**
  - [ ] Rows at 0, 3 and 20 days show danger, warning and neutral tones with text.
  - [ ] Delete now asks for confirmation naming the title.
  - [ ] Empty trash with 12 items says 'Delete 12 items for good'.
  - [ ] Opening the trash with 2 expired items removes them and announces it once.
- **Test plan:** Existing test for tones in `packages/core/src/tasks/trash.ts`, `apps/web/src/lib/task-trash.ts` and `apps/web/tests/task-trash-view.test.ts` (read). New: `tone_text_not_color_only`, `delete_now_confirm_names_title`, `empty_trash_confirm_count_12`, `empty_trash_disabled_at_zero`, `purge_announces_once`, `no_purge_before_30_days`.
- **Sources:** `packages/core/src/tasks/trash.ts`, `apps/web/src/lib/task-trash.ts` and `apps/web/tests/task-trash-view.test.ts` (read).
- **Baseline:** `[~]` the tone rule exists (`apps/web/tests/task-trash-view.test.ts`, verified). Wording, confirmations and the announcement are `[ ]`.
- **Arabic and RTL:** All wording exists in Arabic.

### TTH-003 Trash for captures
- **Parent / sub-features:** TTH-001, QIB-004.
- **What it does:** Captures need the same safety net; today quick captures delete permanently, so this entry sets the rule for a capture trash.
- **Rules and edge cases:**
  1. Verified: `deleteQuickCapture` in `packages/db/src/repos/power-tools.ts` removes the row and records a sync tombstone, so a deleted capture cannot be restored (read).
  2. Rule: capture delete moves the row to a trash with the same 30 day TTL and entry shape as tasks, adding `kind: 'capture'` (proposal: one shared trash module).
  3. Rule: unlike task trash, capture trash is device local only, so the sync tombstone is written at the end of the 30 days (at purge), not at delete; this keeps other devices from losing the capture before the user can undo.
  4. Rule: if the same capture is edited on another device while in trash here, the edit wins and the trash entry is dropped with a notice.
  5. Rule: undo within 10 seconds restores without opening the trash.
  6. Rule: media files of a trashed capture stay on disk until purge and count toward storage with the label 'In trash'.
  7. Rule: this changes the current behavior (permanent delete), so it needs a migration note and a settings choice 'Keep deleted captures for 30 days' default on (proposal).
- **Data:** Proposal: reuse `TrashEntry` with `kind`; capture snapshot includes media references.
- **API and events:** `DELETE /api/hud/capture` changes to move to trash; new restore call `POST /api/hud/capture/<id>/restore` (proposal).
- **UI:** The trash list shows tasks and captures with a type word.
- **Repo placement:** `packages/core/src/packages/core/src/tasks/trash.ts (exists), shared trash module (new).ts` (new), tests `packages/core/tests/trash.ts (exists), shared trash module (new).test.ts` (new)
- **Dependencies:** TTH-001, QIB-004
- **Acceptance:**
  - [ ] Deleting a capture keeps it restorable for 30 days.
  - [ ] No sync tombstone exists until purge.
  - [ ] An edit on another device cancels the trash entry here.
  - [ ] Media files remain until purge and are labeled In trash.
  - [ ] The setting turns the behavior off, restoring permanent delete with confirmation.
- **Test plan:** Tests (new): `capture_delete_goes_to_trash`, `tombstone_written_at_purge_only`, `remote_edit_cancels_trash_entry`, `media_kept_until_purge`, `setting_off_permanent_with_confirm`, `restore_returns_same_id`.
- **Sources:** `packages/db/src/repos/power-tools.ts` and `packages/core/src/tasks/trash.ts` (read).
- **Baseline:** `[ ]` capture trash is a design; the task trash it copies exists (`packages/core/src/tasks/trash.ts`, verified).
- **Arabic and RTL:** Wording exists in both languages.
