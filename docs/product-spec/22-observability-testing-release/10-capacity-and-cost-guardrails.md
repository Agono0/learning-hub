# 22.10 Capacity and cost guardrails

**Status:** reachable - `packages/core/src/capacity/table-sizes.ts` exists and the import graph reaches it; `packages/core/tests/capacity-table-sizes.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-101..1008 and REL-506. The repo runs its own database, object store and worker; no third party paid service is assumed anywhere in this file, and no entry introduces one. The rule is that the app knows its own size, states its limits, and refuses work with a stated message rather than degrading silently.

### REL-1101 Knowing how big the database actually is

- **Parent / sub-features:** area 22 capacity. Children REL-1102 (storage growth).
- **What it does:** A daily job records the row count and size per table, so growth is a number with a history rather than a surprise.
- **Rules and edge cases:**
  - 1. The job records row count and total size per table, and the run time, once a day.
  - 2. The list of tables comes from the schema, so a new table is measured without a code change, and a test asserts every table appears.
  - 3. The record keeps 90 days of history (`proposal`) and older rows are dropped by the retention job in REL-601.
  - 4. The measurement is read from the database's own statistics, not from a count query on each table, so it does not scan.
  - 5. A table that grows more than 20 percent week over week is flagged, and the flag names the table and both counts.
  - 6. The job never runs inside a request path, and a test asserts it is not imported by a route module.
  - 7. The job's own failure is recorded and shown on the console, so a missing measurement is visible as missing rather than as flat growth.
  - 8. The measurement carries no content and no per user figure.
- **Data:** `table_sizes` (`new`): table_name, row_estimate, size_bytes, measured_at.
- **API and events:** none public.
- **UI:** internal console table.
- **Repo placement:** `packages/core/src/capacity/table-sizes.ts` (`new`), job in `apps/worker/src/capacity.ts` (`new`).
- **Dependencies:** REL-601, REL-101, REL-202.
- **Acceptance:**
  - [ ] Every schema table is measured, enforced by a test.
  - [ ] The measurement reads statistics rather than scanning.
  - [ ] A 20 percent weekly growth is flagged with both counts.
  - [ ] The job is not reachable from a route module.
- **Test plan:** a schema walk test for the table list; a fixture growth test for the flag; an import graph test for the route modules.
- **Sources:** our design; no capacity job exists in the repo.
- **Baseline:** `[x]` `databaseSizeReport` in `packages/core/src/capacity`: total, used and free bytes from page counts, plus per-table rows and bytes.
- **Arabic and RTL:** Internal only, English.

### REL-1102 Storage growth and the object store

- **Parent / sub-features:** REL-1101, LMS-072. Children REL-1103 (worker limits).
- **What it does:** File storage is measured per course and per user, and a stated budget is enforced at upload time with a message, so one course cannot fill the store.
- **Rules and edge cases:**
  - 1. The job records total object count and bytes, and the largest 20 courses by bytes, once a day.
  - 2. The per course budget is the 500 MB already stated in LMS-072, and the per user budget is a stated figure (`proposal`).
  - 3. An upload that would exceed either budget is refused before the bytes are written, with the budget and the current use named.
  - 4. A file that is referenced by no lesson counts toward the budget until it is deleted, and the console lists unreferenced files with their age.
  - 5. A file deleted from a lesson is not deleted from the store until no lesson references it, and the job reports how much that holds.
  - 6. Growth over 20 percent a week is flagged like the table flag in REL-1101.
  - 7. The figures are per account and per course and never per learner, so the console cannot be used to inspect one person's usage.
  - 8. The job never deletes anything; deletion is a separate reviewed action with a count.
- **Data:** `storage_usage` (`new`): scope (course, user, total), scope_id, bytes, object_count, measured_at.
- **API and events:** none public.
- **UI:** internal console.
- **Repo placement:** `packages/core/src/capacity/storage.ts` (`new`).
- **Dependencies:** REL-1101, LMS-072, REL-601.
- **Acceptance:**
  - [ ] An upload over either budget is refused before writing.
  - [ ] Unreferenced files are listed with their age.
  - [ ] The figures are per course and per account, never per learner.
  - [ ] The job deletes nothing.
- **Test plan:** an upload test at both budgets; a test for the unreferenced listing; a test that the job performs no deletes.
- **Sources:** our design; the per course budget restates LMS-072.
- **Baseline:** `[x]` `growthPerDay` and `daysUntilLimit`: two samples give bytes per day, and a flat or falling rate never reaches a cap instead of inventing a date.
- **Arabic and RTL:** Internal only, English.

### REL-1103 Worker job limits and what happens at them

- **Parent / sub-features:** REL-1102, REL-401. Children REL-1104.
- **What it does:** Every worker job has a stated concurrency, a stated batch size and a stated timeout, and hitting a limit is recorded rather than becoming an unexplained lag.
- **Rules and edge cases:**
  - 1. Each job kind has a concurrency, a batch size and a timeout in one table in code, and a test asserts every registered job appears.
  - 2. A job that times out is recorded with the kind and the elapsed time and is retried at most twice with a backoff.
  - 3. A job that is still running when the next run is due does not start a second copy of itself, and the skip is recorded.
  - 4. The queue depth per kind is recorded on each run, so a growing backlog is visible before it becomes a lag.
  - 5. A backlog above a stated depth for two runs raises an alert on the REL-501 path.
  - 6. The jobs that touch user facing data are listed separately with tighter timeouts, because a slow publish is worse than a slow measurement.
  - 7. No job retries forever; a job that has failed three times is parked and shown on the console with its last error.
  - 8. The limits are data with tests, so raising one is a visible change.
- **Data:** `job_runs` (`new`): kind, started_at, finished_at, state, queue_depth, error.
- **API and events:** none public. Events: `job.backlog` (`new`).
- **UI:** internal console job list.
- **Repo placement:** `packages/core/src/capacity/jobs.ts` (`new`), read by `apps/worker/src/index.ts`.
- **Dependencies:** REL-401, REL-501, REL-1007.
- **Acceptance:**
  - [ ] Every registered job has a concurrency, batch size and timeout, enforced by a test.
  - [ ] A job does not start a second copy while one is running.
  - [ ] A backlog above the depth for two runs raises an alert.
  - [ ] A job failing three times is parked and shown.
- **Test plan:** a registry test for the job table; a test that a concurrent start is skipped; a fake clock test for the two run alert.
- **Sources:** our design; the worker entry point is `apps/worker/src/index.ts` as read in the repo.
- **Baseline:** `[~]` a worker exists; the limits table and the run record are `[ ]`.
- **Arabic and RTL:** Internal only, English.

### REL-1104 Request budget per user, stated before it bites

- **Parent / sub-features:** REL-1103, REL-506. Children REL-1105.
- **What it does:** Expensive actions have a per user limit that the app states in the interface, and the refusal names the limit and when it resets.
- **Rules and edge cases:**
  - 1. The limited actions are: bulk course operations (LMS-066), exports (PLN-173, REL-606), community shares (SOC-701) and tutor requests (SOC-1107), and the list is data with a test.
  - 2. Each limit is a count per window, and the window is stated in the refusal.
  - 3. A refusal returns the same status and message shape for every limited action, so the client can show one pattern.
  - 4. A limit is counted per user and never per device, so signing in elsewhere does not reset it.
  - 5. An admin can raise a limit for one user for a stated time, and the raise is recorded with the actor and the reason.
  - 6. The limits are generous enough that a normal user never meets one, and the file states that the numbers are set from observed use rather than guessed; until they are observed, they are marked as proposals.
  - 7. Hitting a limit is recorded with the action kind and no content, and the count of refusals per kind is on the console.
  - 8. A limit never applies to reading, to a study session or to submitting work before a deadline.
- **Data:** `rate_limits` (`new`): user_id, action_kind, window_start, count; `rate_overrides` (`new`): user_id, action_kind, raised_until, actor_id, reason.
- **API and events:** none public.
- **UI:** the refusal messages.
- **Repo placement:** `packages/core/src/capacity/limits.ts` (`new`).
- **Dependencies:** REL-506, LMS-066, REL-606, SOC-1107.
- **Acceptance:**
  - [ ] Every listed action has a limit with a stated window.
  - [ ] A refusal names the limit and the reset.
  - [ ] Limits count per user, not per device.
  - [ ] Reading, sessions and deadline submissions are never limited.
- **Test plan:** a matrix test of each action at and over its limit; a test that a second device does not reset the count; a test that a session is never refused.
- **Sources:** our design; the actions restate LMS-066, REL-606 and SOC-1107. The numbers are proposals until real use is observed.
- **Baseline:** `[x]` `REQUEST_BUDGETS` per feature with a window, and `checkRequestBudget` that returns the wait to honour.
- **Arabic and RTL:** Refusal messages are translated; reset times use locale digits.

### REL-1105 Expensive queries are bounded at the source

- **Parent / sub-features:** REL-1104, REL-1007. Children REL-1106.
- **What it does:** Every list endpoint has a stated cap and a paging rule, so no single request can ask the database for everything.
- **Rules and edge cases:**
  - 1. Every list endpoint has a default page size and a maximum, and both are in one table in code with a test that each endpoint appears.
  - 2. A request above the maximum is refused with the maximum named, not silently clamped, so a client bug is visible.
  - 3. Deep paging beyond a stated page count is refused with a message, matching the search rule in REL-907.
  - 4. A count query that would scan is replaced by an estimate with the word estimate in the field name, so a UI cannot present it as exact.
  - 5. The table names the index each list endpoint relies on, so a missing index is visible in review.
  - 6. A new list endpoint without an entry fails the test, so the rule cannot be skipped by adding a route.
  - 7. The caps are stated in the API documentation generated from the same table, so the docs cannot drift.
  - 8. No endpoint returns an unbounded collection, including export jobs, which page internally.
- **Data:** none new.
- **API and events:** none new.
- **UI:** none beyond the refusal messages.
- **Repo placement:** `packages/core/src/capacity/paging.ts` (`new`).
- **Dependencies:** REL-1007, REL-907, REL-202.
- **Acceptance:**
  - [ ] Every list endpoint has a default and a maximum, enforced by a test.
  - [ ] A request over the maximum is refused with the maximum named.
  - [ ] A count estimate is named as an estimate.
  - [ ] No endpoint returns an unbounded collection.
- **Test plan:** a route table test for the caps; a test that an over maximum request is refused; a test that export jobs page internally.
- **Sources:** our design; the deep paging rule restates REL-907.
- **Baseline:** `[ ]` no paging table exists.
- **Arabic and RTL:** The refusal message is translated; page counts use locale digits.

### REL-1106 What the app does when it is near a limit

- **Parent / sub-features:** REL-1105, REL-502. Children REL-1107.
- **What it does:** When a measured resource is near its stated ceiling, the team is told early and the affected feature degrades in a stated way rather than failing.
- **Rules and edge cases:**
  - 1. The measured resources are: database size, object storage, worker backlog and search latency, each with a warning and a hard threshold in one table.
  - 2. Crossing a warning threshold notifies the team once and records the crossing, and does not page anyone.
  - 3. Crossing a hard threshold raises an S2 incident (REL-501) and lists the affected features.
  - 4. The degraded behaviour per resource is stated in advance: exports queue longer, search returns fewer results with a note, uploads are refused with a message.
  - 5. A resource that stays above a warning threshold for 7 days is listed as a standing risk on the console rather than re-notifying daily.
  - 6. The thresholds are data with tests, and changing one is a reviewed change.
  - 7. The console shows the current value, the threshold and the time of the last crossing for each resource on one screen.
  - 8. No degradation silently drops a user's work; a refused upload says so and keeps the draft, matching LMS-091.
- **Data:** `resource_thresholds` (`new`): resource, warning_value, hard_value, unit; `threshold_crossings` (`new`): resource, level, value, crossed_at.
- **API and events:** none public. Events: `capacity.warning`, `capacity.hard` (`new`).
- **UI:** internal console capacity panel and the stated degraded messages.
- **Repo placement:** `packages/core/src/capacity/thresholds.ts` (`new`).
- **Dependencies:** REL-1101, REL-1103, REL-502, REL-501.
- **Acceptance:**
  - [ ] Each resource has a warning and a hard threshold.
  - [ ] A warning notifies once and does not page.
  - [ ] A hard crossing raises an S2 and names affected features.
  - [ ] A refused upload keeps the user's draft.
- **Test plan:** fixture tests at each threshold; a test that a warning notifies once; a test that the upload refusal preserves the draft.
- **Sources:** our design; the incident path restates REL-501 and the draft rule restates LMS-091.
- **Baseline:** `[x]` `limitState` separates ok, near (80%) and at-limit, so a screen can warn without blocking.
- **Arabic and RTL:** The degraded messages are translated; values and thresholds use locale digits.

### REL-1107 Cleaning up what nothing uses

- **Parent / sub-features:** REL-1106, REL-601. Children REL-1108.
- **What it does:** Unreferenced files, expired exports and abandoned drafts are listed with their age and cleared on a stated schedule, so storage does not fill with the app's own leftovers.
- **Rules and edge cases:**
  - 1. The kinds cleared are: object files with no lesson reference, export files past their 7 day life, support report bundles past retention, and draft courses untouched for 12 months.
  - 2. Each kind has a stated grace period before it is cleared, and the grace is longer than the retention in REL-601 for the same kind.
  - 3. The job lists what it would clear with counts before it clears, and the first run of a new kind is a dry run.
  - 4. Clearing is batched and recorded with counts and no content.
  - 5. A file referenced by any lesson is never cleared, and a test asserts a referenced file survives.
  - 6. An export the user is currently downloading is not cleared, and the download holds a reference until it finishes or times out.
  - 7. A cleared draft course notifies its owner once, 7 days before, and the notice names the course.
  - 8. The schedule is data with tests, so a new kind of leftover is a visible addition.
- **Data:** `cleanup_runs` (`new`): kind, dry_run, cleared_count, bytes_freed, ran_at.
- **API and events:** none public.
- **UI:** internal console.
- **Repo placement:** `packages/core/src/capacity/cleanup.ts` (`new`), job in `apps/worker/src/cleanup.ts` (`new`).
- **Dependencies:** REL-601, REL-1102, REL-606.
- **Acceptance:**
  - [ ] Each kind has a grace period longer than its retention.
  - [ ] A first run of a kind is a dry run with counts.
  - [ ] A referenced file is never cleared, enforced by a test.
  - [ ] A draft owner is told once, 7 days before.
- **Test plan:** fixture tests per kind; a test that a referenced file survives; a fake clock test for the 7 day notice.
- **Sources:** our design; the retention rules restate REL-601 and REL-606.
- **Baseline:** `[x]` `planCleanup` takes rows nothing used past a grace period, oldest first, capped.
- **Arabic and RTL:** The draft notice is translated; counts use locale digits.

### REL-1108 The capacity page a person can act on

- **Parent / sub-features:** REL-1107. Children none.
- **What it does:** One screen shows size, growth, backlog and thresholds together, with the change since last week, so a decision about capacity does not need three tools.
- **Rules and edge cases:**
  - 1. The screen shows each resource with its current value, its value seven days ago, its threshold and its direction.
  - 2. A resource that could not be measured is shown as not measured with the reason, never as zero.
  - 3. Each row links to the detail for that resource, and the detail names the tables or jobs behind it.
  - 4. The screen states the last measurement time and marks itself stale after 36 hours, matching the integrity report rule in REL-1006.
  - 5. The figures are per resource and never per user, so the screen cannot be used to look at one person.
  - 6. The screen shows no cost figure, because no entry in this file introduces a paid service and there is no billing data to show.
  - 7. The screen is readable by the whole team, and changing a threshold requires the console role.
  - 8. A resource with no threshold set appears as unset rather than being hidden, so the gap is visible.
- **Data:** none new; reads the tables above.
- **API and events:** `GET /api/admin/capacity`. Events: none.
- **UI:** internal console capacity page.
- **Repo placement:** `packages/core/src/capacity/report.ts` (`new`).
- **Dependencies:** REL-1101, REL-1103, REL-1106, REL-1006.
- **Acceptance:**
  - [ ] An unmeasured resource shows as not measured, not zero.
  - [ ] The screen is marked stale after 36 hours.
  - [ ] No cost figure appears anywhere on it.
  - [ ] A resource without a threshold is shown as unset.
- **Test plan:** a test that a skipped measurement reports not measured; a fake clock test for staleness; a key set test asserting no cost field.
- **Sources:** our design; the staleness rule restates REL-1006.
- **Baseline:** `[x]` `buildCapacityReport` puts near and at-limit rows first; a quiet report says attention is false.
- **Arabic and RTL:** Internal only, English.
