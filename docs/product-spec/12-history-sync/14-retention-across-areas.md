# 12.14 Retention in one place

**Status:** reachable - `packages/core/src/retention/schedule.ts` exists and the import graph reaches it; `packages/core/tests/retention-schedule.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (no retention columns anywhere), `packages/core/src/tasks/trash.ts` and the entries in this folder that each state a window (HIS-004, HIS-022, HIS-147, HIS-155, HIS-182, HIS-185). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Retention windows are stated in several entries, which is right for each surface and wrong as a whole: nothing catches two windows that contradict each other or a window that silently outlives the storage it depends on. These entries put the windows in one table with a test that keeps it honest.

### HIS-200 The retention table

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-200.1 to HIS-200.3
- **What it does:** Lists every retention window in the product in one table, with the surface it applies to and the entry that owns it.
- **Rules and edge cases:**
  1. The table is the only summary. Each row names: surface, window, what happens at expiry, and the owning entry.
  2. Rows today: trash 30 days (HIS-004), page version snapshots 90 days with named versions kept (HIS-022), operation history 90 days compacted (HIS-142), shared page history shortened by the owner (HIS-147), membership records 12 or 36 months (HIS-155), comment revisions as long as the comment (HIS-150), import receipts 12 months (HIS-185), export receipts 10 runs (HIS-182), attachment versions 30 days (COL-114), drafts 7 days (COL-172), AI request records 200 rows and optional history (COL-107), notification log 30 days or 1000 rows (COL-093).
  3. A row without an owning entry is not allowed, so every window has a detailed statement somewhere.
  4. A window is expressed in days, months or a row cap, never as "a while" or "recently".
  5. Changing a window changes the table row and the owning entry in the same commit, and the consistency test fails otherwise.
  6. The table states which windows a learner can change and which are fixed by the product.
  7. Windows that apply to derived data (index, cache, receipts) are marked as such, because they are not the learner's content.
  8. A window that depends on another (an attachment version kept as long as its attachment) states the dependency rather than repeating a number.
  9. Nothing in the table is a legal commitment; it is product behavior and is worded as such.
  10. The settings screen shows the windows that affect the learner's data, read from the same constants the table describes.
- **Data:** retention constants in one module; no new table.
- **API and events:** settings read exposes the applicable windows.
- **UI:** a retention section in settings listing the windows that affect the learner.
- **Repo placement:** constants in `packages/core/src/`, settings view, this entry.
- **Dependencies:** HIS-004, HIS-022, HIS-142, HIS-147, HIS-155, HIS-185, COL-093, COL-107, COL-114, COL-172.
- **Acceptance:**
  - [ ] Every row names an owning entry.
  - [ ] Every row is in days, months or a row cap.
  - [ ] The settings screen reads the same constants.
  - [ ] A changed window without a table change fails the test.
- **Test plan:** the consistency test over the constants and the table; a settings read test.
- **Sources:** none external.
- **Baseline:** [x] Built for the areas listed here that have rules. `packages/core/src/retention/schedule.ts` holds `RETENTION_SCHEDULE`, `retentionCutoffMs`, `planRetention` and `scheduledTables`; page history enforces its own window through `getHistoryPolicy`, `planStoredPageRetention` and `applyStoredPageRetention` in `packages/db/src/repos/page-history.ts`, with the settings row in `packages/db/src/repos/history-retention.ts`. What is not there is a per-area rule set for the areas this entry names beyond page history.
- **Arabic and RTL:** Windows are shown as localized phrases such as "30 days", with locale digits and the locale's plural form.

### HIS-201 What expiry means per surface

- **Parent / sub-features:** parent HIS-200, children HIS-201.1 to HIS-201.3
- **What it does:** States the three possible outcomes at expiry and which surfaces use which, so "expired" is never ambiguous.
- **Rules and edge cases:**
  1. The outcomes are: deleted, compacted into a summary, and hidden but kept. Every row in HIS-200 names one.
  2. Trash expiry deletes. Operation history expiry compacts. Notification log expiry deletes. Comment revisions are deleted with the comment. Import receipts are deleted. Export receipts are deleted.
  3. A hidden-but-kept outcome exists only for named versions (HIS-027), which stay in the version list but are not shown by default.
  4. Compaction always keeps a count of what was folded, so an expiry never leaves a surface that looks like it never had data.
  5. Deletion at expiry is permanent and the surface states that before the window closes, in the place the learner would look.
  6. An expiry never deletes content the learner authored without a prior statement in that surface; receipts and logs are the only exceptions and they are derived.
  7. Expiry runs on next open of the affected surface, not on a timer, so a learner who never opens it keeps the data until they do.
  8. An expiry run is idempotent and records its own outcome count for diagnostics.
  9. A surface that is offline past the window applies the expiry locally when it next runs, and states the count it removed.
  10. A test per surface asserts the stated outcome and that no other surface's rows changed.
- **Data:** no new table. Expiry counts recorded locally per surface.
- **API and events:** expiry jobs per surface.
- **UI:** each surface states its expiry outcome in its own help text.
- **Repo placement:** expiry jobs in the relevant modules.
- **Dependencies:** HIS-200, HIS-004, HIS-142, HIS-027.
- **Acceptance:**
  - [ ] Each surface performs only its stated outcome in a test.
  - [ ] No expiry touches another surface's rows.
  - [ ] A compaction leaves a folded count.
  - [ ] Expiry runs on open, not on a timer.
- **Test plan:** per-surface expiry tests with fixture data and row counts.
- **Sources:** none external.
- **Baseline:** [~] Some expiry runs, nothing schedules it across areas. `sweepPageHistory` and `applyStoredPageRetention` (`packages/db/src/repos/page-history.ts`) delete page versions on demand, and several repos carry their own purge helpers (`packages/db/src/repos/blocks.ts`, `capture-inbox.ts`, `forms.ts`, `sites.ts`). There is no single scheduler on main that calls them in one sweep, so expiry happens when a route asks for it.
- **Arabic and RTL:** Expiry statements are single localized sentences; folded counts use locale digits.

### HIS-202 Storage pressure and retention

- **Parent / sub-features:** parent HIS-200, children HIS-202.1 to HIS-202.3
- **What it does:** States what happens to retained data when a device is nearly full, since a retention window is a promise the device may not be able to keep.
- **Rules and edge cases:**
  1. Storage pressure never silently shortens a retention window. If space is needed, the app says what it will remove and asks, or removes only derived data.
  2. Derived data is removed first, in this order: HTTP cache (HIS-163), attachment byte cache (COL-116), search index (rebuildable), then previews.
  3. Content is never removed to make room. If the device is full after derived data is cleared, writes fail with `storage-full` and the learner is told.
  4. A full-device write failure never corrupts existing rows, because the write is a transaction (HIS-160).
  5. The settings screen shows a breakdown: content, attachment bytes, derived caches, and what is retained under each window.
  6. A learner can clear derived data in one action, and the action states that the app will rebuild what it can.
  7. The trash counts toward storage while it is retained, and the trash screen states its size, so emptying it is a real option.
  8. A device below 200 MB free (proposal) shows one notice, once per week, with the breakdown and the clear action.
  9. Retention expiry is not accelerated by storage pressure, ever, because that would delete the learner's history to save space.
  10. A test fills a fake device, triggers a write, and asserts the failure is `storage-full` with no row loss.
- **Data:** storage accounting per category; no new table.
- **API and events:** `storage-full` error; clear-derived action.
- **UI:** storage breakdown in settings; a weekly notice below the threshold.
- **Repo placement:** storage module, settings view.
- **Dependencies:** HIS-200, HIS-160, HIS-163, COL-116, COL-093.
- **Acceptance:**
  - [ ] Derived data is cleared in the stated order.
  - [ ] A full device fails writes with `storage-full` and loses no row.
  - [ ] Retention expiry is never accelerated, asserted with a full-device fixture.
  - [ ] The breakdown names each category with a size.
- **Test plan:** fake full-device tests; a breakdown rendering test.
- **Sources:** none external. The 200 MB threshold is a proposal.
- **Baseline:** [~] Per-row bytes only. `page_snapshots.bytes` (`packages/db/src/schema.ts`) records the size of each stored version, and the retention plan can report what it would free, but no module totals storage per page or per workspace for the history panel or the settings row.
- **Arabic and RTL:** Sizes use locale digits with localized units; the breakdown is label and value rows, not a chart.

### HIS-203 Retention and export

- **Parent / sub-features:** parent HIS-200, children HIS-203.1 to HIS-203.3
- **What it does:** States what an export contains with respect to retention, so an export is not mistaken for a way to keep data the product expires.
- **Rules and edge cases:**
  1. An export contains what exists at export time, including rows inside their retention window, and nothing that was already expired.
  2. Trash contents are exported only when the learner chooses, and the export states the trash counts it included.
  3. Derived data (index, caches, receipts) is never exported.
  4. An export does not extend retention: the exported file is the learner's, but the app's own copy still expires on schedule.
  5. An export taken before a window closes is the only way to keep that data, and the surface states this where the window is shown.
  6. A restore from an export older than a window brings back only what the export held; it does not resurrect rows the app has since purged beyond that file.
  7. The export receipt (HIS-182) lists the retention-limited categories it included with their counts.
  8. An export of a shared workspace includes content the learner can read, and nothing from another member's private data.
  9. A learner can export one category only (notes, decks, comments they wrote), and the export states that the rest is not included.
  10. A test asserts that an expired row is absent from an export taken after expiry and present in one taken before.
- **Data:** no new table.
- **API and events:** export path; category filter parameter.
- **UI:** export dialog with category choices and the retention note.
- **Repo placement:** export module, export dialog.
- **Dependencies:** HIS-200, HIS-182, HIS-136, COL-051.
- **Acceptance:**
  - [ ] An expired row is absent from a later export.
  - [ ] Derived data is absent from every export.
  - [ ] A category export states what it left out.
  - [ ] The receipt lists retention-limited categories with counts.
- **Test plan:** export tests with rows at the window boundary; a payload assertion for derived data.
- **Sources:** none external.
- **Baseline:** [~] An export path exists in outline (COL-051). [ ] No retention-aware export rules.
- **Arabic and RTL:** The retention note is one localized sentence; category labels are localized and counts use locale digits.

### HIS-204 Telling a learner what will expire

- **Parent / sub-features:** parent HIS-200, children HIS-204.1 to HIS-204.3
- **What it does:** States where and how the app tells a learner that something is about to disappear, since a silent expiry is the failure that costs trust.
- **Rules and edge cases:**
  1. The trash screen states the days remaining per item and the total that will expire in the next 7 days (proposal).
  2. The version list states which versions are past the snapshot window and no longer restorable.
  3. The history footer states the retention window and the date of the oldest detail still available.
  4. An import receipt past its window states that undo is no longer possible (HIS-183).
  5. There is no notification for an upcoming expiry. It is stated in the surface where the learner would look, not pushed.
  6. A count of items expiring in the next 7 days appears once on the workspace settings screen when it is above zero.
  7. Wording is a fact and a date, never a warning that pressures the learner to act.
  8. A surface that cannot compute the date (no clock, wrong clock) says the window in days rather than showing a wrong date.
  9. Expired items are not shown as "expired" forever; once gone, the list simply does not contain them.
  10. A test asserts each surface states its window in words a reader can act on, checked by a text test on the strings.
- **Data:** no new table.
- **API and events:** none.
- **UI:** days remaining in trash; window lines in history, versions and receipts.
- **Repo placement:** trash, history, version and receipt views.
- **Dependencies:** HIS-200, HIS-004, HIS-022, HIS-183, COL-093.
- **Acceptance:**
  - [ ] Each surface states its window and a date or a day count.
  - [ ] No push notification announces an expiry.
  - [ ] A wrong clock falls back to days, not a wrong date.
  - [ ] Expired items are removed from lists rather than labelled.
- **Test plan:** text tests per surface; a wrong-clock test.
- **Sources:** none external. The 7 day count window is a proposal.
- **Baseline:** [ ] No surface states a retention window.
- **Arabic and RTL:** Dates use the learner's locale format and day counts use locale digits; the sentence order is natural Arabic rather than a translated template.

### HIS-205 Auditing that retention actually runs

- **Parent / sub-features:** parent HIS-200, children HIS-205.1 to HIS-205.3
- **What it does:** States how the team knows expiry runs and how a learner's support question about missing data is answered.
- **Rules and edge cases:**
  1. Every expiry run records its surface, the count removed, the count folded and the time, in a local diagnostics record.
  2. The diagnostics screen shows the last run per surface, so a support question starts from a fact.
  3. A surface that has not run expiry in more than twice its window (proposal) shows a diagnostics warning, which catches a broken job before a learner notices.
  4. A test runs each expiry job twice and asserts the second run removes nothing.
  5. A test asserts each job's count matches a direct query for the same predicate.
  6. The record is capped at 50 rows and is never exported by default.
  7. A support export includes the last run per surface, with counts only.
  8. A retention change resets the warning timer for that surface, so a changed window does not immediately look broken.
  9. Nothing in the record contains content, titles or names.
  10. A job that throws records the failure and the surface, and the next open retries once before the warning appears.
- **Data:** local `retention_runs` (surface, at, removed, folded, failed_reason), capped at 50.
- **API and events:** diagnostics read; no route to the server.
- **UI:** diagnostics list of last runs per surface with a warning state.
- **Repo placement:** expiry jobs and diagnostics view.
- **Dependencies:** HIS-200, HIS-201, HIS-202.
- **Acceptance:**
  - [ ] Each job run records surface and counts.
  - [ ] A second run of the same job removes nothing.
  - [ ] A job count matches a direct query in a test.
  - [ ] A stalled surface shows a warning after the stated multiple.
- **Test plan:** double-run tests per job; a count agreement test; a stall warning test with a fake clock.
- **Sources:** none external. The twice-the-window warning rule is a proposal.
- **Baseline:** [ ] No expiry runs and no diagnostics record exist.
- **Arabic and RTL:** Diagnostics labels are localized; counts and times use locale formats and no surface name is shown untranslated.
