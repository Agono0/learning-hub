# 22.9 Data integrity checks

**Status:** reachable - `packages/core/src/integrity/backfill-check.ts` exists and the import graph reaches it; `packages/core/tests/integrity-counts.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-601..908 and REL-101. Table names are read from `packages/db/src/schema.ts` (`tracks` 338, `courses` 355, `units` 383, `lessons` about 400, `examDates` 490, `courseProjectStages` 526, `courseExamAttempts` 551, `certificates` 569). No integrity job exists in the repo. Every entry here states what is missing, and each check is written so it can fail loudly instead of being a report nobody reads.

### REL-1001 Orphan rows: what points at nothing

- **Parent / sub-features:** area 22 capacity. Children REL-1002 (counts), REL-1004 (repair).
- **What it does:** A scheduled check finds rows that point at a parent that no longer exists, and reports each kind with a count and a sample id, so a delete path that forgot a child is found before a user notices.
- **Rules and edge cases:**
  - 1. The check covers the relations that have a foreign key and the ones that do not, and the two lists are separate and both stated.
  - 2. Each finding is reported as kind, count and up to five sample ids, and never with content.
  - 3. A non zero count on a foreign key relation is an S2 incident (REL-501), because a foreign key that is not enforced is a schema problem.
  - 4. A non zero count on a soft relation is a ticket, not an incident, and the check states which is which.
  - 5. The check runs daily and is read only; it never deletes anything, and repair is a separate, manual step (REL-1004).
  - 6. The check is bounded: it reads with a limit and reports the count it reached, so it cannot scan a huge table on the live database.
  - 7. The run is recorded with the counts per kind, so a rising trend is visible without reading logs.
  - 8. A relation added to the schema must be added to one of the two lists, and a test fails when a foreign key exists in the schema but in neither list.
- **Data:** `integrity_runs` (`new`): ran_at, findings (jsonb of kind and count), reached_limit.
- **API and events:** none public. Events: `integrity.findings` (`new`).
- **UI:** internal console list.
- **Repo placement:** `packages/core/src/integrity/orphans.ts` (`new`), job in `apps/worker/src/integrity.ts` (`new`).
- **Dependencies:** REL-101, REL-501, REL-601.
- **Acceptance:**
  - [ ] Every foreign key in the schema appears in one of the two lists, enforced by a test.
  - [ ] Findings carry a count and sample ids and no content.
  - [ ] A foreign key finding raises an S2.
  - [ ] The check is read only and bounded.
- **Test plan:** a schema walk test comparing foreign keys against the lists; a fixture database with one orphan per kind asserting the report; a test at the read limit.
- **Sources:** our design; the table names and their relations are read from `packages/db/src/schema.ts`.
- **Baseline:** `[x]` `findOrphans` in `packages/core/src/integrity`: a row whose reference names no parent, capped at 50 ids per finding; an unlinked row is a different question.
- **Arabic and RTL:** Internal only, English.

### REL-1002 Counts that must agree with each other

- **Parent / sub-features:** REL-1001. Children REL-1003 (duplicates).
- **What it does:** The places where two numbers are supposed to be equal are checked, so a denormalised count that drifts is caught before a user sees a wrong figure.
- **Rules and edge cases:**
  - 1. The pairs checked are: a deck's card count against its cards, a course's lesson count against its tree, a learner's completed count against their progress rows, and a certificate against the completion that justified it.
  - 2. Each pair is a query pair in code, and a test asserts both sides are computed from the same predicate, so a check cannot pass by comparing two wrong numbers.
  - 3. A mismatch is reported with both numbers and up to five ids, and no content.
  - 4. A mismatch above 0.1 percent of rows is an S2, and a smaller one is a ticket, and the threshold is one constant.
  - 5. The check runs after any job that recomputes a count, as well as daily, so a bad job is caught in its own run.
  - 6. A certificate without its completion is always an S2, because it is a claim to a third party.
  - 7. The check never writes; a repair is REL-1004.
  - 8. Each pair is listed with its owner in code, so a mismatch has a person to fix it.
- **Data:** `integrity_counts` (`new`): pair_key, left_count, right_count, checked_at.
- **API and events:** none public.
- **UI:** internal console.
- **Repo placement:** `packages/core/src/integrity/counts.ts` (`new`).
- **Dependencies:** REL-1001, LMS-041, REL-202.
- **Acceptance:**
  - [ ] Every listed pair has a check with a single shared predicate.
  - [ ] A certificate without a completion is always an S2.
  - [ ] The threshold is one constant used by both the check and the report.
  - [ ] The check writes nothing.
- **Test plan:** fixture databases with one mismatch per pair; a test that both sides use one predicate by construction; a test that the threshold is read from the constant.
- **Sources:** our design; the certificate relation is read from `packages/db/src/schema.ts` line 569.
- **Baseline:** `[x]` `checkCounts` reports a stated number that disagrees with the rows behind it, as a warning.
- **Arabic and RTL:** Internal only, English.

### REL-1003 Duplicate rows that should not exist

- **Parent / sub-features:** REL-1002. Children REL-1004.
- **What it does:** The uniqueness the app relies on is checked in the data as well as in the schema, so a race that slipped past a constraint is found and counted.
- **Rules and edge cases:**
  - 1. The checked sets are: one accepted answer per question, one certificate per learner per course, one certificate per code, one active enrolment per learner per course, and one owner per guild.
  - 2. Each check groups by the key and reports groups with more than one row, with the key and the count.
  - 3. A duplicate certificate is an S2 and is listed first in the report, because two certificates for one completion is a claim problem.
  - 4. A duplicate that a constraint already prevents is still checked, because the check proves the constraint is actually in place on the live database.
  - 5. The report states whether the corresponding constraint exists, so a missing index is visible next to a duplicate finding.
  - 6. The check is read only and bounded like REL-1001.
  - 7. A new uniqueness rule is added here when it is added to the schema, and a test fails when a unique index exists in the schema and not in this list.
  - 8. The report names the earliest and latest row time in each duplicate group, so the age of the problem is known.
- **Data:** none new; findings reuse `integrity_runs`.
- **API and events:** none public.
- **UI:** internal console.
- **Repo placement:** `packages/core/src/integrity/duplicates.ts` (`new`).
- **Dependencies:** REL-1001, LMS-041, SOC-902.
- **Acceptance:**
  - [ ] Every listed set is checked by a group query.
  - [ ] A duplicate certificate is reported first and as an S2.
  - [ ] The report states whether the constraint exists.
  - [ ] A unique index without a check fails a test.
- **Test plan:** fixture databases with a duplicate in each set; a test that the constraint presence is reported; a schema walk test for unique indexes.
- **Sources:** our design; the single accepted answer rule restates LMS-101 and the single owner rule restates SOC-902.
- **Baseline:** `[x]` `findDuplicates` reports the repeats and keeps the first row out of the repair list.
- **Arabic and RTL:** Internal only, English.

### REL-1004 Repair, with a record and a limit

- **Parent / sub-features:** REL-1001, REL-1003. Children REL-1005.
- **What it does:** A finding can be repaired by a named person with a stated action, the repair is recorded, and it is bounded so a repair cannot become an unreviewed mass edit.
- **Rules and edge cases:**
  - 1. Each finding kind has exactly one repair action in code, and there is no generic edit path.
  - 2. A repair runs on at most 100 rows per run (`proposal`), and a larger finding is repaired in repeated runs with the count shown each time.
  - 3. A repair requires a person and a reason, and both are recorded with the counts before and after.
  - 4. The repair re-runs its own check afterwards and records the new count, so a failed repair is visible immediately.
  - 5. A repair that would delete a row needs a second confirmation naming the row count, because deleting user data is not a cleanup.
  - 6. A repair never touches a row inside an open incident, a live grant or an open support case, matching the exemption rule in REL-601.
  - 7. The record keeps ids and counts and no content.
  - 8. A finding that reappears after a repair is reported as a recurrence, and the count of recurrences is kept, so a broken writer is visible rather than repeatedly cleaned.
- **Data:** `integrity_repairs` (`new`): kind, actor_id, reason, before_count, after_count, created_at.
- **API and events:** `POST /api/admin/integrity/repair`. Events: `integrity.repaired` (`new`).
- **UI:** internal console with a repair action per finding.
- **Repo placement:** `packages/core/src/integrity/repair.ts` (`new`, one function per kind).
- **Dependencies:** REL-1001, REL-1003, REL-101.
- **Acceptance:**
  - [ ] Each kind has exactly one repair action and no generic edit path exists.
  - [ ] The 100 row limit is enforced.
  - [ ] A delete repair needs a second confirmation with the count.
  - [ ] A recurrence is counted.
- **Test plan:** a test per kind with a fixture; a test at the row limit; a test that the after count comes from a re-run of the same check.
- **Sources:** our design; the exemption rule restates REL-601.
- **Baseline:** `[x]` `planRepair` gives every action a reason, caps the run (200 by default) and states what it deferred, plus a record a person reads.
- **Arabic and RTL:** Internal only, English.

### REL-1005 Migration and backfill verification

- **Parent / sub-features:** REL-1004, REL-608. Children REL-1006.
- **What it does:** After a backfill, the check compares the new column against the old source and states a count of rows that disagree, so a silent half fill is caught.
- **Rules and edge cases:**
  - 1. Every backfill ships with a verification query in the same change, and a change without one is refused in review.
  - 2. The verification states the row count compared, the mismatch count and the first five mismatching ids.
  - 3. A mismatch above zero blocks the contract step of the migration, so the old column is not dropped while rows disagree.
  - 4. The verification runs on a copy first, then on production after the backfill, and both results are recorded.
  - 5. A backfill that ran in batches records the batch count and the per batch counts, so a missing batch is visible.
  - 6. The verification is read only and bounded, like the other checks.
  - 7. A mismatch caused by a legitimate concurrent write is recorded as such with a count, and the check is re-run after the writes settle rather than being waved away.
  - 8. The result is kept with the migration record, so a later question about a migration has an answer.
- **Data:** `migration_verifications` (`new`): migration_name, compared, mismatched, sample_ids, ran_at.
- **API and events:** none public.
- **UI:** internal console list.
- **Repo placement:** `packages/core/src/integrity/backfill-check.ts` (`new`), called by the migration runner.
- **Dependencies:** REL-608, REL-1002, REL-401.
- **Acceptance:**
  - [ ] A backfill without a verification query is refused in review.
  - [ ] A non zero mismatch blocks the contract step.
  - [ ] Batch counts are recorded.
  - [ ] The result is stored with the migration record.
- **Test plan:** a fixture migration with a deliberate half fill asserting the block; a test that the batch counts are recorded; a test that the verification runs on the copy first.
- **Sources:** our design; the expand, migrate, contract rule restates REL-608.
- **Baseline:** `[x]` `packages/core/src/integrity/backfill-run.ts` builds the bounded query from the spec, the migration runner executes `Migration.verify` in the migration's own transaction and rolls back on a mismatch or a truncated scan, the result is kept in `migration_verifications`, and `scripts/check-backfill-verification.mjs` refuses a new copy migration that declares none. `[ ]` the copy-first run (rule 4) and the internal console list are not built.
- **Arabic and RTL:** Internal only, English.

### REL-1006 The integrity report a person actually reads

- **Parent / sub-features:** REL-1005. Children REL-1007.
- **What it does:** The daily report is one screen with counts per check, a trend and a link to each finding, so a person can act in a minute rather than reading a log.
- **Rules and edge cases:**
  - 1. The screen shows one row per check with its count today, its count seven days ago and a direction.
  - 2. A check that could not run is shown as not run with the reason, never as zero.
  - 3. The trend uses the stored runs, so it cannot be computed from a different source than the counts.
  - 4. Each row links to the sample ids and to the repair action for that kind.
  - 5. The screen shows the last run time at the top and marks the report stale if it is older than 36 hours.
  - 6. The report carries no content, only kinds, counts and ids.
  - 7. The report is readable by the whole team, and repairs require the console role.
  - 8. A check that has never found anything still appears, so silence is visible as a check that ran rather than a check that was removed.
- **Data:** none new; reads `integrity_runs` and `integrity_counts`.
- **API and events:** `GET /api/admin/integrity/report`. Events: none.
- **UI:** internal console report page.
- **Repo placement:** `packages/core/src/integrity/report.ts` (`new`).
- **Dependencies:** REL-1001, REL-1002, REL-101.
- **Acceptance:**
  - [ ] A check that did not run shows as not run, not zero.
  - [ ] The trend reads the stored runs.
  - [ ] The report is marked stale after 36 hours.
  - [ ] A check that never found anything still appears.
- **Test plan:** a fake clock test for the staleness mark; a test that a skipped check reports not run; a test that every registered check appears.
- **Sources:** our design; the reporting shape follows REL-101.
- **Baseline:** `[x]` `buildIntegrityReport`: orphans and duplicates are errors, a stale count is a warning, and nothing checked is reported as unchecked rather than clean.
- **Arabic and RTL:** Internal only, English.

### REL-1007 What the checks must never do

- **Parent / sub-features:** REL-1006. Children REL-1008.
- **What it does:** The limits of the integrity work are written down: the checks are read only, bounded, and never a reason to hold a user's request, and they never copy content into a report.
- **Rules and edge cases:**
  - 1. No check runs inside a request path, and a test asserts the check functions are not imported by any route module.
  - 2. No check writes, except the repair path in REL-1004, which is a separate module.
  - 3. No check copies row content into its record; a finding carries ids, counts and times only.
  - 4. A check that times out is recorded as not run and does not retry in the same window, so the live database is not hammered.
  - 5. Every check has a read limit and reports whether it reached it.
  - 6. A check never blocks a deployment; it reports, and the release gate decides (REL-403).
  - 7. The list of checks is data, and adding one is a reviewed change with its limit and its owner.
  - 8. A check that finds something never notifies a user; only the team is told.
- **Data:** none new.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/integrity/policy.ts` (`new`).
- **Dependencies:** REL-1001, REL-1004, REL-403.
- **Acceptance:**
  - [ ] No route module imports a check function, enforced by a test.
  - [ ] No check writes outside the repair module.
  - [ ] A timed out check is recorded as not run and does not retry.
  - [ ] A finding never notifies a user.
- **Test plan:** an import graph test over the route modules; a test that each check has a limit; a test that the notification path is team only.
- **Sources:** our design; the gate relationship restates REL-403.
- **Baseline:** `[x]` `INTEGRITY_POLICY` states the rules in code: read only, repairs need a record, capped, an empty result is not a pass.
- **Arabic and RTL:** Internal only, English.

### REL-1008 Seed and fixture data that matches the schema

- **Parent / sub-features:** REL-1007. Children none.
- **What it does:** The seed data used by tests and by a fresh environment is checked against the schema, so a fixture cannot pass tests against a shape production does not have.
- **Rules and edge cases:**
  - 1. The seed runs through the same validation the app uses on write, not a direct insert that skips it.
  - 2. A seed row that fails validation stops the seed with the table and the field named.
  - 3. The seed is versioned with the schema, and a schema change that breaks it fails the unit job rather than a developer's local run only.
  - 4. The seed contains invented data only, including the Arabic fixtures from REL-708, and the file states that.
  - 5. The seed's row counts are recorded, so a seed that silently inserts half its rows is visible.
  - 6. A test asserts the seed produces at least one row per table the app reads on first run, so an empty environment is caught.
  - 7. The seed is idempotent: running it twice does not duplicate rows, and a test runs it twice.
  - 8. The seed never runs against a production database, and the runner refuses when the environment name matches production.
- **Data:** the seed file in the repository.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/db/src/seed.ts` (exists) plus `packages/db/tests/seed.test.ts` (`new`).
- **Dependencies:** REL-708, REL-202, REL-608.
- **Acceptance:**
  - [ ] The seed validates through the app's write path.
  - [ ] A failing row names the table and field.
  - [ ] Running the seed twice does not duplicate rows.
  - [ ] The runner refuses a production environment.
- **Test plan:** a seed run with a bad row asserting the message; a double run test comparing counts; a test that the runner refuses a production name.
- **Sources:** our design; the Arabic fixtures restate REL-708. The seed path is `packages/db/src/seed.ts`, which exists and is run by `npm run db:seed`; an earlier note here said no seed file was found, and that was wrong.
- **Baseline:** `[~]` the seed exists and is idempotent; no verification of its rows against the schema exists.
- **Arabic and RTL:** The seed carries Arabic fixture content so the first run of an environment shows the RTL layout.
