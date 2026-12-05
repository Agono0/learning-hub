# 22.12 Flaky tests and quarantine

**Status:** reachable - `packages/core/src/test-support/durations.ts` exists and the import graph reaches it; `packages/core/tests/durations.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-201..208 and REL-701..708. Grounded in the test layout at this commit, which holds 276 test files under `packages/core/tests`, 236 under `apps/web/tests` and 11 under `apps/worker/tests`, and in the jobs in `.github/workflows/ci.yml` (static, unit, e2e, ui, prod, gate) with timeouts of 20, 30, 30, 40 and 45 minutes. There is no flake tracking or quarantine today; each entry states what is missing. The rule across the file is that a flaky test is a defect with an owner, not a rerun button.

### REL-1401 A retry that is recorded, not hidden

- **Parent / sub-features:** area 22 testing. Children REL-1402 (flake report).
- **What it does:** A failed test may be retried once, and every retry is recorded with the test name and the job, so a passing pipeline cannot hide a test that only passes on the second try.
- **Rules and edge cases:**
  - 1. The retry count is one per test, and the job fails if the retry also fails.
  - 2. Every retry is recorded with the test file, the test name, the job and the attempt number, whether or not the retry passed.
  - 3. A test that passes on retry is counted as a flake for that commit and appears in the report in REL-1402.
  - 4. The retry is applied in the unit, e2e and ui jobs only, and never in the gate job, because a gate that retries is not a gate.
  - 5. The retry never changes the timeout of the job, so a slow test cannot pass by retrying into a longer window.
  - 6. The record carries the test name and no test output, so a report is not a log dump.
  - 7. The mechanism is one helper used by every job, and a test asserts no job sets a retry flag of its own.
  - 8. A commit with more than 5 flakes is flagged in the change description, because that is usually an environmental change rather than five coincidences.
- **Data:** `test_retries` (`new`): commit, job, file, test_name, attempt, passed.
- **API and events:** none.
- **UI:** none; CI and the report in REL-1402.
- **Repo placement:** the retry helper in `packages/core/tests/support/retry.ts` (`new`) and a step in the workflows.
- **Dependencies:** REL-201, REL-203, REL-403.
- **Acceptance:**
  - [ ] At most one retry per test, and a failed retry fails the job.
  - [ ] Every retry is recorded whether or not it passed.
  - [ ] The gate job has no retry, enforced by a test.
  - [ ] A commit with over 5 flakes is flagged.
- **Test plan:** a fixture suite with a deliberately flaky test asserting the record; a workflow test that the gate job sets no retry; a test at the 5 flake flag.
- **Sources:** our design; the job names and timeouts are read from `.github/workflows/ci.yml`.
- **Arabic and RTL:** No user surface.

### REL-1402 The flake report, ordered by cost

- **Parent / sub-features:** REL-1401. Children REL-1403 (quarantine).
- **What it does:** One report lists the tests that flaked in the last 30 days, ordered by how much time they cost, so the worst offender is fixed first.
- **Rules and edge cases:**
  - 1. The report lists each test with its flake count, the jobs it flaked in and the last flake time.
  - 2. The order is by flake count times the job duration, so a flake in a 45 minute job ranks above one in a 20 minute job.
  - 3. The report is generated from the stored retries, so it cannot list a test that never flaked.
  - 4. A test that has not flaked in 30 days drops off, and a fixed test is not listed as fixed unless someone records the fix.
  - 5. The report names an owner per test from a file in the repository, and a test with no owner is listed as unowned rather than hidden.
  - 6. The report is generated weekly and on demand, and the run time is recorded.
  - 7. The report carries test names and counts and no output.
  - 8. The report is readable by the whole team, and the quarantine action in REL-1403 requires the console role.
- **Data:** `flake_report_runs` (`new`): ran_at, test_count, unowned_count.
- **API and events:** none public.
- **UI:** internal console report.
- **Repo placement:** `packages/core/src/test-support/flake-report.ts` (`new`).
- **Dependencies:** REL-1401, REL-101, REL-202.
- **Acceptance:**
  - [ ] The order uses flake count times job duration.
  - [ ] The report reads the stored retries only.
  - [ ] A test with no owner is listed as unowned.
  - [ ] A test absent for 30 days drops off.
- **Test plan:** a fixture retry set asserting the order; a test for the unowned case; a fake clock test for the 30 day drop.
- **Sources:** our design; the job durations are read from `.github/workflows/ci.yml`.
- **Baseline:** `[x]` `buildFlakeReport` orders by cost (retry time plus a penalty per failure) and keeps the top N.
- **Arabic and RTL:** Internal only, English.

### REL-1403 Quarantine with a way out

- **Parent / sub-features:** REL-1402. Children REL-1404 (owner duty).
- **What it does:** A flaking test can be quarantined so it stops blocking others, and the quarantine has a stated end and an owner, so it is not a place tests go to be forgotten.
- **Rules and edge cases:**
  - 1. A quarantine entry names the test, the owner, the reason and an end date of at most 30 days (`proposal`).
  - 2. A quarantined test still runs and its result is recorded, but it does not fail the job.
  - 3. A quarantined test that passes 10 times in a row is reported as ready to leave quarantine, and a person removes it.
  - 4. At the end date the quarantine expires and the test blocks again unless it is renewed with a written reason, and the renewal count is shown.
  - 5. A test quarantined twice is flagged as needing a rewrite rather than a third quarantine.
  - 6. The quarantine list is data in the repository, so it is reviewed like code and cannot be edited from a console.
  - 7. A quarantined test is never counted as passing in any coverage or quality figure, and the report states the count of quarantined tests.
  - 8. The gate job's required tests cannot be quarantined, and an attempt is refused with the test named.
- **Data:** the quarantine list as a repository file; `quarantine_events` (`new`): test_name, action, actor, created_at.
- **API and events:** none.
- **UI:** none beyond the report row.
- **Repo placement:** the quarantine file plus `packages/core/src/test-support/quarantine.ts` (`new`).
- **Dependencies:** REL-1402, REL-403, REL-201.
- **Acceptance:**
  - [ ] A quarantine entry has an owner, a reason and an end date of at most 30 days.
  - [ ] A quarantined test still runs and its result is recorded.
  - [ ] Ten passes in a row report it ready to leave.
  - [ ] A required gate test cannot be quarantined.
- **Test plan:** fixture quarantine files for each rule; a test that the end date cap is enforced; a test that a gate test is refused.
- **Sources:** our design; the gate job is read from `.github/workflows/ci.yml`.
- **Baseline:** `[x]` `tests/quarantine.json` plus `scripts/check-test-hygiene.mjs`: an entry needs an owner, a reason and a deadline, and the file must exist.
- **Arabic and RTL:** No user surface.

### REL-1404 The owner's job, stated in one place

- **Parent / sub-features:** REL-1403. Children REL-1405 (environment flakes).
- **What it does:** One short page states what an owner of a flaky test has to do and by when, so the report has a consequence that is not a policy in someone's head.
- **Rules and edge cases:**
  - 1. The owner has 14 days (`proposal`) to either fix the test, quarantine it with a reason, or record that the flake was environmental with the evidence.
  - 2. Missing the date is recorded on the report as overdue with the days overdue, and the report is read at the weekly review.
  - 3. The owner is a person named in the repository file, not a team, so there is no diffusion of responsibility.
  - 4. The page states that a test which cannot be fixed is deleted rather than kept flaky, and that deletion needs a note saying what coverage was lost.
  - 5. The page states that a flake in the gate job is treated as a defect in the release path, not a test problem.
  - 6. The page is one screen long and linked from the report.
  - 7. Every claim is checked by a test against the report fields it names, so the copy cannot drift.
  - 8. The page version is recorded with the weekly review so a change is visible.
- **Data:** none new.
- **API and events:** none.
- **UI:** `apps/web/app/admin/tests/owners/page.tsx` (`new`).
- **Repo placement:** copy with the console pages; the assertion tests live with the flake report module.
- **Dependencies:** REL-1402, REL-1403, REL-1401.
- **Acceptance:**
  - [ ] The 14 day date is enforced and overdue is shown with days.
  - [ ] The owner is a person, not a team.
  - [ ] The page states that a test is deleted rather than kept flaky.
  - [ ] The gate flake rule is stated.
- **Test plan:** a fixture report with an overdue test; a test that a team name is refused as an owner; a copy review against the points.
- **Sources:** our design; the honesty rule follows the rest of this folder.
- **Baseline:** `[ ]` no owner page; the owner is recorded per entry.
- **Arabic and RTL:** Internal only, English.

### REL-1405 Environment flakes, told apart from test flakes

- **Parent / sub-features:** REL-1404. Children REL-1406.
- **What it does:** A flake caused by the environment is recorded with the evidence that shows it, so a real test bug is not dismissed as infrastructure.
- **Rules and edge cases:**
  - 1. An environment flake must record which signal shows it: a port collision, a timeout above the job's median, a network error, or a resource limit message.
  - 2. The signal is recorded with the retry, so the classification is data rather than a later opinion.
  - 3. A test classified as environmental three times in 30 days is escalated to the owner, because the environment is then the defect.
  - 4. The classification never suppresses the test; it only changes which queue the work lands in.
  - 5. A timeout is classified only when the test's own duration is within its normal range, so a slow test is not excused as a slow machine.
  - 6. The report shows the split between test and environment flakes per job, so a bad runner is visible.
  - 7. The classification is done at classification time by a person or by a stated rule, and the rule used is recorded.
  - 8. The evidence is a signal name and a value, never a log excerpt.
- **Data:** `flake_signals` (`new`): retry_id, signal, value, classified_by.
- **API and events:** none.
- **UI:** the report shows the split.
- **Repo placement:** `packages/core/src/test-support/flake-signals.ts` (`new`).
- **Dependencies:** REL-1401, REL-1402, REL-1404.
- **Acceptance:**
  - [ ] A classification names one of the four signals.
  - [ ] Three environmental classifications in 30 days escalate to the owner.
  - [ ] A classification never suppresses a test.
  - [ ] The report shows the split per job.
- **Test plan:** fixture retries with each signal; a fake clock test for the escalation; a test that a suppression field does not exist.
- **Sources:** our design; the escalation rule follows REL-1404.
- **Baseline:** `[x]` `classifyFlake` calls a CI network failure that passed elsewhere an environment flake, and says unknown rather than guessing.
- **Arabic and RTL:** Internal only, English.

### REL-1406 Deterministic time and randomness in tests

- **Parent / sub-features:** REL-1405, REL-202. Children REL-1407.
- **What it does:** Tests that depend on the clock or on randomness use a stated helper, and a test that reads the real clock fails the static check, because most flakes start there.
- **Rules and edge cases:**
  - 1. Tests use a fake clock helper and a seeded random helper, both in one place.
  - 2. A source scan fails when a test file calls the real clock or an unseeded random function directly.
  - 3. The scan allows an explicit opt out with a written reason, and the allow list is capped.
  - 4. Time zone in tests is pinned to one zone, and a test that needs another sets it explicitly, so a developer's machine zone cannot change a result.
  - 5. The fake clock advances only when the test advances it, and the helper records the advances for a failure message.
  - 6. A test that needs the real clock for a duration measurement is listed as an exception with the reason, and its count is reported.
  - 7. The scan runs in the static job inside its 20 minute timeout.
  - 8. The scan result is stored so a new direct clock call is visible in the diff of the report.
- **Data:** none.
- **API and events:** none.
- **UI:** none; CI only.
- **Repo placement:** `packages/core/tests/support/time.ts` and `random.ts` (`new`), scan in `packages/core/tests/determinism.test.ts` (`new`).
- **Dependencies:** REL-1405, REL-201, REL-707.
- **Acceptance:**
  - [ ] A direct real clock call in a test fails the scan.
  - [ ] An unseeded random call fails the scan.
  - [ ] The allow list is capped and needs a reason.
  - [ ] The test time zone is pinned.
- **Test plan:** fixture test files for each violation; a test at the allow list cap; a test that the pinned zone is applied.
- **Sources:** our design; the static job and its timeout are read from `.github/workflows/ci.yml`.
- **Baseline:** `[~]` `scripts/check-test-hygiene.mjs` reports clock and `Math.random` use per file (157 files); it is a report, not a gate, and no fake-clock helper is shared yet.
- **Arabic and RTL:** No user surface.

### REL-1407 A suite that finishes inside its job

- **Parent / sub-features:** REL-1406, REL-1103. Children REL-1408.
- **What it does:** The suite's duration is measured against the job timeout, and the slowest tests are listed, so a suite that creeps toward the timeout is seen before it starts timing out.
- **Rules and edge cases:**
  - 1. The job records the suite duration and the slowest 20 tests on every run.
  - 2. A suite above 70 percent of its job timeout (`proposal`) is flagged on the report, because the margin is the thing that keeps a flake from becoming a timeout.
  - 3. The slowest tests are listed with their durations and their owners from REL-1402.
  - 4. A test above 30 seconds in the unit job is flagged, because a unit test that slow is usually doing integration work.
  - 5. The measurement never changes the job timeout by itself; a timeout change is a reviewed change with the new duration recorded.
  - 6. The durations are stored per commit so a step change after a dependency update is visible.
  - 7. The report states which jobs are measured and which are not, and a job without measurement is listed as not measured.
  - 8. The figure is a duration, never a percentage alone, so a reader can see the actual margin.
- **Data:** `suite_durations` (`new`): commit, job, duration_seconds, timeout_seconds, slowest (jsonb).
- **API and events:** none.
- **UI:** internal console report.
- **Repo placement:** `packages/core/src/test-support/durations.ts` (`new`).
- **Dependencies:** REL-1406, REL-1103, REL-202.
- **Acceptance:**
  - [ ] The suite duration and the slowest 20 tests are recorded per run.
  - [ ] A suite above 70 percent of the timeout is flagged.
  - [ ] A unit test above 30 seconds is flagged.
  - [ ] An unmeasured job is listed as not measured.
- **Test plan:** fixture runs at and above the thresholds; a test that the timeout is not changed automatically; a test that the report names the unmeasured jobs.
- **Sources:** our design; the job timeouts are read from `.github/workflows/ci.yml`.
- **Baseline:** `[x]` `checkSuiteDurations` reports a suite over its job budget and one within 80% of it.
- **Arabic and RTL:** Internal only, English.

### REL-1408 What the team does when the pipeline is red for the wrong reason

- **Parent / sub-features:** REL-1407, REL-403. Children none.
- **What it does:** A red pipeline caused by a known flake has one stated path: the quarantine action, a recorded reason, and a named owner, so nobody learns to ignore red.
- **Rules and edge cases:**
  - 1. The page states that re-running until green is not an accepted action, and why: it hides the defect and costs the same time again.
  - 2. The accepted actions are: fix it, quarantine it with a reason and an owner, or delete it with a note about lost coverage.
  - 3. A re-run is allowed once for an environmental signal, and the classification from REL-1405 is recorded with it.
  - 4. A red gate job is never re-run without a change, and the gate's own record shows the attempts.
  - 5. The page states the 14 day owner date from REL-1404 and links the report.
  - 6. The page states that a quarantined test is not coverage, and that the count of quarantined tests appears next to the coverage figure.
  - 7. Every claim is checked by a test against the fields it names.
  - 8. The page version is recorded with the weekly review, so a change in policy is visible to the team.
- **Data:** none new.
- **API and events:** none.
- **UI:** `apps/web/app/admin/tests/policy/page.tsx` (`new`).
- **Repo placement:** copy with the console pages; the assertion tests live with the flake report module.
- **Dependencies:** REL-1404, REL-1405, REL-403.
- **Acceptance:**
  - [ ] The page states that re-running until green is not accepted.
  - [ ] The three accepted actions are listed.
  - [ ] A gate re-run without a change is refused and recorded.
  - [ ] The quarantined count appears next to coverage.
- **Test plan:** a gate attempt test asserting the refusal; a report field test for the quarantined count; a copy review against the points.
- **Sources:** our design; the gate job is read from `.github/workflows/ci.yml` and the quarantine rules restate REL-1403.
- **Baseline:** `[ ]` no page for a red pipeline; the rules live in this folder only.
- **Arabic and RTL:** Internal only, English.
