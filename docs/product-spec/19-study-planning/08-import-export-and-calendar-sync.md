# 19.8 Import, export and calendar sync

**Status:** reachable - `packages/core/src/export/csv.ts` exists and the import graph reaches it; `packages/core/tests/notes-csv-roundtrip.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Builds on PLN-101..167 and CAL-001..006. No calendar provider is connected in the repo today; the sync entries below describe what the app must do and mark plainly which parts have no code behind them. Time zone rules follow CAL-004.

### PLN-170 Export the plan as a calendar file

- **Parent / sub-features:** area 19 planning. Children PLN-171 (import), PLN-173 (CSV).
- **What it does:** The user can download the plan as one iCalendar file, with blocks, exam dates and deadlines as events, so the plan can sit in a calendar the app does not talk to.
- **Rules and edge cases:**
  - 1. The file is built on the server from the same query the week view reads, so the export cannot disagree with the screen.
  - 2. Each block is one event with a stable identifier derived from the block id, so re-importing an updated file replaces rather than duplicates.
  - 3. Times are written in UTC with a display time zone property, and an all day item is written as a date, not a midnight instant.
  - 4. The export is capped at 5000 events (`proposal`) and says so when the plan exceeds it, offering a date range instead.
  - 5. Session records, card answers and notes are never in the file; only the plan shape is.
  - 6. Titles are plain text and are escaped per the format, so a comma or a newline in a title cannot break the file.
  - 7. The file is generated on demand and not stored, and the download is one request.
  - 8. The exam-day checklist from PLN-160 is not exported as events; only the sitting is.
- **Data:** none new.
- **API and events:** `GET /api/planner/export.ics?zone=&from=&to=&preview=1`. Events: none.
- **UI:** the export card on `/planner`, which previews the counts and the range before offering the file; not in planner settings.
- **Repo placement:** `packages/core/src/planner/ics.ts` (`new`, pure builder and parser with tests); `apps/web/src/server/handlers/planner/export.ics/route.ts` and `apps/web/src/components/planner/PlanExportCard.tsx` (`new`).
- **Dependencies:** PLN-110, CAL-004, REL-202.
- **Acceptance:**
  - [~] The file parses in two independent calendar clients. It parses with this repo's own `parsePlanIcs`; no outside client is installed here, so the two-client check is unrun.
  - [~] Re-importing an updated file replaces the events instead of duplicating them. The uid is stable across rebuilds (`planItemUid`); what a second client does with it is not observable here.
  - [x] A title with a comma or newline survives a round trip.
  - [x] Over the cap the user is offered a range and told why.
- **Test plan:** unit tests for the builder, including escaping and the all day case; a parse check against a fixture client library in the test suite; a test that the cap message appears.
- **Sources:** our design; the format rules are restated from the published iCalendar specification, which is not fetched here and is marked unverified against a current copy.
- **Baseline:** `[~]` built: `buildPlanIcs` writes one VEVENT per dated block and per exam, timed in UTC with an `X-WR-TIMEZONE` display zone and a `VTIMEZONE` block, a stable `planItemUid` per item, escaped text, and line folding counted in UTF-8 octets (`foldPlanLine`); over `MAX_PLAN_EVENTS` (5000) it writes nothing and answers with the day range that fits. `GET /api/planner/export.ics` reads `planned_blocks` (the rows the week view reads) plus live exam dates, and `preview=1` answers the counts without a file, including over the cap. `PlanExportCard` on `/planner` shows the range, the event count, the skipped count, the privacy line and the download, in English and Arabic (`pln-export` lane). Tests: `packages/core/tests/planner-ics.test.ts`, `apps/web/tests/planner-export-ics-route.test.ts`, `apps/web/tests/planner-export-card.test.ts`. Not built: deadlines as events (no timed deadline rows in the plan query), the import half (PLN-171), and the two-client parse check.
- **Arabic and RTL:** Arabic titles are written as UTF-8 text and keep their direction in the client; the file itself carries no layout.

### PLN-171 Import an outside calendar as busy time

- **Parent / sub-features:** PLN-170, PLN-172. Children PLN-174 (task import).
- **What it does:** The user can upload a calendar file, and the planner treats its events as busy time it must plan around. Imported events are read only and are never edited or deleted by the app.
- **Rules and edge cases:**
  - 1. The import shows a preview with the count of events, the date range and the ones it will skip before anything is saved.
  - 2. An event without an end time is treated as 30 minutes for the busy check and is flagged in the preview as assumed.
  - 3. Recurring events are expanded only inside the imported range, and the range is stated.
  - 4. Imported events are stored in their own table with a source label, so they cannot be confused with blocks the planner made.
  - 5. An imported event is never modified, and the planner moves its own blocks instead.
  - 6. A file that fails to parse saves nothing and reports the first error with the line it came from.
  - 7. Duplicate imports of the same file replace the previous set from that source rather than doubling it.
  - 8. Deleting the import deletes only imported busy time and leaves every planner block in place.
- **Data:** `imported_busy` (`new`): id, source_label, uid, starts_at, ends_at, all_day, summary, imported_at.
- **API and events:** `POST /api/planner/import/preview`, `POST /api/planner/import/commit`, `DELETE /api/planner/import/:sourceLabel`. Events: `planner.busy_imported` (`new`).
- **UI:** import screen with the preview table.
- **Repo placement:** `packages/core/src/planner/ics-import.ts` (`new`), `apps/web/app/planner/import/page.tsx` (`new`).
- **Dependencies:** PLN-170, PLN-110, SOC-605.
- **Acceptance:**
  - [x] The preview appears before anything is saved.
  - [ ] An event with no end is flagged as an assumption. Not built: the plan import refuses an all-day item as `no-time` and counts it; it does not invent a 30-minute busy event.
  - [~] A parse failure saves nothing and names the line. It saves nothing (400, no rows written) but names the reason, not the line number.
  - [ ] Deleting an import leaves planner blocks untouched. Not built: there is no delete-import, because the import writes plan blocks rather than a separate busy set.
- **Test plan:** unit tests for the parser over fixtures with a bad line, a recurrence and a missing end; a test that the delete only touches `imported_busy`.
- **Sources:** our design; the busy-time approach is compared with `../research/notion-calendar-inventory-03.md` (official docs, not tested).
- **Baseline:** `[~]` half built, and the half that exists is the plan-item import, not the busy-time one this entry describes. Built and provable: `planImportFromIcs` (`packages/core/src/planner/plan-import.ts`) reads a file through `parsePlanIcs` and decides add / update / skip / refuse per item with the counts and the reasons; migration 724 adds `planned_blocks.source_uid` with a unique index, which is what makes a second import of the same file a no-op and an event edited upstream an update in place; `POST /api/planner/import.ics` previews by default and writes only with `apply: true`, from the same decision; `PlanImportCard` on `/planner` shows the counts and names each refused item with its reason; lane `pln-import` in English and Arabic with real plural blocks. Tests: `packages/core/tests/planner-plan-import.test.ts` (8), `apps/web/tests/planner-import-route.test.ts` (6), `apps/web/tests/planner-import-card.test.ts` (6). Not built, and deliberately unmarked: `imported_busy` and the read-only busy treatment (this import lands plan blocks, so rules 2, 4, 5 and 8 are not satisfied as written here); the 30-minute assumption for an event with no end; the line number in a parse error; the separate `POST /api/planner/import/preview` and `/commit` paths and `DELETE /api/planner/import/:sourceLabel`; `planner.busy_imported`; and a dedicated `/planner/import` page (the card sits on `/planner`). No calendar client was exercised, and the import handler is tested rather than typechecked because the web closure typecheck does not fit this box.
- **Arabic and RTL:** The preview table reads right to left; imported Arabic summaries keep direction; the error line keeps code and text separate.

### PLN-172 Two-way calendar sync and who owns a change

- **Parent / sub-features:** PLN-171. Children PLN-176 (travel).
- **What it does:** When the user connects a calendar account, planner blocks are written to one chosen calendar and changes are read back. Each side owns what it created, and a conflict is resolved by a stated rule instead of last write wins.
- **Rules and edge cases:**
  - 1. The user picks exactly one calendar to write to, and the app never writes to any other calendar in the account.
  - 2. A block the app created carries its identifier in the event, so a read back matches it without guessing by title or time.
  - 3. A change made in the calendar wins for the fields it changed: time and title move the block, and a delete in the calendar removes the block after the app shows it.
  - 4. A block edited in both places within one sync window is flagged for the user with both versions, and nothing is overwritten until they choose.
  - 5. The app never deletes a calendar event it did not create; an event without the app identifier is left alone.
  - 6. Sync runs on a schedule and on demand, and the last run and its result are shown with a time.
  - 7. A failed sync retries with backoff and says it is stale rather than pretending the plan is current.
  - 8. Disconnecting stops writing and leaves the events already written in place, with a line saying they will stay.
- **Data:** `calendar_links` (`new`): id, user_id, provider, calendar_id, direction, sync_token, last_synced_at, last_error.
- **API and events:** `POST /api/calendar/connect`, `DELETE /api/calendar/connect`, `POST /api/calendar/sync`. Events: `calendar.sync_failed` (`new`).
- **UI:** settings section with the calendar picker and the last sync line.
- **Repo placement:** `packages/core/src/planner/calendar-sync.ts` (`new`), provider adapter under `apps/worker/src/calendar/` (`new`).
- **Dependencies:** PLN-110, PLN-171, REL-102.
- **Acceptance:**
  - [ ] Only the chosen calendar is written to.
  - [ ] A double edit is flagged with both versions and nothing is overwritten.
  - [ ] An event without the app identifier is never deleted.
  - [ ] A failed sync is shown as stale with the error time.
- **Test plan:** unit tests over fixture event sets covering the double edit and the foreign event; a test that only one calendar id is used; an adapter test against a stub provider, with the real provider marked unverified because no account is connected.
- **Sources:** our design; sync behaviour is compared with `../research/notion-calendar-inventory-03.md` (official docs, not tested). No provider API was called and the provider's current rate limits are unverified.
- **Baseline:** `[ ]` no calendar connection exists in the repo.
- **Arabic and RTL:** Titles sync as text and keep direction; the conflict screen shows both versions side by side and mirrors in RTL.

### PLN-173 Export tasks and sessions as CSV

- **Parent / sub-features:** PLN-170. Children PLN-177 (portability).
- **What it does:** The user can export their tasks, blocks and session records as CSV for a spreadsheet, with a stable column set and no hidden fields.
- **Rules and edge cases:**
  - 1. The column set is fixed and documented on the export screen: id, kind, title, start, end, status, minutes, items reviewed, and the local tag when the user turned on PLN-165.
  - 2. Times are written in the user's zone with an offset column, so a spreadsheet can sort them without guessing.
  - 3. Text fields are quoted and escaped, and a value starting with a formula character is prefixed so a spreadsheet does not run it.
  - 4. The export is one file per request with a row cap of 100000 (`proposal`), and a larger range is refused with the cap named.
  - 5. Deleted items are excluded, and a deleted item is not resurrected by a later import.
  - 6. The file contains no card content, no answers and no other user's data.
  - 7. The export runs as a job when the range is large, and the user is told when it is ready by an in app notice.
  - 8. Nothing is emailed; the file is downloaded by the user.
- **Data:** none new.
- **API and events:** `POST /api/export/csv`, `GET /api/export/csv/:jobId`. Events: `export.ready` (`new`).
- **UI:** export screen in settings.
- **Repo placement:** `packages/core/src/export/csv.ts` (`new`), job handler in `apps/worker/src/export.ts` (`new`).
- **Dependencies:** PLN-165, REL-101, REL-202.
- **Acceptance:**
  - [ ] The documented columns match the file exactly.
  - [ ] A value starting with a formula character cannot execute in a spreadsheet.
  - [ ] Over the cap the request is refused with the cap named.
  - [ ] No card content appears in the file.
- **Test plan:** unit tests for escaping and the formula prefix; a test that the header matches the documented list; a test that the cap refusal happens before any job starts.
- **Sources:** our design; the formula injection risk is a known spreadsheet behaviour and is handled by the prefix rule, which is tested rather than assumed.
- **Baseline:** `[ ]` no export exists.
- **Arabic and RTL:** CSV carries UTF-8 with a byte order mark so Arabic opens correctly in a spreadsheet; the file has no layout of its own.

### PLN-174 Import an outside task list with a dry run

- **Parent / sub-features:** PLN-173, PLN-171. Children PLN-177.
- **What it does:** The user can bring a task list from a spreadsheet into the planner, seeing exactly what will be created, skipped or merged before it happens.
- **Rules and edge cases:**
  - 1. The expected columns are title, due date and optional minutes and course; a missing title skips the row and the preview counts it.
  - 2. Every row is classified as create, merge with an existing task by the same title and date, or skip, and the preview shows the three counts.
  - 3. Nothing is written until the user confirms the preview, and the confirm names the counts again.
  - 4. A row with an unparseable date is skipped with the row number, never guessed to today.
  - 5. Merging never overwrites a title or a date the user typed in the app; it only fills an empty minutes field.
  - 6. The import is one transaction, so a failure halfway leaves nothing behind.
  - 7. Imported tasks carry an import label so the whole batch can be undone in one action.
  - 8. The batch cap is 5000 rows (`proposal`), and a larger file is refused with the cap named.
- **Data:** `import_batches` (`new`): id, user_id, kind, row_count, created_at, undone_at.
- **API and events:** `POST /api/import/tasks/preview`, `POST /api/import/tasks/commit`, `POST /api/import/tasks/:batchId/undo`. Events: `tasks.imported` (`new`).
- **UI:** import screen with the three counts and an undo action on the result.
- **Repo placement:** `packages/core/src/import/tasks.ts` (`new`).
- **Dependencies:** PLN-110, PLN-173, REL-104.
- **Acceptance:**
  - [ ] The preview shows create, merge and skip counts before any write.
  - [ ] An unparseable date is skipped with its row number.
  - [ ] A merge never overwrites a user typed value.
  - [ ] Undo removes exactly the batch.
- **Test plan:** unit tests over fixtures with a bad date, a duplicate and an empty title; a test that the commit is one transaction; a test that undo touches only the batch.
- **Sources:** our design; the dry-run idea is compared with `../research/sunsama-inventory-01-planning.md` (product pages, not tested).
- **Baseline:** `[ ]` no import exists.
- **Arabic and RTL:** The preview reads right to left with row numbers leading; Arabic titles and dates in the file are parsed by the same rules as the app.

### PLN-175 Recurrence exceptions survive a round trip

- **Parent / sub-features:** PLN-170, PLN-171, PLN-101.
- **What it does:** A repeating block that the user edited or skipped once keeps that exception through export, import and sync, so the plan does not quietly re-add a session the user removed.
- **Rules and edge cases:**
  - 1. An edited occurrence is exported as an exception with the same series identifier, not as a loose event.
  - 2. A skipped occurrence is exported as a cancelled occurrence so the client shows the gap.
  - 3. On import, an exception attaches to its series by identifier; when the series is missing the exception becomes a single block and the preview says so.
  - 4. The rule keeps at most 200 exceptions per series (`proposal`), and beyond that the series is split rather than silently dropping one.
  - 5. An exception older than the series start or beyond its end is dropped with a count in the preview.
  - 6. Editing the series rule afterwards asks whether to keep, drop or reset the exceptions, and states what each does.
  - 7. The round trip is tested both ways: export then import, and import then export, with the exception set compared.
  - 8. A time zone change is not an exception and never creates one.
- **Data:** `series_exceptions` (`new`): series_id, occurrence_start, kind (edited, skipped), replacement_start, replacement_minutes.
- **API and events:** none new beyond the existing block endpoints.
- **UI:** the edit sheet on a repeating block gains the keep, drop or reset question.
- **Repo placement:** `packages/core/src/planner/recurrence-exceptions.ts` (`new`), builder in `packages/core/src/planner/ics.ts`.
- **Dependencies:** PLN-101, PLN-170, PLN-171.
- **Acceptance:**
  - [ ] An edited occurrence round trips as an exception.
  - [ ] A skipped occurrence shows as a gap after import.
  - [ ] An orphan exception becomes a single block and the preview says so.
  - [ ] The exception cap splits the series instead of dropping one.
- **Test plan:** round trip tests in both directions comparing exception sets; a test for the orphan case; a test at the cap boundary.
- **Sources:** our design; the exception model is restated from the published iCalendar recurrence rules, which are not fetched here and are marked unverified against a current copy.
- **Baseline:** `[~]` built in core: `packages/core/src/planner/recurrence-exceptions.ts` (`occursOn`, `occurrenceDays`, `normalizeExceptions`, `splitAtCap`, `applyPlanRuleEdit` with keep, drop or reset, `completeException`) and the exception half of `buildPlanIcs`/`parsePlanIcs` (edited occurrence as its own event under the series uid, skipped occurrence as an exclusion, orphan exception becoming a single block with a count), with round trips both ways in `packages/core/tests/planner-ics.test.ts` and `planner-recurrence-exceptions.test.ts`. Not built: the `series_exceptions` table, stored series, the keep/drop/reset question on the edit sheet, and the import preview line, so no plan in the app holds an exception yet.
- **Arabic and RTL:** No text of its own; the edit sheet reads right to left and its three options are stated in words, not icons only.

### PLN-176 Crossing time zones with a plan

- **Parent / sub-features:** PLN-172, CAL-004. Children none.
- **What it does:** When the user's device zone changes, the plan keeps meaning what the user meant: study blocks follow the new wall clock, and a fixed sitting or deadline stays at its absolute moment.
- **Rules and edge cases:**
  - 1. Each block carries a kind: wall clock (study time) or fixed (exam sitting, deadline), and the kind decides what moves.
  - 2. On a zone change, wall clock blocks keep their local hour and shift their absolute time; fixed items keep their absolute time and show the new local hour.
  - 3. The change is announced once with the old and new local hour of the next fixed item.
  - 4. A block that would land outside waking hours after the shift is flagged, not moved silently.
  - 5. Blocks already in the past are untouched.
  - 6. The device zone is read at session start and a change during a session does not move the running block.
  - 7. The export writes absolute times, so a client in another zone shows the same moment for fixed items and a different local hour for wall clock items.
  - 8. Nothing is recalculated on the server from the device zone; the server stores absolute times and the zone used when the block was made.
- **Data:** `planner_blocks` gains `time_kind` and `made_in_zone` (`new` columns).
- **API and events:** `POST /api/planner/zone-change`. Events: `planner.zone_shifted` (`new`).
- **UI:** a one line notice on the planner and a flag on shifted blocks.
- **Repo placement:** `packages/core/src/planner/time-zone.ts` (`new`).
- **Dependencies:** CAL-004, PLN-110, PLN-170.
- **Acceptance:**
  - [ ] Wall clock blocks keep their local hour across a zone change.
  - [ ] Fixed items keep their absolute time.
  - [ ] The notice names the next fixed item in the new local hour.
  - [ ] Blocks in the past are unchanged.
- **Test plan:** unit tests with fixture zones covering both kinds and a shift across a date boundary; a test that a past block is untouched.
- **Sources:** our design; the zone rules follow CAL-004 in this folder, and daylight saving behaviour for the named zones is marked unverified until a test fixture confirms it.
- **Baseline:** `[ ]` blocks carry no time kind today.
- **Arabic and RTL:** Zone names are shown in the UI language with the offset; times use locale digits.

### PLN-177 Portability and deletion of imported items

- **Parent / sub-features:** PLN-171, PLN-173, PLN-174. Children none.
- **What it does:** Everything the user brought in can be listed, exported and deleted in one place, and deleting it does not touch what the planner created.
- **Rules and edge cases:**
  - 1. One screen lists each import and sync source with its date, item count and what it touches.
  - 2. Deleting a source deletes its rows and any planner block that was created from it in the same action, with the count shown first.
  - 3. Deleting imported busy time never deletes planner blocks, because those were made by the planner (restated from PLN-171).
  - 4. An export of imported items is available before deletion and is offered on the same screen.
  - 5. Deleting a source is recorded in the audit log with the count, and the log keeps no content.
  - 6. A sync source that is disconnected keeps its rows until deleted, and the screen says so.
  - 7. Deletion is immediate and cannot be undone, and the confirm says that in one line.
  - 8. A user data deletion request removes imported rows along with the rest, and the confirmation counts them.
- **Data:** none new; reads `imported_busy`, `import_batches`, `calendar_links`.
- **API and events:** `GET /api/import/sources`, `DELETE /api/import/sources/:id`. Events: `import.source_deleted` (`new`).
- **UI:** settings screen listing sources.
- **Repo placement:** `packages/core/src/import/sources.ts` (`new`).
- **Dependencies:** PLN-171, PLN-174, SOC-606, REL-601.
- **Acceptance:**
  - [ ] The list shows a count and a date per source.
  - [ ] Deleting a source deletes its derived blocks and says the count first.
  - [ ] Deleting busy time leaves planner blocks alone.
  - [ ] The audit entry carries a count and no content.
- **Test plan:** unit tests for both delete paths; a test that the audit row has no title text; a test that a deletion request removes imported rows.
- **Sources:** our design; deletion and portability restated from PLN-177's own rules and SOC-606 in this spec.
- **Baseline:** `[ ]` the screen and both delete paths are new.
- **Arabic and RTL:** The source list reads right to left; counts use locale digits; the confirm line is plain text.
