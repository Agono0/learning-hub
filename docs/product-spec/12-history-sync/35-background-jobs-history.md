# 12.35 History of the app's own background jobs

**Status:** reachable - `packages/core/src/link-index/schedule.ts` exists and the import graph reaches it; `packages/core/tests/index-schedule.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 9e1c04be4 (origin/main, read 02:07:17 EET, 2026-12-02) against `packages/db/src/migrations/runner.ts` (`MigrationReport` at :52, `runMigrations` at :119), the link-index queue and its storage (`packages/core/src/link-index/schedule.ts` `enqueueJob` at :121, `canStartNow` at :162, `queueView` at :184, `finishJob` at :197; `packages/core/src/link-index/storage.ts` `diagnostics` at :182), the import job rows (`packages/db/src/repos/notes-import.ts` `createImportJob` at :68, `failImportJob` at :104, `confirmImportJob` at :144), `apps/worker/src/` (the Cloudflare worker entry points, which serve live rooms rather than scheduled jobs), `exportStoredVault` (`packages/db/src/repos/vault.ts:425`), HIS-205 (auditing that retention actually runs), HIS-074 (storage use and purge), HIS-055 (backup verification). The absence of a job table is a grep result, not an impression: `git grep -n 'job_runs\|jobRun\|JobRun'` over `packages/db/src`, `packages/core/src` and `apps/worker/src` returns nothing, and the same grep over the pattern `enqueueJob` finds `packages/core/src/link-index/schedule.ts:121`, so the search can find something. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

Jobs run on their own: retention, cleanup, samples, expiry. Each logs to a console and leaves nothing a member or an owner can read. When a job stops running, nobody finds out until something fills a disk. These entries record job runs in a form the app can show.

### HIS-410 Every job run leaves a record

- **Parent / sub-features:** parent HIS-000 (history and sync epic), children HIS-410.1 to HIS-410.3
- **What it does:** Writes one row per job run with the job name, start, end, outcome and the count it changed.
- **Rules and edge cases:**
  1. A row holds the job name, the start and end time, the outcome and the number of rows it changed.
  2. Outcomes are: `ok`, `partial`, `failed`, `skipped`.
  3. A skipped run records its reason from a closed list: nothing to do, another run in progress, window closed.
  4. A failed run records the error code and no message text from user content.
  5. A row is written even when the job changes nothing, so a quiet job is visible as running.
  6. A test asserts one row per run and the four outcomes.
- **Data:** `job_runs` (id, job, started_at, ended_at, outcome, changed, reason, error_code); migration: `job_runs` created; number assigned at merge as main max+1; file name, object id and array position set then; no number stated here.
- **API and events:** written by a shared job wrapper; event `job.failed` only on failure.
- **UI:** none of its own; feeds HIS-411.
- **Repo placement:** `packages/core/src/jobs/record.ts` (new); `apps/worker/src/`.
- **Dependencies:** HIS-205, HIS-074.
- **Acceptance:**
  - [ ] One row per run.
  - [ ] Four outcomes exist.
  - [ ] A skip records a reason.
  - [ ] A failure records a code and no content.
- **Test plan:** unit tests per outcome; a quiet-run test; a redaction test.
- **Sources:** none external.
- **Baseline:** [~] Two subsystems record their work and the rest leave nothing. The link-index queue keeps jobs through `enqueueJob` (`packages/core/src/link-index/schedule.ts:121`), `canStartNow` (`:162`), `queueView` (`:184`) and `finishJob` (`:197`), and imports keep rows through `createImportJob` (`packages/db/src/repos/notes-import.ts:68`), `failImportJob` (`:104`) and `confirmImportJob` (`:144`). The retention, cleanup, sample and expiry jobs named above have no record function, and no `job_runs` table exists (grep over the three source trees, control above).
- **Arabic and RTL:** No direction-specific behavior; nothing from a job row is shown to a learner except counts.

### HIS-411 A job that has stopped

- **Parent / sub-features:** parent HIS-410, children HIS-411.1 to HIS-411.2
- **What it does:** Detects a job that has not run within twice its expected interval and states it plainly.
- **Rules and edge cases:**
  1. Each job declares an expected interval; twice the interval without a run marks it stopped.
  2. The mark is computed at read time from the last run, so no watcher job is needed.
  3. A stopped job appears on the account settings screen for the account owner with its last run time.
  4. A stopped job does not block anything else; the app keeps working with stale data.
  5. A resumed job clears the mark on its next run.
  6. A test asserts the doubling rule and the clearing on the next run.
- **Data:** expected interval declared in code; no new table.
- **API and events:** `GET /api/jobs/status`.
- **UI:** a job status list in account settings.
- **Repo placement:** `packages/core/src/jobs/status.ts` (new); handler `apps/web/src/server/handlers/jobs/status/route.ts` (new).
- **Dependencies:** HIS-410, HIS-205.
- **Acceptance:**
  - [ ] The doubling rule marks a job stopped.
  - [ ] The mark is computed at read time.
  - [ ] A resumed job clears it.
  - [ ] Nothing else is blocked.
- **Test plan:** unit tests with fixed clocks; a resume test.
- **Sources:** none external.
- **Baseline:** [ ] No job status exists for those jobs. The nearest is `queueView` (`packages/core/src/link-index/schedule.ts:184`), which is the link index's own queue and says nothing about retention or cleanup.
- **Arabic and RTL:** Job names stay Latin; times follow the learner's calendar setting.

### HIS-412 A partial run

- **Parent / sub-features:** parent HIS-410, children HIS-412.1 to HIS-412.2
- **What it does:** States what a partial run means and what the next run does about the work it left.
- **Rules and edge cases:**
  1. A partial run records the count it changed and the count it left.
  2. The next run of the same job starts from where the partial run stopped, not from the beginning.
  3. A job that is partial three times in a row marks itself stopped and states the pattern (HIS-411).
  4. A partial run never reports success to the caller that triggered it.
  5. The left-over work is counted on the status screen as one number.
  6. A test asserts resumption from the stopped point and the three-partial rule.
- **Data:** job progress marker per job; no new table.
- **API and events:** part of the run record.
- **UI:** the left-over count on the status screen.
- **Repo placement:** `packages/core/src/jobs/partial.ts` (new).
- **Dependencies:** HIS-410, HIS-411, HIS-205.
- **Acceptance:**
  - [ ] A partial run records both counts.
  - [ ] The next run resumes.
  - [ ] Three partials mark the job stopped.
  - [ ] Left-over work is counted.
- **Test plan:** unit tests over resumption; a three-partial test.
- **Sources:** none external.
- **Baseline:** [ ] No partial-run handling exists: `finishJob` (`packages/core/src/link-index/schedule.ts:197`) closes a link-index job, and nothing marks a retention or cleanup run as interrupted, so a killed run leaves no trace at all.
- **Arabic and RTL:** Counts use Western digits.

### HIS-413 Job history for a learner

- **Parent / sub-features:** parent HIS-410, children HIS-413.1 to HIS-413.2
- **What it does:** States what a learner can see about jobs that touched their own data, without exposing the platform's operations.
- **Rules and edge cases:**
  1. A learner sees one line per job kind that touched their data in the last 30 days, with the last run date.
  2. The line states what the job does in plain words, not its internal name.
  3. A learner sees no error codes and no counts from other accounts.
  4. A learner cannot trigger a job from this surface.
  5. A job that failed on the learner's data is stated once with a plain sentence.
  6. A test asserts the plain-word labels and the absence of error codes.
- **Data:** reads job rows filtered by account.
- **API and events:** `GET /api/me/jobs`.
- **UI:** a small list in member settings.
- **Repo placement:** `packages/core/src/jobs/member-view.ts` (new).
- **Dependencies:** HIS-410, HIS-413, HIS-203.
- **Acceptance:**
  - [ ] One line per job kind in 30 days.
  - [ ] Labels are plain words.
  - [ ] No error codes appear.
  - [ ] Nothing is triggerable from the list.
- **Test plan:** unit tests over filtering; a label test; a negative test.
- **Sources:** none external.
- **Baseline:** [ ] No member-facing job view exists. `queueView` (`packages/core/src/link-index/schedule.ts:184`) is the only view in the tree, and it is the index queue, not a history of jobs.
- **Arabic and RTL:** The plain-word labels are Arabic-ready.

### HIS-414 Job runs in export and audit

- **Parent / sub-features:** parent HIS-410, children HIS-414.1 to HIS-414.2
- **What it does:** Includes job runs in an owner's export and in a backup, so a support case can be answered from the record.
- **Rules and edge cases:**
  1. An account owner's export includes job runs for the last 90 days.
  2. A workspace export includes only jobs that touched that workspace.
  3. A backup includes the table, capped and counted.
  4. A restore keeps job rows and never re-runs a job because of them.
  5. An export caps at 20,000 rows and states the count (proposal).
  6. A test asserts a restore does not trigger a job.
- **Data:** backup manifest section `job_runs`.
- **API and events:** export and backup routes.
- **UI:** export options list the section with a count.
- **Repo placement:** `packages/db/src/backup.ts`; export module.
- **Dependencies:** HIS-410, HIS-050, HIS-203.
- **Acceptance:**
  - [ ] The export covers 90 days.
  - [ ] A workspace export is scoped.
  - [ ] A restore triggers no job.
  - [ ] The cap is stated.
- **Test plan:** export tests; a scoping test; a restore test.
- **Sources:** none external; the 20,000 cap is our proposal.
- **Baseline:** [ ] Job runs are absent from export and backup because they are not recorded: `exportStoredVault` (`packages/db/src/repos/vault.ts:425`) exports pages, files and canvases, and there is no job row to carry.
- **Arabic and RTL:** Section headings are Arabic-ready.

### HIS-415 How long job history lives

- **Parent / sub-features:** parent HIS-410, children HIS-415.1 to HIS-415.2
- **What it does:** Keeps 30 days of individual runs and then one daily summary per job, so the record stays small and still shows a pattern.
- **Rules and edge cases:**
  1. Runs older than 30 days are replaced by one row per job per day holding the run count and the outcome counts (proposal).
  2. A failed run is kept individually for 180 days regardless of the summary.
  3. A summary row is written in the same transaction that deletes the runs it replaces.
  4. The status screen reads summaries for periods older than 30 days.
  5. A summary row never carries an error code.
  6. A test asserts the summary shape and that failures outlive it.
- **Data:** retention key `job_runs` in the retention table (HIS-200).
- **API and events:** compaction in `apps/worker/src/job-history-compaction.ts` (new).
- **UI:** the status screen shows summaries as counts per day.
- **Repo placement:** `apps/worker/src/job-history-compaction.ts` (new); `packages/core/src/jobs/retention.ts` (new).
- **Dependencies:** HIS-410, HIS-200, HIS-205.
- **Acceptance:**
  - [ ] Runs older than 30 days become daily summaries.
  - [ ] Failures are kept 180 days.
  - [ ] The summary and the delete share a transaction.
  - [ ] Summaries carry no error code.
- **Test plan:** unit tests with fixed clocks; a failure-retention test; a transaction test.
- **Sources:** none external; the 30 and 180 day windows are our proposals.
- **Baseline:** [ ] No job retention exists because no job record exists beyond the link-index queue and the import rows, and neither `finishJob` (`packages/core/src/link-index/schedule.ts:197`) nor the import repo has a retention rule.
- **Arabic and RTL:** Counts use Western digits.
