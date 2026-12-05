# 12.21 Storage growth over time

**Status:** reachable - `apps/web/app/settings/storage/page.tsx` exists and the import graph reaches it; `apps/web/tests/storage-pressure-ui.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab against `packages/db/src/schema.ts` (no storage history table; `storage_samples`, `storage_events`, a storage handler route and any growth projection appear nowhere in `packages` or `apps`), the device-side pressure machinery (`packages/core/src/pages/storage-pressure.ts`: `storagePressure` with `STORAGE_WARN_RATIO` 0.8 and `STORAGE_ERROR_RATIO` 0.95, polled every 10 minutes, and `storageByCategory` over pages, attachments, previews and queue; `packages/core/src/platform-storage/quota.ts`: `assessQuota` with `QUOTA_SHED_RATIO` 0.8, `QUOTA_NOTICE_RATIO` 0.95 and a 0.9 safety margin), HIS-074 (storage use and purge), HIS-202 (storage pressure and retention), HIS-203 (retention and export), HIS-060 (bounded list queries), HIS-245 (attachment objects and refcounts), COL-242 (quotas per workspace). Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

The app can say how much storage is used now. It cannot say what grew, when it grew, or which area caused it, so a learner facing a limit has no way to see the cause. These entries record storage use as a small time series and answer the question "what got bigger" without scanning the whole database on every open.

### HIS-270 Storage use is recorded as a series

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-270.1 to HIS-270.3
- **What it does:** Writes one storage sample per area per day, so growth can be read later without recounting every row.
- **Rules and edge cases:**
  1. Areas are a closed set: notes, decks, comments, attachments, history and versions, channels, other.
  2. A sample is written once a day per account per area, at a time chosen by the server, not by the client.
  3. Each sample holds bytes and row count for the area, and the total.
  4. A day with no change still writes a sample, so a flat line is visible as flat rather than missing.
  5. A sample is computed from the same counting query the quota read uses, so the two never disagree (COL-242).
  6. A sample that fails to write is retried once and then skipped; a missing day is drawn as a gap, not as zero.
  7. The sample job is bounded and runs per account in small batches, so one large account does not delay others.
  8. A test asserts a sample per area per day and that a failed sample leaves a gap rather than a zero.
- **Data:** `storage_samples` (account_id, area, day, bytes, rows); migration: `storage_samples` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** written by a worker job; no user-facing event.
- **UI:** none of its own; feeds HIS-271.
- **Repo placement:** `apps/worker/src/storage-samples.ts` (new), `packages/db/src/repos/storage.ts` (new).
- **Dependencies:** HIS-074, COL-242, HIS-202.
- **Acceptance:**
  - [ ] One sample per area per day.
  - [ ] A flat day still writes a sample.
  - [ ] A missing day renders as a gap.
  - [ ] Samples use the quota counting query.
- **Test plan:** unit tests with a fixed clock; a gap test with a stubbed failure; a consistency test against the quota read.
- **Sources:** none external.
- **Baseline:** [ ] Storage use is read live with no history, and the live numbers describe one device rather than the account: `assessQuota` reads `navigator.storage.estimate()` and `storagePressure` reads the OS free-space figure, so there is no account-level count to sample and nothing to compare against the quota rule (COL-242).
- **Arabic and RTL:** No direction-specific behavior; the series is not shown directly.

### HIS-271 What grew, by area

- **Parent / sub-features:** parent HIS-270, children HIS-271.1 to HIS-271.2
- **What it does:** Shows a 30-day view of storage by area with the change per area, so a learner sees which area is responsible.
- **Rules and edge cases:**
  1. The view shows the current size per area and the change over the last 7 and 30 days.
  2. Areas are ordered by absolute growth, not by size, because the question is what changed.
  3. A decrease is shown as a decrease, with the same prominence as an increase.
  4. The chart shows one line per area with a legend, and a table with the same numbers for anyone who cannot read the chart (COL-205).
  5. A day with no sample is a gap in the line, not a drop to zero.
  6. Hovering or focusing a point states the date and the exact bytes, in a readable unit.
  7. The view reads at most 31 samples per area, in one query (HIS-060).
  8. A test asserts ordering by growth and that a gap does not draw a zero.
- **Data:** reads `storage_samples`; no new table.
- **API and events:** `GET /api/storage/history?days=30`.
- **UI:** settings screen section with the chart, the table and the range control.
- **Repo placement:** `packages/core/src/storage/growth.ts` (new); handler `apps/web/src/server/handlers/storage/history/route.ts` (new); component `apps/web/src/components/settings/StorageGrowth.tsx` (new). `apps/web/app/settings/storage/page.tsx` already exists as the sound-pack storage screen (AMB-102, AMB-1906), so this is a section on that page or a new route beside it, not that path.
- **Dependencies:** HIS-270, HIS-074, COL-205, HIS-060.
- **Acceptance:**
  - [ ] Areas are ordered by growth.
  - [ ] A decrease is shown as clearly as an increase.
  - [ ] A gap does not draw a zero.
  - [ ] The table repeats the chart numbers.
- **Test plan:** unit tests over the growth calculation; a chart-to-table consistency test; a visual check of the gap rendering.
- **Sources:** none external.
- **Baseline:** [~] A per-category breakdown exists for the device store only: `storageByCategory` sums pages, attachments, previews and queue for the settings list. It is one device's cache, not account storage by area, and there is no series behind it, so no 7-day or 30-day change can be read from it.
- **Arabic and RTL:** The chart mirrors in RTL with the time axis reading right to left; sizes use Western digits with a localized unit, and the table headers are Arabic-ready.

### HIS-272 Growth after a bulk import

- **Parent / sub-features:** parent HIS-270, children HIS-272.1 to HIS-272.2
- **What it does:** Marks the days when a bulk import or a restore added a lot of data, so a spike in the series has a stated cause.
- **Rules and edge cases:**
  1. An import, a restore and a channel subscription that pulls many items each write a marker with the run id and the bytes added.
  2. A marker appears on the chart as one annotation, not as a new series.
  3. A marker whose run failed still appears, with the bytes actually added.
  4. A day with three markers shows all three in the tooltip and one annotation on the line.
  5. The marker links to the import or restore summary, which states what was added and what was skipped (HIS-181 pattern).
  6. A marker is deleted with the run's record under retention, and the chart keeps the line without the annotation.
  7. A test asserts a failed run still annotates with its real bytes and that three markers collapse to one annotation.
- **Data:** `storage_events` (account_id, day, kind, run_id, bytes); no change to `storage_samples`.
- **API and events:** written by the import, restore and subscription paths.
- **UI:** annotations on the growth chart with a tooltip listing each event.
- **Repo placement:** `packages/core/src/storage/events.ts` (new); import and restore paths in `apps/web/src/server/handlers/`.
- **Dependencies:** HIS-270, HIS-271, HIS-181, HIS-051.
- **Acceptance:**
  - [ ] Imports, restores and subscriptions write a marker.
  - [ ] A failed run annotates with real bytes.
  - [ ] Three markers collapse to one annotation.
  - [ ] A marker links to its run summary.
- **Test plan:** unit tests per writer; a chart test for the collapse; a link test.
- **Sources:** none external.
- **Baseline:** [ ] No annotation exists for imports, restores or subscriptions.
- **Arabic and RTL:** Annotation labels are short Arabic-ready phrases; dates follow the learner's calendar setting.

### HIS-273 Storage history in export and backup

- **Parent / sub-features:** parent HIS-270, children HIS-273.1 to HIS-273.2
- **What it does:** Includes storage samples and markers in an export and a backup, so the account's growth record moves with it.
- **Rules and edge cases:**
  1. A backup includes samples and markers as a separate section with a stated row count.
  2. An export includes a CSV section with one row per area per day.
  3. A restore keeps samples and merges by account, area and day, with the later write winning.
  4. A restore never recomputes history, because recomputing would invent a past the account did not have.
  5. An export over 10 years of samples states the row count it capped at (proposal).
  6. A test asserts a restore does not recompute and that a duplicate day merges rather than doubles.
- **Data:** backup manifest section `storage`; no new table.
- **API and events:** backup and export routes carry the section.
- **UI:** export options list the storage section with its row count.
- **Repo placement:** `packages/db/src/backup.ts`, export module in `apps/web/src/server/handlers/`.
- **Dependencies:** HIS-270, HIS-050, HIS-203.
- **Acceptance:**
  - [ ] A backup carries samples and markers with a row count.
  - [ ] A restore merges by day and does not recompute.
  - [ ] An export caps with a stated count.
  - [ ] A duplicate day does not double.
- **Test plan:** unit tests over the merge; a recompute test asserting no new samples; a cap test.
- **Sources:** none external; the 10-year cap is our proposal.
- **Baseline:** [~] A backup already dumps every schema table with a per-table sha256 (`backupAll`, `BACKUP_VERSION` 1, a `tables` map), so samples and markers would ride in that dump once the tables exist. What is missing is the stated section with its row count, and the export half: the only export route in the tree is the per-deck export (`apps/web/src/server/handlers/export/route.ts`, txt or json for one deck), so there is no account export for a storage CSV to join.
- **Arabic and RTL:** The CSV header row is English keys with Arabic labels in the app; dates use the learner's calendar setting.

### HIS-274 How long storage history is kept

- **Parent / sub-features:** parent HIS-270, children HIS-274.1 to HIS-274.2
- **What it does:** Keeps daily samples for a year and then weekly ones, so the record stays useful without growing forever.
- **Rules and edge cases:**
  1. Daily samples are kept for 365 days (proposal); older days become one weekly sample holding the last day's bytes and the week's peak.
  2. Weekly samples are kept for 5 years and then dropped.
  3. A marker older than the daily window is dropped with its day; the annotation is not kept separately.
  4. Compaction runs as a bounded job and logs the count it reduced (HIS-205 pattern).
  5. Compaction never changes current storage use, which is always read live.
  6. The retention rule is stated on the growth screen, not only in a policy page.
  7. A test asserts a 366-day-old day becomes one weekly sample and that current use is unchanged by compaction.
- **Data:** retention key `storage_samples` in the retention table (HIS-200).
- **API and events:** compaction job in `apps/worker/src/storage-compaction.ts` (new).
- **UI:** the retention sentence at the foot of the growth screen.
- **Repo placement:** `apps/worker/src/storage-compaction.ts` (new), `packages/core/src/storage/retention.ts` (new).
- **Dependencies:** HIS-270, HIS-200, HIS-205, HIS-074.
- **Acceptance:**
  - [ ] Daily samples last 365 days, then become weekly.
  - [ ] Weekly samples last 5 years.
  - [ ] Current use is unaffected by compaction.
  - [ ] The retention sentence is on the screen.
- **Test plan:** unit tests with a fixed clock; a compaction test asserting the weekly shape; a live-use test.
- **Sources:** none external; the windows are our proposals.
- **Baseline:** [ ] No storage retention exists because no series exists, and retention today is a per-feature column rather than a shared table: page history carries its own `historyRetentionDays` (spec 12 HIS-022, migration 307), so a storage window would need its own field rather than a row in a retention table.
- **Arabic and RTL:** The retention sentence is Arabic-ready with Western digits and a localized year form.

### HIS-275 Telling a learner before storage hurts

- **Parent / sub-features:** parent HIS-270, children HIS-275.1 to HIS-275.2
- **What it does:** Warns a learner when growth is on a path to a limit, naming the area responsible and one action that helps.
- **Rules and edge cases:**
  1. A warning fires when the 7-day growth rate would reach the quota within 30 days, and at 90 percent of the quota (COL-242).
  2. The warning names the fastest growing area and one action: empty the trash, remove versions older than a date, or remove unused attachments.
  3. A warning fires at most once per 7 days per account.
  4. A warning is a notification of class storage and follows quiet hours (COL-092).
  5. A learner who dismissed a warning sees the growth screen with the same numbers and no repeat warning for 7 days.
  6. A warning never deletes anything and never blocks a write on its own.
  7. A test asserts the rate projection fires before the quota and that a dismissal suppresses for 7 days.
- **Data:** reads `storage_samples` and the quota read; no new table.
- **API and events:** evaluated by a worker job; event `storage.warning`.
- **UI:** notification and the growth screen with the named action.
- **Repo placement:** `packages/core/src/storage/warn.ts` (new), `apps/worker/src/storage-warnings.ts` (new).
- **Dependencies:** HIS-270, HIS-271, COL-242, COL-092, HIS-074.
- **Acceptance:**
  - [ ] The projection fires before the quota is reached.
  - [ ] The warning names one area and one action.
  - [ ] A dismissal suppresses for 7 days.
  - [ ] A warning deletes nothing.
- **Test plan:** unit tests with fixed series and clock; a suppression test; a test that no delete path is called.
- **Sources:** none external; the 30-day projection is our proposal.
- **Baseline:** [~] A live percentage with thresholds exists; nothing projects growth. `storagePressure` returns warning at 0.8 and error at 0.95 of the device quota, polled every 10 minutes, and `assessQuota` sheds at 0.8 and notices at 0.95 against a quota already shrunk by a 0.9 safety margin. Neither names a fastest-growing area, neither projects a rate forward, and no warning carries an action.
- **Arabic and RTL:** The warning sentence is Arabic-ready with Western digits and a localized unit; the action label is one translatable phrase.
