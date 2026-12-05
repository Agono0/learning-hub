# 05.28 Knowledge integrity and repair

**Status:** reachable - `packages/core/src/links/integrity.ts` exists and the import graph reaches it; `packages/core/tests/integrity.test.ts` imports it; not driven in a browser.

Keeping the link index, the stored links and the page text in agreement: rebuild, verify, repair, and report. KNW-120 to 128 own the index pipeline. This file owns the integrity checks and the repair tools a person or an admin can run.

Research: `../research/obsidian-inventory-01-links.md` (link updating), `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (recovery behavior), `../research/logseq-inventory-03-journals-graph-search.md` (re-index). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- `noteLinks` (line 61) is written when a link is saved. No job checks that it matches the text and no rebuild action exists.

### KNW-420 [ ] Index versus text check

- **Parent / sub-features:** parent KNW-420. Children .1 compare, .2 missing, .3 stale.
- **What it does:** A check compares stored links with links parsed from page text.
- **Rules and edge cases:**
  1. The check parses every page and compares typed links with index rows.
  2. A missing row is a link in the text with no index row; a stale row is an index row with no link in the text.
  3. Results show counts and the first 50 examples of each.
  4. The check is read only.
  5. It runs on demand and weekly in idle time.
  6. It skips pages edited in the last 60 seconds to avoid false findings.
  7. A page that fails to parse is listed with the error and not counted as stale.
  8. A clean result shows the time and the number of pages checked.
- **Data:** `integrity_runs(id, workspace_id, kind, started_at, finished_at, result_json)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/integrity/links`; emits `integrity.run`.
- **UI:** a check button and result.
- **Repo placement:** `packages/core/src/links/integrity.ts` (new).
- **Dependencies:** KNW-120.
- **Acceptance:**
  - [x] The check is read only.
  - [x] Fresh edits are skipped.
  - [x] Parse errors are listed.
- **Test plan:** fixture with missing and stale rows.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our checks.
- **Baseline:** [x] rules 1, 2, 3, 4, 6, 7 and 8 as pure functions in `packages/core/src/links/integrity.ts`: `checkLinkIndex` compares links parsed from page text with stored index rows, reports missing rows and stale rows, skips pages edited in the last minute, lists a page that fails to parse instead of calling its rows stale, caps each example list at fifty while keeping the counts exact, and writes nothing. `describeIntegrity` gives the one line a clean result shows. Rule 5 (on demand and weekly) and the `integrity_runs` table are not built.
- **Arabic and RTL:** Counts use the digit setting.

### KNW-421 [ ] Rebuild the link index

- **Parent / sub-features:** parent KNW-420. Children .1 scope, .2 swap, .3 resume.
- **What it does:** An admin can rebuild links for a page, a space or the workspace.
- **Rules and edge cases:**
  1. Rebuild reparses text and writes a new index beside the old one, then swaps in one transaction.
  2. Reads continue on the old index during the build.
  3. A build over 10000 pages runs in batches of 500 and can resume after a stop.
  4. A failed build leaves the old index in place and reports the first error.
  5. The dialog shows an estimate of time from the page count.
  6. Only admins can rebuild the workspace; editors can rebuild one page.
  7. Rebuild never changes page text.
  8. The run is logged with counts of rows added and removed.
- **Data:** `link_index_builds(id, scope, state, cursor)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/integrity/rebuild`; emits `integrity.rebuilt`.
- **UI:** a rebuild dialog with progress.
- **Repo placement:** `packages/core/src/links/rebuild.ts` (new).
- **Dependencies:** KNW-420, KNW-120.
- **Acceptance:**
  - [ ] Swap is one transaction.
  - [ ] Failure keeps the old index.
  - [x] Builds resume.
- **Test plan:** swap test; resume test.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our checks.
- **Baseline:** [x] rules 3, 5 and 6 in `packages/core/src/links/integrity.ts`: `planRebuild` allows a page or space rebuild for an editor and a workspace rebuild for an admin only, batches a run over 10000 pages into 500 page batches that resume from a cursor, and estimates the time from the remaining page count. Rules 1, 2, 4, 7 and 8 (the swap, reads on the old index, failure handling, never touching text, the log) are the write.
- **Arabic and RTL:** Dialog is translated.

### KNW-422 [ ] Repair findings

- **Parent / sub-features:** parent KNW-420. Children .1 add, .2 remove, .3 review.
- **What it does:** Repair applies the check results with a review step.
- **Rules and edge cases:**
  1. Repair offers add missing, remove stale, or both, with the counts.
  2. Nothing is changed without a confirm.
  3. Repair writes only index rows, never page text.
  4. Each repair row is logged with its page and kind.
  5. A repair of more than 1000 rows asks for a typed confirm.
  6. A repair can be undone for 24 hours from the log.
  7. After repair the check runs again and shows the result.
  8. A repair on pages being edited waits until editing stops for 60 seconds.
- **Data:** `link_repairs(id, run_id, page_id, kind, undone_at)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/integrity/repair`; emits `integrity.repaired`.
- **UI:** a repair dialog.
- **Repo placement:** `packages/core/src/links/repair.ts` (new).
- **Dependencies:** KNW-420, KNW-421.
- **Acceptance:**
  - [x] No text is changed.
  - [x] Large repairs need typed confirm.
  - [ ] Undo lasts 24 hours.
- **Test plan:** repair test; undo test.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our checks.
- **Baseline:** [x] rules 1, 2, 3, 5 and 6 in `packages/core/src/links/integrity.ts`: `planRepair` offers add missing, remove stale or both, plans nothing without a confirm, asks for a typed confirm above 1000 rows counted from the report totals rather than its examples, returns index rows only so page text cannot change, and stamps the 24 hour undo window. Rules 4, 7 and 8 (the log row, the re-check, waiting for editing to stop) are the write and the schedule.
- **Arabic and RTL:** Typed confirm uses normalized text.

### KNW-423 [ ] Orphan attachments and embeds

- **Parent / sub-features:** parent KNW-420. Children .1 find, .2 delete, .3 safe period.
- **What it does:** Files no page uses are found and can be removed safely.
- **Rules and edge cases:**
  1. An attachment is unused when no page, version or template refers to it.
  2. Attachments referenced by versions inside the retention window count as used.
  3. The list shows name, size, upload time and uploader.
  4. Delete moves files to a holding area for 30 days and then removes them.
  5. Restore from the holding area returns the file with its original id.
  6. Total reclaimable size is shown before delete.
  7. Files used only by a published page count as used.
  8. Only admins can delete in bulk.
- **Data:** `attachments.held_at`.
- **API and events:** `GET /api/attachments/unused`, `POST /api/attachments/hold`; emits `attachments.held`.
- **UI:** an unused files list.
- **Repo placement:** `apps/web/src/components/settings/UnusedFiles.tsx` (new).
- **Dependencies:** KNW-420.
- **Acceptance:**
  - [ ] Version references count.
  - [ ] Holding lasts 30 days.
  - [ ] Restore keeps the id.
- **Test plan:** reference fixtures; hold test.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our checks.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Sizes use the digit setting.

### KNW-424 [ ] Duplicate page detection

- **Parent / sub-features:** parent KNW-420. Children .1 match, .2 merge, .3 ignore.
- **What it does:** Pages with the same or nearly the same text are listed.
- **Rules and edge cases:**
  1. Exact duplicates are pages with equal normalized text and equal titles ignoring case.
  2. Near duplicates share at least 90 percent of their text shingles of 5 words.
  3. Pages under 30 words are skipped.
  4. The list shows pairs with a similarity percentage and an open compare action.
  5. A merge uses the rules of KNW-292.
  6. Ignore hides a pair and is remembered.
  7. The scan runs on demand and checks at most 20000 pages per run.
  8. Pairs the person cannot read both of are not shown.
- **Data:** `duplicate_ignores(page_a, page_b)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/integrity/duplicates`.
- **UI:** a duplicates list.
- **Repo placement:** `packages/core/src/links/duplicates.ts` (new).
- **Dependencies:** KNW-420, KNW-292.
- **Acceptance:**
  - [ ] 90 percent threshold.
  - [ ] Short pages are skipped.
  - [ ] Ignore is remembered.
- **Test plan:** shingle fixtures.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our checks.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Shingles use ICU word segmentation so Arabic text is compared by words.

### KNW-425 [ ] Integrity report and schedule

- **Parent / sub-features:** parent KNW-420. Children .1 report, .2 schedule, .3 notice.
- **What it does:** Runs are listed, and an admin can schedule them.
- **Rules and edge cases:**
  1. A run list shows kind, time, duration, and result counts.
  2. A schedule is off, weekly or monthly at an hour in the workspace timezone.
  3. A scheduled run uses idle time and yields to user traffic.
  4. A run that finds more than 100 problems notifies admins once.
  5. The report exports as CSV.
  6. Runs are kept 12 months.
  7. A failed run is shown with its error and retried once after 1 hour.
  8. The schedule is not on by default.
- **Data:** `integrity_schedule(workspace_id, frequency, hour)`. New migration, number assigned at implementation.
- **API and events:** `PUT /api/integrity/schedule`.
- **UI:** a runs list and schedule.
- **Repo placement:** `apps/web/src/components/settings/IntegrityReport.tsx` (new).
- **Dependencies:** KNW-420 to KNW-424.
- **Acceptance:**
  - [ ] Schedule is off by default.
  - [ ] Over 100 problems notify once.
  - [ ] Runs keep 12 months.
- **Test plan:** schedule test with a fake clock.
- **Sources:** `../research/gap2a-notion-airtable-recovery-conflict-offline.md` (behavior only); our checks.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** CSV is UTF-8 with a byte order mark.
