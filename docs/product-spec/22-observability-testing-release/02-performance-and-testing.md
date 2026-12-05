# 22.2 Performance measurement and the test strategy

**Status:** reachable - `packages/core/src/exam-prep/model.ts` exists and the import graph reaches it; `packages/core/tests/streaks-zone.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Prefix `REL`, range 2xx. Test counts are from the tree at this commit: 276 files in `packages/core/tests`, 236 in `apps/web/tests`, 11 in `apps/worker/tests`. Nothing was executed for this file, so every count is a count of files, not of passing tests.

### REL-201 The test pyramid as it exists, stated honestly

- **Parent / sub-features:** area 22 testing. Children REL-202 (fixtures), REL-203 (visual), REL-204 (flaky policy).
- **What it does:** The repo has four kinds of test: pure unit tests in core, handler tests, browser tests with Playwright, and worker tests. This entry states where a new behaviour belongs, so a test lands at the cheapest level that can catch the bug.
- **Rules and edge cases:**
  - 1. Pure logic goes in `packages/core/tests/<module>.test.ts`, next to the module it covers.
  - 2. A handler behaviour goes in `apps/web/tests` against the handler, not through the browser.
  - 3. A browser test is allowed only for something a handler test cannot see: layout, focus order, drag, download, or a real navigation.
  - 4. Worker routes are tested in `apps/worker/tests`, including the crash route already covered there.
  - 5. Every new spec entry that adds a rule names its test level in the Test plan line, so a reviewer can check the choice.
  - 6. A test that needs a database uses the seeded test database, not a hand-built fixture that drifts from the schema.
  - 7. A test file that covers more than one module is split, because a failure then names one thing.
  - 8. The counts in this file's header are updated when they change by more than 10 percent, in the same change.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests`, `apps/web/tests`, `apps/worker/tests` (all exist).
- **Dependencies:** REL-202, REL-204.
- **Acceptance:**
  - [ ] A new pure rule has a unit test in `packages/core/tests`.
  - [ ] A new handler rule has a handler test and no browser test.
  - [ ] A browser test names what only a browser can catch, in its own comment.
  - [ ] The header counts match the tree at the commit.
- **Test plan:** reviewed by reading three merged test files of each kind.
- **Sources:** repo verified by counting files.
- **Baseline:** `[x]` all three test folders exist with the counts above. The placement rule is a convention, not a check.
- **Arabic and RTL:** Not applicable to test placement. RTL-specific tests are REL-203.

### REL-202 Fixtures that cannot drift from the schema

- **Parent / sub-features:** REL-201.
- **What it does:** Test data is built through the real schema types, so a column rename breaks the fixture at compile time instead of at runtime in CI. A seeded database is the base, and a test may add rows but never hand-write SQL that bypasses the types.
- **Rules and edge cases:**
  - 1. A fixture is a typed object built from the schema insert type, never a plain literal with untyped keys.
  - 2. The seed is one script and one dataset, used by e2e and handler tests, so two tests cannot disagree about what exists.
  - 3. A test that needs an unusual state builds it through the repository functions the app uses, so the state is reachable in production too.
  - 4. Dates in fixtures are fixed instants, never `Date.now()`, except where the test is explicitly about the current time.
  - 5. A fixture with random ids uses a seeded generator, so a failure is reproducible.
  - 6. The seed is reset per test file, not per test, and a test that writes cleans up in the same file.
  - 7. A fixture that needs Arabic text uses real Arabic words, not reversed Latin, so the test would catch a direction bug.
  - 8. The seed dataset is small enough to run in under 5 seconds (`proposal`), so the unit suite stays fast.
- **Data:** the seed script `packages/db/src/seed.ts` (exists, run by `npm run db:seed`; the e2e job runs a db seed step per the job map in `.github/workflows/ci.yml`).
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the seed and fixture helpers beside `packages/db/src`, imported by tests.
- **Dependencies:** REL-201.
- **Acceptance:**
  - [ ] Renaming a schema column breaks the fixture at typecheck.
  - [ ] The e2e job and handler tests use the same seed.
  - [ ] A random id fixture is reproducible from its seed.
  - [ ] Arabic fixtures use real Arabic words.
- **Test plan:** rename a column on a branch and confirm the failure; run the suite twice to confirm determinism.
- **Sources:** our design; the e2e job runs `db:push` and `db:seed` per the job map comment in `.github/workflows/ci.yml`.
- **Baseline:** `[~]` a seed step exists in CI; typed fixtures across all tests are `unknown` and should be audited.
- **Arabic and RTL:** Rule 7 exists so a direction regression is catchable without a browser.

### REL-203 Visual and screenshot checks with a review step

- **Parent / sub-features:** REL-201, REL-107.
- **What it does:** The UI job captures key screens in both directions at two widths, stores them as artefacts, and a changed screenshot must be accepted by a person before it counts as passing.
- **Rules and edge cases:**
  - 1. Screens are the ones a user lands on: planner, study session, deck, course, leagues, room, settings.
  - 2. Each screen is captured in left-to-right and right-to-left, at a phone width and a desktop width, so a direction bug is visible.
  - 3. Screenshots are artefacts of the run and are not committed, so the repository does not grow with images.
  - 4. A pixel difference beyond a small tolerance fails the check and names the screen.
  - 5. A failing diff needs a person to look at the pair before acceptance, and the acceptance is recorded in the pull request.
  - 6. A screen that cannot be captured (it needs a signed-in state) is listed as skipped with the reason, never silently absent.
  - 7. Arabic screens use a real Arabic string set, not a pseudo-locale, so shaping and direction are exercised.
  - 8. Fonts are pinned in the runner image so a font update does not fail every screen at once.
- **Data:** artefacts per run, using the existing `visual-screenshots-N` and `ui-screenshots-N` names in the CI job map.
- **API and events:** CI only.
- **UI:** none beyond the screens under test.
- **Repo placement:** the Playwright suite in `apps/web/tests` (exists) and `.github/workflows/ci.yml` (exists).
- **Dependencies:** REL-107, REL-201.
- **Acceptance:**
  - [ ] Every listed screen is captured in both directions.
  - [ ] A changed screenshot fails without a person's acceptance.
  - [ ] A skipped screen appears with its reason.
  - [ ] The Arabic capture uses real Arabic strings.
- **Test plan:** change one padding value and confirm the check fails and names the screen; confirm acceptance unblocks it.
- **Sources:** repo verified for the artefact names in the CI job map comment.
- **Baseline:** `[~]` the UI job uploads visual and UI screenshots; the acceptance step and the RTL capture are `[ ]`.
- **Arabic and RTL:** This entry exists because of RTL. A passing LTR screenshot says nothing about an RTL layout.

### REL-204 Flaky tests: quarantine, ownership and a deadline

- **Parent / sub-features:** REL-201.
- **What it does:** A test that fails intermittently is quarantined, not deleted and not retried until green. A quarantined test has an owner and a date, and it blocks nothing while it is being fixed.
- **Rules and edge cases:**
  - 1. A flaky test is detected by a rerun of the failed shard, and the second result is recorded with the first.
  - 2. Quarantine moves the test to a separate job that reports but does not gate, so the main pipeline stays honest.
  - 3. A quarantined test carries an owner and an expiry of 14 days (`proposal`). Past the expiry it returns to the gate or is deleted with a note.
  - 4. A retry is allowed once for a network-shaped failure and is visible in the report. A retry loop is not.
  - 5. A test that fails for a real reason is never quarantined. The list is small and reviewed weekly.
  - 6. Deleting a flaky test requires a replacement or a note naming the behaviour now uncovered.
  - 7. A quarantined test that passes 20 runs in a row (`proposal`) is proposed for return automatically.
  - 8. The quarantined count is printed in the gate summary, so it cannot grow unnoticed.
- **Data:** a quarantine list in the repo (`proposal`): `apps/web/tests/quarantine.json`.
- **API and events:** CI only.
- **UI:** none.
- **Repo placement:** the test folders and `.github/workflows/ci.yml` (exists).
- **Dependencies:** REL-201.
- **Acceptance:**
  - [ ] A quarantined test does not fail the gate.
  - [ ] An expired quarantine is reported and requires a decision.
  - [ ] The gate summary prints the quarantine count.
  - [ ] A deleted flaky test names what is now uncovered.
- **Test plan:** quarantine a deliberately flaky test and confirm the gate passes while the count is reported.
- **Sources:** our design.
- **Baseline:** `[ ]` no quarantine list.
- **Arabic and RTL:** Not applicable.

### REL-205 Time and time zone as a first-class test axis

- **Parent / sub-features:** REL-201. Related CAL-004.
- **What it does:** Every rule that involves a day, a week, a deadline or a round is tested at a day boundary, across a daylight saving change and in a zone with a half-hour offset, because most date bugs live there.
- **Rules and edge cases:**
  - 1. A test that touches a day key runs with a fixed instant and an explicit zone, never the runner default.
  - 2. The daylight saving fixture uses one zone that observes it and asserts day lengths of 23 and 25 hours.
  - 3. A half-hour offset zone is used for at least one test per date-sensitive module, so an assumption of whole hours fails.
  - 4. League rounds use UTC and are tested as UTC. Local planning uses the user zone and is tested as local. A test never mixes the two.
  - 5. A date stored as a local date with no time (an exam date, a due date) is tested as unchanged by a zone change.
  - 6. Arabic numerals and the Hijri display are tested with a fixed instant so the expected string is stable.
  - 7. A test that fails only in one zone is treated as a real bug, not as flakiness.
  - 8. The zone list is one constant in the test helpers, so adding a zone is one edit.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** test helpers in `packages/core/tests` and `apps/web/tests` (exist).
- **Dependencies:** REL-201, CAL-001, CAL-004.
- **Acceptance:**
  - [ ] A day boundary test fails if the zone is ignored.
  - [ ] The DST fixture asserts both 23 and 25 hour days.
  - [ ] One test per date module runs in a half-hour offset zone.
  - [ ] A local date is unchanged by a zone switch.
- **Test plan:** run the suite with the runner zone changed and confirm identical results.
- **Sources:** our design; UTC round boundaries are verified in `packages/core/src/leagues/engine.ts` and local day keys in `packages/core/src/streaks.ts` (`localDayKey`, `dayKey`).
- **Baseline:** `[~]` the code has explicit zone-aware helpers; a systematic zone axis in tests is `[ ]`.
- **Arabic and RTL:** The Hijri and numeral assertions live here so a calendar display change cannot pass unnoticed.

### REL-206 Property tests for the schedulers and the merge

- **Parent / sub-features:** REL-201, REL-202.
- **What it does:** For the review scheduler, the exam-prep planner and the backup merge, table tests cover the cases people thought of, and a property test covers the ones they did not: no duplicate cards in a plan, no lost row after a merge, no negative interval.
- **Rules and edge cases:**
  - 1. Properties for the prep planner: every planned review belongs to a card in the input, no card exceeds its review cap, day counts never exceed the per-day limit, and a rest day has no reviews.
  - 2. Properties for the scheduler: stability and difficulty stay inside their valid ranges, and a graded review never schedules a due date in the past.
  - 3. Properties for the merge: merging a backup into an empty database reproduces the backup exactly; merging the same backup twice is idempotent.
  - 4. Generators produce edge shapes: an empty deck, a single card, 4000 cards, a card with 8 lapses.
  - 5. A failure prints the minimal failing input, so the case can be added as a table test afterwards.
  - 6. Property runs use a fixed seed in CI and a random seed locally, and the seed is printed.
  - 7. A property that cannot be made deterministic is not used. No flaky property test is allowed.
  - 8. The run stays under 60 seconds (`proposal`) per module, so it can live in the unit job.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/tests` (exists) with a generator helper beside the existing fixtures.
- **Dependencies:** REL-202, REL-204.
- **Acceptance:**
  - [ ] A prep plan property fails when the per-day limit is ignored.
  - [ ] Merging the same backup twice changes nothing the second time.
  - [ ] A failing property prints a minimal input.
  - [ ] The CI run prints its seed.
- **Test plan:** break each property on purpose once and confirm the failure message is useful.
- **Sources:** our design; the prep planner limits are verified in `packages/core/src/exam-prep/model.ts`.
- **Baseline:** `[ ]` no property tests found in the test folders read.
- **Arabic and RTL:** Not applicable.

### REL-207 Performance of the heavy read paths, measured where they run

- **Parent / sub-features:** REL-107, area 22 testing.
- **What it does:** Three reads are known to be heavy: the deck list with card counts, the planner review forecast and the weekly report. Each has a query budget and a time budget, and a change that exceeds either is visible before merge.
- **Rules and edge cases:**
  - 1. Each has a stated query count for a dataset of 1000 cards and 50 decks (`proposal`), asserted in a test that counts queries.
  - 2. Each has a wall time budget on the CI runner with a wide margin so runner noise does not fail it, and a tighter number is tracked separately.
  - 3. A read that scans more than its row cap returns a refusal instead of slowing down, following the pattern in the session selector (`maxScan` 50000).
  - 4. An index is added only with a measurement before and after, recorded in the pull request.
  - 5. A heavy read is never made heavier by a client loop over rows. If the client needs a total, the server returns it.
  - 6. Native builds are measured with the same dataset, because SQLite on device is not the server database.
  - 7. A read slower than its budget is a bug with an owner, not a note.
  - 8. The dataset generator is the one from REL-202, so numbers are comparable across changes.
- **Data:** the generated dataset, not committed.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** tests in `apps/web/tests` and `packages/core/tests` (exist); the query counter beside the db test helper.
- **Dependencies:** REL-202, REL-107.
- **Acceptance:**
  - [ ] Each heavy read has a query count test.
  - [ ] A scan past the row cap is refused, not slowed.
  - [ ] An index change carries a before and after measurement.
  - [ ] The same dataset is used for web and native measurements.
- **Test plan:** add an N+1 query to one read and confirm the count test fails.
- **Sources:** our design; the scan cap pattern is verified in `packages/core/src/study-session/model.ts`.
- **Baseline:** `[ ]` no query count tests found.
- **Arabic and RTL:** Not applicable.

### REL-208 What we do not test, written down

- **Parent / sub-features:** REL-201.
- **What it does:** The spec states the areas with no automated coverage and why, so a reader does not mistake a green pipeline for full confidence.
- **Rules and edge cases:**
  - 1. Untested by design today: platform store submission, real Bluetooth and Wi-Fi Direct transfers (area 26), printer output, and biometric unlock on real devices.
  - 2. Each item says what would be needed to test it and what a reviewer should check by hand instead.
  - 3. A manual script exists for each untested area, with steps and expected results, run before a release that touches the area.
  - 4. A green pipeline never implies these areas work. The release note lists which manual scripts were run.
  - 5. An area leaves this list only when a real automated test exists, not when a mock exists.
  - 6. The list stays short. A long list signals that the pipeline is trusted for things it cannot see.
  - 7. Each item names the platform or hardware it needs, so the gap is a decision, not an accident.
  - 8. The list is reviewed when a release is cut, and an item not manually checked for two releases is raised.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** this file and the release notes; manual scripts under `docs/` (`proposal`).
- **Dependencies:** REL-201, area 22 retention.
- **Acceptance:**
  - [ ] Every untested area has a manual script.
  - [ ] A release note names the scripts that were run.
  - [ ] An area leaves the list only with an automated test.
  - [ ] The list is reviewed at each release.
- **Test plan:** reviewed at the next release; the reviewer checks each script exists and was run.
- **Sources:** our design.
- **Baseline:** `[ ]` no such list.
- **Arabic and RTL:** RTL is not on this list, because REL-203 covers it in the browser suite.
