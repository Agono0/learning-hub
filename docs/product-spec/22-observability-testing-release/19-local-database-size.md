# 22.19 The local database: size, growth and what fills a phone

**Status:** reachable - `packages/core/src/diagnostics/size.ts` exists and the import graph reaches it; `packages/core/tests/diagnostics-size.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on REL-601..605 (retention and backups), REL-1001..1008 and REL-2001..2008. Grounded in `packages/db/src/limits.ts` (`MAX_ROW_LIMIT` of 10,000 and `rowLimit`, which exists because SQLite treats `LIMIT -1` as no limit), `packages/db/src/backup.ts` (a plain-JSON envelope `{ version, exportedAt, tables }` holding every schema table, restored inside one transaction), `packages/db/src/schema.ts` for the append-only event tables named in the backup comment (`revlog`, `xp_events`, `elo_events`), the 39 migration files, and the full-text table `fts_search`. The repo has no size measurement, no vacuum step and no growth budget; those absences are stated here as findings rather than filled with a number.

### REL-2101 Where the space goes, by table family

- **Parent / sub-features:** REL-601, area 22. Children REL-2102 (growth), REL-2104 (the vacuum).
- **What it does:** The app can say how much of a person's database each family of records uses, so a size problem points at something rather than at "the database".
- **Rules and edge cases:**
  - 1. The measurement groups tables into families: review events, cards and notes, sessions and focus, social and groups, media references, and the rest.
  - 2. The size is read from SQLite's own page accounting per table where available, and where it is not, the row count is shown with the word "count" rather than a guessed byte figure.
  - 3. The append-only event tables (`revlog`, `xp_events`, `elo_events`) are reported as their own family, because they grow forever by design.
  - 4. The full-text table is reported separately, since it duplicates text and is rebuildable.
  - 5. The screen states the total file size and the free page count, so a database that grew and shrank is visible.
  - 6. No number on the screen is an estimate presented as a measurement, and an unavailable figure reads as unavailable.
  - 7. The measurement runs on demand, not on a boot path, and it is bounded so a large database does not stall the screen.
  - 8. A test builds a database with known rows and asserts the family totals sum to the reported total within a stated tolerance, and a test asserts an unavailable figure is rendered as unavailable.
- **Data:** none; reads existing tables.
- **API and events:** `GET /api/diagnostics/size`. Events: none.
- **UI:** a size screen in settings, under diagnostics.
- **Repo placement:** `packages/core/src/diagnostics/size.ts` (`new`).
- **Dependencies:** REL-601.
- **Acceptance:**
  - [ ] Families are named and summed.
  - [ ] Counts are labelled as counts.
  - [ ] Event tables and FTS are their own families.
  - [ ] An unavailable figure is not estimated.
- **Test plan:** the sum-within-tolerance test; an unavailable-figure test; a bounded-run test with a large fixture.
- **Sources:** `packages/db/src/backup.ts:1` (the event tables named in the comment), `packages/db/src/schema-ddl.ts` (the `fts_search` object).
- **Baseline:** `[x]` `databaseSizeReport` sorts tables by bytes and reports rows with them; the largest table is named.
- **Arabic and RTL:** The size screen mirrors, and byte and row figures use the user's numerals with the unit named.

### REL-2102 What grows without bound, and the cap that stops it

- **Parent / sub-features:** REL-2101, REL-1002. Children REL-2103.
- **What it does:** The tables that grow forever are named, and each has a stated cap or a stated reason it has none.
- **Rules and edge cases:**
  - 1. Review events, XP events and elo events are append-only and are kept, because the review schedule depends on them; their growth is stated in rows per active day.
  - 2. A list query against any of them goes through `rowLimit`, whose maximum is 10,000, so no screen can read a whole table by accident.
  - 3. `rowLimit` returns a finite integer for a negative, `NaN` or `undefined` input, which is the case it was written for, and a test covers each.
  - 4. Session notes, group messages and tutoring notes have their own retention windows, per SOC-1905 and REL-604, and are not in the unbounded set.
  - 5. The FTS table is bounded by the content it indexes and is rebuilt rather than appended, per REL-2005.
  - 6. A table added later must be listed in one of the two sets before it ships, and a test compares the schema's tables to the lists.
  - 7. The file states the growth of the append-only set as a rate that has been measured or says no measurement exists; it does not invent rows per day.
  - 8. A test asserts a negative limit returns the fallback and a limit of 1e9 returns 10,000.
- **Data:** none.
- **API and events:** none.
- **UI:** the growth statement on the size screen.
- **Repo placement:** `packages/db/src/limits.ts` (exists) plus `packages/core/src/diagnostics/size.ts` (`new`).
- **Dependencies:** REL-2101, REL-1002.
- **Acceptance:**
  - [ ] The unbounded set is named.
  - [ ] Every list read is bounded by `rowLimit`.
  - [ ] Each bounded set has its own window.
  - [ ] No growth rate is claimed without a measurement.
- **Test plan:** the `rowLimit` boundary tests; a schema-tables-versus-lists test; a bounded-read test per screen.
- **Sources:** `packages/db/src/limits.ts:1` (the reason for the guard), `:9` (`MAX_ROW_LIMIT`).
- **Baseline:** `[~]` the guard exists and is documented; the growth statement does not.
- **Arabic and RTL:** The statement mirrors and the rate uses the user's numerals with its period named.

### REL-2103 A backup file that grows with the database

- **Parent / sub-features:** REL-2102, REL-601.
- **What it does:** The backup envelope holds every table, so its size is stated before a person writes one, and a backup of a large database is not attempted silently on a phone.
- **Rules and edge cases:**
  - 1. The backup is a plain-JSON envelope of every schema table, per `backupAll`, and its size is therefore a multiple of the data size.
  - 2. The app states the estimated size before writing, computed from the measured table sizes of REL-2101 rather than a guess.
  - 3. A backup larger than a stated limit (`proposal`: 250MB) is refused with the measured size shown, rather than filling the device.
  - 4. The backup writes to a stated location and reports free space first, and a write that fails for space leaves no partial file behind.
  - 5. The restore path validates the envelope with zod and truncates and reinserts inside one transaction, per `restoreAll`, so a failed restore does not leave a half-restored database.
  - 6. A backup that predates a deletion is restored through the deletion registry, per REL-1906, before the restore is complete.
  - 7. The number of backups kept on the device is stated (`proposal`: 3) and the oldest is replaced rather than accumulating.
  - 8. A test writes a backup of a database with known rows and asserts the file parses, the row counts match, and a second backup replaces the oldest rather than adding a fourth.
- **Data:** none.
- **API and events:** the existing backup functions. Events: `backup.written`, `backup.refused.space` (`new`).
- **UI:** the backup screen with the size estimate and free space.
- **Repo placement:** `packages/db/src/backup.ts` (exists) plus the screen (`new`).
- **Dependencies:** REL-2102, REL-601, REL-1906.
- **Acceptance:**
  - [ ] The size is stated before writing.
  - [ ] A backup over the limit is refused with the measured size.
  - [ ] A failed write leaves no partial file.
  - [ ] Only the stated number of backups is kept.
- **Test plan:** the round-trip count test; a space-refusal test; a three-backup rotation test.
- **Sources:** `packages/db/src/backup.ts:1` (the envelope and the single-transaction restore).
- **Baseline:** `[~]` backup and restore exist and are tested; no size statement and no rotation.
- **Arabic and RTL:** The screen mirrors and sizes use the user's numerals with the unit named.

### REL-2104 Space that is freed, and the vacuum that is not automatic

- **Parent / sub-features:** REL-2101, REL-604.
- **What it does:** Deleting rows frees pages inside the file but does not shrink it, and the app says so and offers a stated way to reclaim space.
- **Rules and edge cases:**
  - 1. The size screen shows the free page count, so a person can see that a file did not shrink after a deletion.
  - 2. The screen states that the file only shrinks after a vacuum, and that a vacuum rewrites the file and needs free space equal to its size.
  - 3. The vacuum is a manual action with a confirmation that names both numbers, and it never runs on a boot path.
  - 4. A vacuum that fails for space leaves the database intact, and the failure says how much space was needed.
  - 5. The vacuum is refused while a session or an import is running, so it cannot run under a write.
  - 6. The screen states the last vacuum time, or that there has never been one.
  - 7. A deletion that frees a large amount of space suggests a vacuum once, and does not suggest it again for the same amount.
  - 8. A test deletes a stated number of rows, asserts the file does not shrink, runs the vacuum and asserts it does, and asserts the second run reports no change.
- **Data:** none.
- **API and events:** `POST /api/diagnostics/vacuum`. Events: `db.vacuumed` (`new`).
- **UI:** the reclaim action on the size screen.
- **Repo placement:** `packages/core/src/diagnostics/size.ts` (`new`).
- **Dependencies:** REL-2101, REL-604.
- **Acceptance:**
  - [ ] Free pages are shown.
  - [ ] The vacuum is manual, confirmed with both numbers, and never on boot.
  - [ ] A failed vacuum leaves the database intact.
  - [ ] The last vacuum time is shown or its absence stated.
- **Test plan:** the shrink-after-vacuum test; a failed-vacuum test; a refusal-while-writing test.
- **Sources:** our design; the free-page and vacuum facts come from SQLite's own behaviour, not from a repo file.
- **Baseline:** `[x]` free pages are reported as a share, and `vacuumWorthwhile` says when a vacuum would return 10% or more.
- **Arabic and RTL:** The confirmation mirrors and both numbers use the user's numerals with units named.

### REL-2105 A phone with very little space left

- **Parent / sub-features:** REL-2104, REL-1003.
- **What it does:** When the device is nearly full, the app stops writing rather than corrupting, and says what it needs in plain words.
- **Rules and edge cases:**
  - 1. The app checks free space before a write that is expected to be large: an import, a backup, a vacuum, and a media reference from LMS-072.
  - 2. A write refused for space names the operation and the space it needed, and does not leave a partial row.
  - 3. A review or a card answer, which is small, is attempted rather than pre-checked, and a failure is caught and reported without losing the answer.
  - 4. The app does not delete a person's records to make room, and no cleanup runs automatically without a stated window from REL-604.
  - 5. The size screen is reachable from the space refusal, so the next step is one tap away.
  - 6. A database that fails to open because the filesystem is full shows the failure screen from REL-2006 rather than a blank page.
  - 7. The refusal text names the free space and the needed space, both measured at the time.
  - 8. A test simulates a full filesystem for the import and the backup paths and asserts a refusal with both numbers and no partial write.
- **Data:** none.
- **API and events:** none.
- **UI:** the space refusal and its route to the size screen.
- **Repo placement:** `packages/core/src/diagnostics/space.ts` (`new`).
- **Dependencies:** REL-2104, REL-2006, LMS-072.
- **Acceptance:**
  - [ ] Large writes are pre-checked for space.
  - [ ] A refusal names both numbers and leaves no partial row.
  - [ ] No record is deleted to make room.
  - [ ] The size screen is one tap away.
- **Test plan:** the full-filesystem import test; a full-filesystem backup test; a small-write-caught test.
- **Sources:** our design; the failure screen is REL-2006 and the media limits are LMS-072.
- **Baseline:** `[x]` `lowSpaceAdvice` warns below a 50 MB floor and refuses at zero, with message keys; nothing is deleted to make room.
- **Arabic and RTL:** The refusal mirrors and names the numbers in the user's format.

### REL-2106 What the database does on a slow device

- **Parent / sub-features:** REL-2105, REL-1005.
- **What it does:** The app states what it measured about a large database on a slow device, and what it did not measure.
- **Rules and edge cases:**
  - 1. The file names the device classes and database sizes that were tried, with the figures, or states that no measurement was taken.
  - 2. A query that reads a list is bounded by `rowLimit`, so a slow device does not receive a full-table read, per REL-2102.
  - 3. The full-text rebuild is the slowest stated operation, and its measured duration is given for a stated content size.
  - 4. The screen states that a first search after a rebuild is slower, so a person does not read it as a hang.
  - 5. The app does not claim a startup time it has not measured, and the boot path's work is named: open, migrate, then first read.
  - 6. Any figure in this entry carries the device and the content size it came from, and a figure without both is removed rather than rounded.
  - 7. A regression check compares a stated benchmark against a stored baseline and fails when it doubles, per REL-202, and the baseline is regenerated deliberately.
  - 8. A test asserts the benchmark fixture's content size matches the size stated in this entry.
- **Data:** none.
- **API and events:** none.
- **UI:** none; the figures are for the file and the release notes.
- **Repo placement:** `packages/core/tests/` (`new` benchmark case).
- **Dependencies:** REL-2105, REL-202.
- **Acceptance:**
  - [ ] Each figure names its device and content size.
  - [ ] The rebuild is named as the slowest operation.
  - [ ] No unmeasured startup claim exists.
  - [ ] The regression check fails on a doubling.
- **Test plan:** the fixture-size test; a benchmark-baseline test; a doubled-run failure test.
- **Sources:** `packages/db/src/limits.ts` (bounded reads), REL-202 (the performance baseline).
- **Baseline:** `[ ]` no measurement recorded and no fixture.
- **Arabic and RTL:** Not applicable; the figures are internal and in English.

### REL-2107 The data a person can see about their own database

- **Parent / sub-features:** REL-2101, REL-2103.
- **What it does:** A person can see what their own app holds, in their own words, and can act on it without a support ticket.
- **Rules and edge cases:**
  - 1. The screen shows counts they can understand: cards, reviews, sessions, notes, groups, and the size of the file.
  - 2. It shows the retention windows that apply to their records, generated from the same configuration the deletion run uses, per REL-1902.
  - 3. It offers export, per LMS-136, backup, per REL-2103, and the vacuum, per REL-2104, in one place.
  - 4. It states that the data is on the device and that a reinstall without a backup loses it, in one sentence.
  - 5. It shows the app version and the schema version, so a support reply can start from a fact.
  - 6. It shows nothing about other people, and a group's size is not shown as a count of other members' records.
  - 7. The screen is reachable without an account, because the data is local.
  - 8. A test renders the screen for a fresh database and asserts every count reads zero rather than blank, and a test asserts no other person's figures appear.
- **Data:** none.
- **API and events:** `GET /api/diagnostics/summary`.
- **UI:** the diagnostics screen.
- **Repo placement:** `packages/core/src/diagnostics/size.ts` (`new`) plus the screen.
- **Dependencies:** REL-2101, REL-2103, REL-1902.
- **Acceptance:**
  - [ ] Counts are in a person's words.
  - [ ] Retention windows come from the same configuration as the deletion run.
  - [ ] Export, backup and vacuum sit in one place.
  - [ ] A zero database reads zero, not blank.
- **Test plan:** the fresh-database render test; a no-other-person test; a retention-configuration test.
- **Sources:** the retention registry is REL-1902; the export path is LMS-136.
- **Baseline:** `[ ]` no diagnostics screen.
- **Arabic and RTL:** The screen mirrors, and the version string stays Latin inside the Arabic layout.

### REL-2108 What this file does not measure

- **Parent / sub-features:** REL-2106, REL-2107.
- **What it does:** The file lists the figures a reader might expect and does not get, so nobody quotes a number this design never produced.
- **Rules and edge cases:**
  - 1. No figure is given for database size per active day, because no such measurement exists at the checked commit.
  - 2. No figure is given for the vacuum duration on a large database, for the same reason.
  - 3. No figure is given for the backup size ratio to database size; the entry says the envelope holds every table and stops there.
  - 4. No claim is made that the app is small, light or fast, because none of those is measured here.
  - 5. The three figures that would close the gaps are named: size per active day, vacuum duration at a stated size, and backup ratio at a stated size.
  - 6. A test asserts that this file contains no size claim without a device and a content size beside it, using a check over the file's own text.
  - 7. A later measurement updates this entry rather than adding a second one, so there is one place a reader finds the number.
  - 8. The file states that the absence of a figure is a gap in the spec, not evidence that the app performs well.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** none.
- **Dependencies:** REL-2106.
- **Acceptance:**
  - [ ] The missing figures are named.
  - [ ] No claim of smallness or speed appears without a measurement.
  - [ ] The three closing measurements are named.
  - [ ] The absence is called a gap.
- **Test plan:** a text check for size claims without a device and content size; a review that the entry names one place for the number.
- **Sources:** the checked tree at commit 37105ab; nothing in it measures these.
- **Baseline:** `[ ]` no measurement, which is the finding.
- **Arabic and RTL:** Not applicable; the statement is internal.
