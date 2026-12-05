# 19.17 Large libraries, scan limits and honest caps

**Status:** reachable - `packages/core/src/anki.ts` exists and the import graph reaches it; `packages/core/tests/anki-io.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-101..257. Grounded in the real limits in `packages/core/src/study-session/model.ts` (`maxCards` 100, `maxScan` 50000, `maxDecks` 50, `maxTags` 10, `maxTagLength` 60, `maxDueDays` 365, `maxLapses` 1000) and in `packages/core/src/exam-prep/model.ts` (`maxCards` 4000 and 8000, `maxHorizonDays` 366, `maxPerDay` 500). Every number in this file is either one of those repo values or marked `proposal`. The rule across the file is that a cap is named where it bites, never applied silently.

### PLN-260 A session over a large library, and what the scan limit does

- **Parent / sub-features:** PLN-130, area 19. Children PLN-261 (deck limit), PLN-262 (tag limit).
- **What it does:** Building a session scans a bounded set of cards, and when the scan limit is reached the screen says so instead of quietly sampling.
- **Rules and edge cases:**
  - 1. The scan is bounded by `maxScan` (50000) in `packages/core/src/study-session/model.ts`, and the session builder reports when it stopped at the bound.
  - 2. When the bound is hit, the message states the number of cards scanned and that older or other cards were not considered, in one line.
  - 3. The selected set is still capped by `maxCards` (100), and the two limits are reported separately so a user can tell which one applied.
  - 4. The order of the scan is stated on the builder screen (`proposal`: due date, then deck order) so a user knows what was looked at first.
  - 5. A user can narrow the scan by deck or tag to stay under the bound, and the builder offers that as one action when the bound is hit.
  - 6. Hitting the bound never produces an error page; the session starts with what was scanned and the line explains the rest.
  - 7. The bound is not raised for a paid tier or any account type, and no such branch exists.
  - 8. A test with a fixture library above the bound asserts that the message appears and the session still starts.
- **Data:** no new table; the builder reads the existing card and deck tables.
- **API and events:** `POST /api/sessions` returns the scan state. Events: `session.scan.bounded` (`new`).
- **UI:** builder screen with the scan line.
- **Repo placement:** `maxCards` and `maxScan` in `packages/core/src/study-session/model.ts`.
- **Dependencies:** PLN-130, PLN-211.
- **Acceptance:**
  - [ ] The scan bound is the repo value and is reported when hit.
  - [ ] Scan and card caps are reported separately.
  - [ ] The scan order is stated on the screen.
  - [ ] No account type raises the bound.
- **Test plan:** a fixture above 50000 cards; a test that the session still starts; a test that the two limits report separately.
- **Sources:** `maxScan` and `maxCards` are read from `packages/core/src/study-session/model.ts`.
- **Baseline:** `[x]` the bounds exist in the session model. `[ ]` no reporting and no narrowing action.
- **Arabic and RTL:** The line is written as a sentence in both languages; the scanned number uses the user's numerals.

### PLN-261 More decks than a session may use

- **Parent / sub-features:** PLN-260, PLN-131.
- **What it does:** A session can draw from at most 50 decks, and a user with more is told which decks were left out and can choose instead.
- **Rules and edge cases:**
  - 1. The deck bound is `maxDecks` (50) in `packages/core/src/study-session/model.ts`, and the builder refuses a 51st deck with the number named.
  - 2. When a user has more decks than the bound, the builder offers a deck picker with the due counts beside each deck, and no automatic selection.
  - 3. The picker sorts by due count descending and states the sort, rather than presenting an order as a recommendation.
  - 4. A session built from 50 decks reports how many decks were included and how many were not, in one line.
  - 5. The bound applies per session, so two sessions can cover different decks on the same day.
  - 6. A deck with zero due cards is not counted against the bound until it is selected, and the picker shows it as having nothing due.
  - 7. The bound is not bypassed by tags; a tag that spans more decks than the bound still hits it.
  - 8. A test asserts the 51st deck is refused with the bound in the message.
- **Data:** no new table.
- **API and events:** `POST /api/sessions` with a deck list. Events: `session.decks.bounded` (`new`).
- **UI:** deck picker with due counts.
- **Repo placement:** `maxDecks` in `packages/core/src/study-session/model.ts`, also read by `packages/core/src/anki.ts`.
- **Dependencies:** PLN-260, PLN-130.
- **Acceptance:**
  - [ ] A 51st deck is refused with the bound named.
  - [ ] The picker sorts by due count and says so.
  - [ ] The session reports included and excluded deck counts.
  - [ ] Tags cannot bypass the bound.
- **Test plan:** a 51-deck refusal test; a tag-spanning test; a zero-due deck test.
- **Sources:** `maxDecks` is read from `packages/core/src/study-session/model.ts`.
- **Baseline:** `[x]` the deck bound exists. `[ ]` no picker and no included/excluded line.
- **Arabic and RTL:** The picker mirrors and the due counts sit on the reading side; deck names keep their own direction.

### PLN-262 Tags: ten per session and sixty characters each

- **Parent / sub-features:** PLN-260, PLN-261.
- **What it does:** A session can filter by up to 10 tags of up to 60 characters, and the limits are shown in the tag field before a user hits them.
- **Rules and edge cases:**
  - 1. The tag limits are `maxTags` (10) and `maxTagLength` (60) in `packages/core/src/study-session/model.ts`, and the field shows the remaining count from three tags left.
  - 2. An eleventh tag is refused with the limit named, and the field keeps the text so a user can replace one.
  - 3. A tag longer than 60 characters is refused on the server as well as the client, with the same limit.
  - 4. Tag matching is exact by default, and a prefix match is an explicit choice on the filter, not a hidden behaviour.
  - 5. Arabic tags match with the same normalisation used elsewhere in the app, so a tag typed with a different alef form still matches.
  - 6. A tag that matches no cards shows as matching nothing rather than being dropped from the filter.
  - 7. Tags are counted in characters, and a 60 character Arabic tag is accepted.
  - 8. The filter line states how many tags are applied and how many cards each matched.
- **Data:** no new table.
- **API and events:** `POST /api/sessions` with tags. Events: `session.tags.filtered` (`new`).
- **UI:** tag filter field with the remaining count.
- **Repo placement:** `maxTags` and `maxTagLength` in `packages/core/src/study-session/model.ts`.
- **Dependencies:** PLN-260, PLN-202.
- **Acceptance:**
  - [ ] The eleventh tag is refused with the limit named.
  - [ ] An over-length tag is refused on the server.
  - [ ] Arabic variants match.
  - [ ] Each applied tag shows its match count.
- **Test plan:** an eleven-tag test; a 60 and 61 character test; an Arabic variant test.
- **Sources:** `maxTags` and `maxTagLength` are read from `packages/core/src/study-session/model.ts`; tag behaviour is PLN-202.
- **Baseline:** `[x]` the tag bounds exist. `[ ]` no field count and no per-tag match count.
- **Arabic and RTL:** The field mirrors and the remaining count uses the user's numerals; tags render with their own direction.

### PLN-263 Due ranges and lapse counts at the edges

- **Parent / sub-features:** PLN-260, PLN-190.
- **What it does:** A session can look ahead a bounded number of days and can show cards that have lapsed often, and both bounds are stated where they apply.
- **Rules and edge cases:**
  - 1. The look-ahead bound is `maxDueDays` (365) and the lapse bound is `maxLapses` (1000) in `packages/core/src/study-session/model.ts`.
  - 2. A look-ahead beyond 365 days is refused with the bound named, and the screen offers 365 as the maximum rather than accepting the number and clamping.
  - 3. A card that has lapsed more than 1000 times is still shown, and the lapse count is displayed, so the bound is a display rule and not a silent exclusion.
  - 4. The leech threshold for the doctor is separate: `LEECH_LAPSE_THRESHOLD` 8 in `packages/core/src/doctor.ts`, and the two numbers are not conflated in the interface.
  - 5. A card at exactly the lapse bound is treated the same as one below it, and the boundary is covered by a test.
  - 6. The session line states the look-ahead used and the lapse bound when either is not the default.
  - 7. Neither bound changes a card's schedule, and no card is suspended by reaching a bound.
  - 8. A test asserts that a card above the lapse bound still appears with its count.
- **Data:** no new table.
- **API and events:** `POST /api/sessions`. Events: none new.
- **UI:** session settings with the look-ahead field.
- **Repo placement:** `maxDueDays` and `maxLapses` in `packages/core/src/study-session/model.ts`, read by `select.ts` and `saved-selection.ts`.
- **Dependencies:** PLN-260, PLN-190.
- **Acceptance:**
  - [ ] A look-ahead beyond the bound is refused, not clamped.
  - [ ] A card above the lapse bound still appears with its count.
  - [ ] The leech threshold is not confused with the lapse bound.
  - [ ] Neither bound changes a schedule.
- **Test plan:** a 366-day refusal test; a lapse boundary test at 999, 1000 and 1001; a schedule-unchanged test.
- **Sources:** `maxDueDays` and `maxLapses` are read from `packages/core/src/study-session/model.ts`; the leech threshold is `LEECH_LAPSE_THRESHOLD` in `packages/core/src/doctor.ts`.
- **Baseline:** `[x]` both bounds and the leech threshold exist. `[ ]` no stated interface rule.
- **Arabic and RTL:** The settings field mirrors; the numbers use the user's numerals and the line reads as a sentence.

### PLN-264 A plan over a long horizon, and the 366 day bound

- **Parent / sub-features:** PLN-122, area 19.
- **What it does:** An exam plan can span up to 366 days, and a plan asked to span longer says so and offers the bound rather than producing a thin plan.
- **Rules and edge cases:**
  - 1. The horizon bound is `maxHorizonDays` (366) in `packages/core/src/exam-prep/model.ts`, and an exam date beyond it is refused with the bound named.
  - 2. The card bounds for a plan are `maxCards` 4000 and 8000 in the same file, and the plan screen states which bound applied when it is reached.
  - 3. A plan that reaches the card bound shows the daily load it would need and the load it can carry, as two numbers.
  - 4. The per-day ceiling `maxPerDay` (500) is a hard bound, and a plan needing more is refused rather than scheduled at 500 with a hidden shortfall.
  - 5. A user can shorten the horizon and see the plan rebuilt, and the screen states that the exam date is what changed the plan.
  - 6. No plan is silently truncated to the bound; the shortfall is stated in cards and days.
  - 7. The bounds are the same for every account type, and no branch raises them.
  - 8. A test with a 400 day horizon asserts the refusal and the bound in the message.
- **Data:** no new table.
- **API and events:** `POST /api/exam-plans`. Events: `plan.horizon.refused` (`new`).
- **UI:** exam plan setup with the horizon field and the two-number shortfall line.
- **Repo placement:** `maxHorizonDays`, `maxPerDay` and `maxCards` in `packages/core/src/exam-prep/model.ts` and `packages/core/src/exam-prep/plan.ts`.
- **Dependencies:** PLN-122, PLN-126.
- **Acceptance:**
  - [ ] A horizon beyond 366 days is refused with the bound.
  - [ ] A card-bound plan shows need and capacity as two numbers.
  - [ ] A plan needing more than 500 a day is refused, not truncated.
  - [ ] No account type raises the bounds.
- **Test plan:** a 400-day horizon test; a card-bound test with a fixture; a per-day refusal test.
- **Sources:** `maxHorizonDays`, `maxCards` and `maxPerDay` are read from `packages/core/src/exam-prep/model.ts`.
- **Baseline:** `[x]` the bounds exist. `[ ]` no stated shortfall line and no horizon refusal message.
- **Arabic and RTL:** The shortfall line reads as a sentence in both languages with the two numbers in the order the sentence needs.

### PLN-265 A planner that stays responsive with many blocks

- **Parent / sub-features:** PLN-140, area 19.
- **What it does:** The planner loads a bounded window of blocks and pages the rest, so a heavy week does not freeze the screen.
- **Rules and edge cases:**
  - 1. The planner loads one week at a time and states the range it loaded, rather than loading the whole plan.
  - 2. A day with more blocks than fit shows the first screenful and a count of the rest, with a way to see them all.
  - 3. A month view loads counts per day and no block bodies, and opening a day loads that day.
  - 4. Counts shown in the month view are computed from the same records as the day view, so the two cannot disagree.
  - 5. A slow query shows a loading state with the range named, and a failure offers a retry without losing the current week.
  - 6. The planner never silently drops a block to fit a limit, and a test asserts that the count shown equals the rows returned.
  - 7. Paging is by date range and not by offset, so a new block added during paging does not shift the page.
  - 8. A week with 500 blocks renders within the app's stated interaction budget, and the test records the measured time rather than claiming a target.
- **Data:** no new table.
- **API and events:** `GET /api/planner?from=&to=`. Events: none new.
- **UI:** week view, month view and day view.
- **Repo placement:** `packages/core/src/planner/window.ts` (`new`).
- **Dependencies:** PLN-140, REL-201.
- **Acceptance:**
  - [ ] The planner loads one week at a time and states the range.
  - [ ] Month counts match day rows.
  - [ ] Paging is by date range.
  - [ ] The measured time is recorded, not asserted.
- **Test plan:** a 500-block week test with a measured duration; a count-versus-rows test; a paging-during-write test.
- **Sources:** our design; the performance stance follows REL-201..208, and the planner views are PLN-140..146.
- **Baseline:** `[ ]` no stated window or paging rule.
- **Arabic and RTL:** The week and month views mirror; the loaded range is shown in the user's date format.

### PLN-266 Importing a large file, and the count that says what happened

- **Parent / sub-features:** PLN-171, PLN-260.
- **What it does:** An import of a large file reports what was imported, what was skipped and why, in counts a person can check.
- **Rules and edge cases:**
  - 1. The import reports imported, skipped and failed counts, with the first reason for each failure class rather than a wall of errors.
  - 2. A file larger than the stated bound (`proposal`: 50 MB or 50000 rows) is refused before parsing, with the bound named.
  - 3. A row that fails validation does not stop the import, and the summary names the row numbers in a downloadable list.
  - 4. A duplicate row is skipped with a stated rule (same front and back in the same deck) and counted separately from a failure.
  - 5. The import never partially applies without saying so: the summary states that the import completed or stopped, and at which row.
  - 6. Arabic text in the file is imported with its own direction intact, and a mixed-direction card is shown as it will appear.
  - 7. The summary is kept with the import record so a user can return to it later.
  - 8. A test imports a file with one invalid row and one duplicate and asserts the three counts.
- **Data:** `import_runs` (`new`): id, user_id, file_name, imported, skipped, failed, stopped_at_row, created_at.
- **API and events:** `POST /api/import`. Events: `import.completed`, `import.stopped` (`new`).
- **UI:** import screen and summary with the row list download.
- **Repo placement:** `packages/core/src/import/run.ts` (`new`).
- **Dependencies:** PLN-171, PLN-173.
- **Acceptance:**
  - [ ] The summary gives the three counts and a reason per failure class.
  - [ ] An over-bound file is refused before parsing.
  - [ ] A stopped import states the row it stopped at.
  - [ ] The summary is stored and reachable later.
- **Test plan:** a mixed fixture with an invalid row and a duplicate; an over-bound refusal test; a stopped-import test.
- **Sources:** our design; the import and CSV entries are PLN-171 and PLN-173.
- **Baseline:** `[ ]` no import run record.
- **Arabic and RTL:** The summary mirrors and the row numbers stay left-to-right; the file name keeps its own direction.

### PLN-267 Exporting a large library without losing anything

- **Parent / sub-features:** PLN-172, PLN-266.
- **What it does:** A full export of a large library is complete, states its format and count, and can be regenerated.
- **Rules and edge cases:**
  - 1. The export includes decks, cards, scheduling state, notes and tags, and the manifest states the count of each.
  - 2. The export runs as a job for a large library and the user is told when it is ready, with the file size stated.
  - 3. The file is generated in one format for the app's own restore and one plain text format, and the manifest says which is which.
  - 4. A library above the stated bound (`proposal`: 100000 cards) is exported in parts, with each part's range stated, rather than failing.
  - 5. The export never truncates a field, and a test compares the exported card count with the database count.
  - 6. The export file is available for a stated period (`proposal`: 7 days) and then deleted, and the deletion is stated on the download page.
  - 7. A failed export leaves no partial file offered for download, and the user is told it failed.
  - 8. The export does not include reflection text or journal entries; those are exported by PLN-257 separately, and the manifest says so.
- **Data:** `export_jobs` (`new`): id, user_id, kind, state, parts, byte_size, expires_at.
- **API and events:** `POST /api/export`, `GET /api/export/:id`. Events: `export.ready`, `export.failed` (`new`).
- **UI:** export screen with the manifest and the download list.
- **Repo placement:** `packages/core/src/export/job.ts` (`new`).
- **Dependencies:** PLN-172, PLN-257.
- **Acceptance:**
  - [ ] The manifest states the count of each exported kind.
  - [ ] A large library exports in parts with ranges stated.
  - [ ] A failed export offers no partial file.
  - [ ] The manifest says reflection text is exported separately.
- **Test plan:** a count-comparison test against the database; a parts test above the bound; a failure-path test.
- **Sources:** our design; export and restore are PLN-172, and the reflection export is PLN-257.
- **Baseline:** `[ ]` no export job record.
- **Arabic and RTL:** The manifest and the download page mirror; file names and counts are shown with the counts in the user's numerals.
