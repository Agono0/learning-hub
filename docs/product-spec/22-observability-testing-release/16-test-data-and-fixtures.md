# 22.16 Test data, fixtures and what the suite actually runs

**Status:** reachable - `packages/core/src/streaks.ts` exists and the import graph reaches it; `packages/core/tests/streaks-zone.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-201..208 and REL-1401..1408. Grounded in the test suite as it stands at that commit: 276 test files under `packages/core/tests`, 236 under `apps/web/tests` and 11 under `apps/worker/tests`, the `unit`, `e2e` and `ui` jobs in `.github/workflows/ci.yml`, and the nightly cron `30 2 * * *`. A correction to what this header said earlier: `packages/db/src/seed.ts` does exist, is idempotent, and is run by `npm run db:seed`, so this file builds on the seed as it is rather than on its absence. Every fixture and environment claim below is marked new work.

### REL-1801 Test data is built by each test, not shared between them

- **Parent / sub-features:** REL-201, area 22. Children REL-1803 (time), REL-1804 (no real data).
- **What it does:** A test builds the data it needs and tears it down, so one test's state cannot decide another's result.
- **Rules and edge cases:**
  - 1. Each test creates its own records with a fixture builder and does not read a row another test created.
  - 2. The database used by unit tests is reset between files, and the reset is a truncate of the test schema rather than a delete of selected rows.
  - 3. A test that needs a specific id does not rely on autoincrement starting at a known number, because the reset does not guarantee it.
  - 4. Fixtures live beside the module they serve, under the existing `tests` directories, and a fixture used by three or more modules moves to a shared fixture module.
  - 5. A test that leaves a row behind fails a teardown check, so leakage is caught rather than tolerated.
  - 6. Tests run in an order-independent way, and the suite passes when a file is run alone.
  - 7. A fixture never calls a network or a clock directly; it takes the time as an argument, per REL-1803.
  - 8. A test asserts that two consecutive runs of the same file produce the same row counts.
- **Data:** no new table; the test schema and fixture modules.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** shared builders under `packages/core/tests/fixtures/` (`new`), with the existing per-module tests unchanged.
- **Dependencies:** REL-201, REL-1803.
- **Acceptance:**
  - [ ] Each test builds its own records.
  - [ ] The test schema is reset between files.
  - [ ] A leaked row fails a teardown check.
  - [ ] Two consecutive runs give identical row counts.
- **Test plan:** a run with a deliberately leaked row; a single-file run of three files; a double-run count comparison.
- **Sources:** the test directories and their file counts are read from the tree at the checked commit; the CI jobs that run them are in `.github/workflows/ci.yml`.
- **Baseline:** `[x]` the test suites exist. `[ ]` no shared fixture module and no teardown check.
- **Arabic and RTL:** Not applicable to the learner app; test names and fixtures are English.

### REL-1802 The seed that exists, and what a seed may insert

- **Parent / sub-features:** REL-1801, REL-1008.
- **What it does:** A seed exists in the repo, and this entry states what it inserts, why it is safe to run twice, and what it must never contain.
- **Rules and edge cases:**
  - 1. This entry records the corrected finding: `packages/db/src/seed.ts` exists at the checked commit and is run by `npm run db:seed`; an earlier version of this entry and of REL-1008 said no seed file was found, and that was wrong.
  - 2. The seed inserts curated quotes, achievements, distraction apps, mnemonic tables and the default settings row, and it prints a count per table when it finishes, so a local environment is built by running the migrations, then the seed, then importing a course document.
  - 3. The seed's content is fictional or public-domain quotation, never a real person's name, address or phone number, and the quote file states where an attribution is loose.
  - 4. A seed is idempotent: running it twice leaves the same row counts, keyed by slug or a stated natural key.
  - 5. A seed never writes a real person's name, email address or phone number, per REL-1804.
  - 6. A seed that targets a production database is refused by a guard that reads an environment variable, and the refusal names the guard.
  - 7. The seed's content is checked into the repo as source, so the rows a developer sees are reviewable in a diff.
  - 8. A test asserts the seed refuses to run when the database path is the production one, because no such guard exists today and this entry adds it.
- **Data:** the seed source at `packages/db/src/seed.ts` (exists), not a table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/seed.ts` (exists) and `packages/db/tests/seed.test.ts` (`new`).
- **Dependencies:** REL-1008, REL-1804.
- **Acceptance:**
  - [ ] The seed that exists is named with its path and script.
  - [ ] The seed prints a row count per table.
  - [ ] Running it twice gives the same counts.
  - [ ] The production guard is tested.
- **Test plan:** a double-run count test; a production-guard test; a review of the seed source for real personal data.
- **Sources:** `packages/db/src/seed.ts` (idempotent inserts with `onConflictDoNothing`, the count line at the end), `packages/db/package.json` (`db:seed` script), verified at the checked commit.
- **Baseline:** `[~]` the seed exists and is idempotent; it has no production guard and no test.
- **Arabic and RTL:** Not applicable; seed content is English with a small Arabic sample for RTL checks.

### REL-1803 Time in tests is an argument, never the clock

- **Parent / sub-features:** REL-1801, REL-1401.
- **What it does:** A test that depends on time passes the time in, so a run does not change meaning at midnight, at a month end or in another time zone.
- **Rules and edge cases:**
  - 1. A function that reads the current time takes it as a parameter or through an injected clock, and a test never depends on the real clock.
  - 2. The fake clock can move forward, and a test asserts behaviour at the boundaries it cares about rather than sleeping.
  - 3. Time zone behaviour is tested with at least two offsets, including one east of UTC, because the user's own zone is Africa/Cairo.
  - 4. A local-day boundary test exists for every feature that uses a local day, including streaks and daily quests.
  - 5. A daylight-saving transition is covered where the app has a DST zone in scope, and the test names the zone.
  - 6. No test sleeps for more than a stated short period (`proposal`: 100 ms) and a longer wait is a fake clock advance instead.
  - 7. A test that fails only on a particular date is treated as a bug in the test, and the fix is to inject the time.
  - 8. A check in the suite fails when a test file imports the real clock without the injected one, where the module offers injection.
- **Data:** no new table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the clock helper under `packages/core/tests/fixtures/clock.ts` (`new`).
- **Dependencies:** REL-1801, REL-1401.
- **Acceptance:**
  - [ ] Time-dependent tests take the time as an argument.
  - [ ] Local-day boundaries are covered with two offsets.
  - [ ] No test sleeps beyond the stated short period.
  - [ ] A check flags direct clock use where injection exists.
- **Test plan:** a run with the system clock set to a month end; a two-offset test; a sleep-duration scan over the suite.
- **Sources:** our design; the streak and quest local-day behaviour is read from `packages/core/src/streaks.ts` (`localDayKey`).
- **Baseline:** `[ ]` no shared clock helper and no scan for direct clock use.
- **Arabic and RTL:** Not applicable to the learner app; the offsets tested include one used by Arabic-speaking users.

### REL-1804 No real person's data in a fixture

- **Parent / sub-features:** REL-1801, REL-1802.
- **What it does:** Fixtures and seeds contain only fictional people, and a check fails the suite when something looks like real personal data.
- **Rules and edge cases:**
  - 1. Fixture names, emails and phone numbers are clearly fictional and use the reserved example domains and ranges.
  - 2. No fixture is copied from a support ticket, a real user record or a log line, and the review of a fixture change asks this question.
  - 3. A check scans fixtures and seeds for phone-number-shaped strings outside the reserved ranges and fails with the file and line.
  - 4. A check scans for email addresses outside the example domains and fails the same way.
  - 5. Arabic fixture text is written for the purpose and is not copied from a real message.
  - 6. A screenshot used in a test is generated from fixtures, and a screenshot from a real account is refused in review.
  - 7. The check runs in the `unit` job so it fails a merge rather than being found later, and the gate in REL-1703 reports it.
  - 8. A fixture that must look realistic for a layout test uses a long fictional name and a long fictional address rather than a real one.
- **Data:** no new table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the check under `scripts/check-fixtures.mjs` (`new`).
- **Dependencies:** REL-1801, REL-1802.
- **Acceptance:**
  - [ ] Fixtures use reserved example domains and ranges.
  - [ ] The phone and email checks fail with file and line.
  - [ ] The check runs in the unit job.
  - [ ] Screenshots are generated from fixtures.
- **Test plan:** a fixture with a real-looking number; a fixture with a non-example domain; a run of the check inside the unit job.
- **Sources:** our design; the job list is read from `.github/workflows/ci.yml`.
- **Baseline:** `[ ]` no fixture data check.
- **Arabic and RTL:** Not applicable; the check also covers Arabic fixture strings for copied real text by review, not by pattern.

### REL-1805 The end-to-end environment and its data reset

- **Parent / sub-features:** REL-1801, REL-1704.
- **What it does:** End-to-end tests run against a stated environment with a reset between runs, and a test that depends on leftover state is a bug.
- **Rules and edge cases:**
  - 1. The environment is named in the workflow (`e2e` in `.github/workflows/ci.yml`) and the database it uses is created for the run, not shared with another run.
  - 2. The reset happens before the run, and the run starts from a known state with the migrations applied.
  - 3. The e2e data is created by the tests themselves through the public surfaces where possible, so the tests exercise the real paths.
  - 4. A test that needs a specific starting record creates it in a setup step and states the record in the test file.
  - 5. The environment has no connection to a production service, and the workflow permissions stay read-only as they are today.
  - 6. The run's artifacts (screenshots and traces on failure) are kept for a stated period (`proposal`: 14 days) and contain no real data, per REL-1804.
  - 7. Two runs of the same commit on the same day give the same pass or fail result, and a flaky result routes to REL-1401 rather than a retry loop.
  - 8. A test asserts the e2e base URL is not a production host, and the run refuses to start if it is.
- **Data:** no new table; the environment is created per run.
- **API and events:** none.
- **UI:** the e2e surfaces.
- **Repo placement:** the environment setup under `.github/workflows/ci.yml` (`e2e` job, existing) with a guard script (`new`).
- **Dependencies:** REL-1801, REL-1704, REL-1401.
- **Acceptance:**
  - [ ] The e2e database is created per run and reset before it.
  - [ ] Artifacts are kept for the stated period and hold no real data.
  - [ ] A production base URL refuses the run.
  - [ ] A flaky result routes to quarantine, not to retries.
- **Test plan:** a guard test with a production URL; a repeat-run comparison; an artifact inspection for personal data.
- **Sources:** the `e2e` job and the read-only permissions are read from `.github/workflows/ci.yml`; flaky handling is REL-1401..1408.
- **Baseline:** `[x]` the e2e job exists. `[ ]` no stated reset, guard or artifact rule.
- **Arabic and RTL:** The e2e suite includes an Arabic locale run, and its screenshots are generated from fixtures.

### REL-1806 Coverage is measured and reported, never claimed

- **Parent / sub-features:** REL-202, REL-1801.
- **What it does:** Coverage is a measured number with its scope stated, and no document claims a coverage level that was not produced by a run.
- **Rules and edge cases:**
  - 1. The coverage number is produced by the `unit` job and stored with the commit it belongs to.
  - 2. The report states the scope: which packages are included and which are excluded, and why each exclusion exists.
  - 3. A coverage number is never quoted without its scope and its commit, and a document that quotes one links the run.
  - 4. A drop below a stated floor (`proposal`: the previous commit's number minus one point) fails the gate, and the failure names the package.
  - 5. Coverage is not a target to maximise; a test added only to raise a number is refused in review, and the rule is stated.
  - 6. Branch coverage and line coverage are reported separately, and neither is presented as the other.
  - 7. A generated or vendored file is excluded by path, and the exclusion list is reviewable in the repo.
  - 8. A test asserts that the report's package list matches the workspace packages that have tests.
- **Data:** coverage artifacts per commit (`new`), not a table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** coverage configuration beside the existing test setup (`new`), run by the `unit` job.
- **Dependencies:** REL-202, REL-1801.
- **Acceptance:**
  - [ ] The number carries its scope and commit.
  - [ ] A drop below the floor fails the gate and names the package.
  - [ ] Branch and line coverage are separate.
  - [ ] The package list is checked against the workspace.
- **Test plan:** a deliberate coverage drop; a scope-versus-package check; an exclusion-list review.
- **Sources:** our design; the gate and job structure are read from `.github/workflows/ci.yml`.
- **Baseline:** `[ ]` no coverage reporting in the workflows as read.
- **Arabic and RTL:** Not applicable.

### REL-1807 What a failing run keeps, and for how long

- **Parent / sub-features:** REL-1805, REL-1803.
- **What it does:** A failing run keeps enough to diagnose it, for a stated period, and keeps nothing that identifies a person.
- **Rules and edge cases:**
  - 1. A failing job keeps its log, the test name, the seed of any random generator used and the fixture version.
  - 2. A UI failure keeps a screenshot and a trace, and the screenshot is taken from the failing step only.
  - 3. A random generator is seeded and the seed is printed, so a failure can be reproduced; an unseeded random in a test is a review finding.
  - 4. Artifacts are kept for a stated period (`proposal`: 14 days for pull requests, 90 for the nightly) and the two periods are stated in the workflow.
  - 5. Artifacts are scanned by the check in REL-1804 before they are uploaded, and a hit fails the job rather than uploading.
  - 6. A failing run's artifacts are readable by the people who can read the repository, and by nobody else.
  - 7. The nightly's failure artifacts are linked from the record in REL-1704 so the trend review has the evidence.
  - 8. A test asserts the workflow's artifact retention matches the stated periods.
- **Data:** artifacts per run (`new`).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the artifact steps in `.github/workflows/ci.yml` and `nightly.yml` (`new` steps), plus the scan from REL-1804.
- **Dependencies:** REL-1805, REL-1704, REL-1804.
- **Acceptance:**
  - [ ] A failing job keeps the log, test name and seed.
  - [ ] Random generators are seeded and the seed printed.
  - [ ] The two retention periods are stated and tested.
  - [ ] Artifacts are scanned before upload.
- **Test plan:** a deliberate failure with a seed; a retention-configuration test; a scan-before-upload test.
- **Sources:** our design; the workflows are `.github/workflows/ci.yml` and `.github/workflows/nightly.yml`.
- **Baseline:** `[ ]` no stated artifact retention or seed printing.
- **Arabic and RTL:** Not applicable.

### REL-1808 Arabic and RTL are tested by default, not as an extra

- **Parent / sub-features:** REL-701, REL-1805.
- **What it does:** The suite runs an Arabic and right-to-left pass on the same fixtures as the English pass, so a layout break is caught by the normal run.
- **Rules and edge cases:**
  - 1. The `ui` job runs the same scenarios twice, once with the English locale and once with Arabic and RTL, using the same fixtures.
  - 2. The Arabic fixtures include a long name, a mixed Latin and Arabic string, and a number inside a sentence, because those are the cases that break a layout.
  - 3. A visual difference that is only direction-related is reviewed as a real difference, not waived.
  - 4. The screenshot comparison stores both locales for the same scenario, so a reviewer sees them side by side.
  - 5. A component that sets a fixed left or right position fails a lint rule where a logical property is available, and the rule's exceptions are listed.
  - 6. Arabic-Indic numerals are covered in at least one scenario per surface that shows a number.
  - 7. The Arabic pass runs in the same job, so a failure blocks the gate under REL-1703 rather than being reported later.
  - 8. A test asserts that every scenario in the English pass has an Arabic counterpart.
- **Data:** Arabic fixture set (`new`) beside the existing fixtures.
- **API and events:** none.
- **UI:** the same screens under both locales.
- **Repo placement:** the `ui` job in `.github/workflows/ci.yml` (`new` step) and the Arabic fixtures (`new`).
- **Dependencies:** REL-701, REL-1805, REL-1703.
- **Acceptance:**
  - [ ] Both locales run on the same fixtures in one job.
  - [ ] The Arabic set includes the three stated cases.
  - [ ] Both screenshots are stored per scenario.
  - [ ] Every English scenario has an Arabic counterpart.
- **Test plan:** a run with a deliberately broken mirrored layout; a counterpart coverage test; a numerals scenario.
- **Sources:** our design; the localisation testing entries are REL-701..708 and the gate is REL-1703.
- **Baseline:** `[x]` an accessibility and localisation entry set exists in this folder. `[ ]` no Arabic pass in the `ui` job.
- **Arabic and RTL:** This entry is about that requirement; the Arabic fixtures are written by a person, not machine-translated.
