# 19.26 Calendar feeds in and out

**Status:** reachable - `packages/core/src/ics.ts` exists and the import graph reaches it; `packages/core/tests/ics-parse.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. Grounded in `packages/core/src/ics.ts` (`toICS` line 49, `calendarFeedEventSchema` line 98, `calendarFeedTodoSchema` line 114, `parseCalendarFeed` line 222, `extractVCalendarSegments` line 363, `parseCalendarResponseBody` line 377). Parsing and writing exist; this file states the limits and the rules around them.

### PLN-332 Exporting the plan as a calendar file

- **Parent / sub-features:** PLN-318 area 19.
- **What it does:** The plan can be written as an iCalendar file the learner owns.
- **Rules and edge cases:**
  - 1. `toICS` takes a list of events and a calendar name, defaulting to Learning HUB.
  - 2. The export includes only plan items with a time, and the count of skipped items is shown.
  - 3. Each event has a stable uid so a second export updates rather than duplicates in the other app.
  - 4. The uid never contains the learner's name or email.
  - 5. Text is escaped and long lines are folded as the format requires. The shared `fold` in `ics.ts` counts UTF-16 units, not UTF-8 octets, and can emit a 76-character line; the plan export does not use it: `packages/core/src/planner/ics.ts` folds with `foldPlanLine`, counted in octets and cut only between code points. The shared helper is unchanged.
  - 6. All day items use the date form and the end date is the next day, via `nextDay` at line 79.
  - 7. The file is built on device and never uploaded.
  - 8. A test exports one timed and one all day item and parses the result back with `parseCalendarFeed`.
- **Data:** none stored.
- **API and events:** none. Events: `plan.exported` (`new`).
- **UI:** an Export button on the plan.
- **Repo placement:** `packages/core/src/ics.ts`.
- **Dependencies:** PLN-318.
- **Acceptance:**
  - [ ] Skipped items are counted.
  - [ ] The uid is stable and has no personal data.
- **Test plan:** a round-trip test; a stable-uid test; an all-day test.
- **Sources:** `packages/core/src/ics.ts:49` and `:79`.
- **Baseline:** `[~]` the writer exists and the uid rule is now verified: `planItemUid(kind, id)` is derived from the item id alone, holds no name or address, and repeats across rebuilds. The plan export writes timed blocks and exams with it (`buildPlanIcs`), counts the items it skipped, writes all-day items in the date form, and refuses past 5000 events with the range that fits; `PlanExportCard` shows those counts before the download. Not built: `plan.exported` as an event (nothing emits it).
- **Arabic and RTL:** Event titles keep Arabic text as UTF-8.

### PLN-333 Reading a calendar feed

- **Parent / sub-features:** PLN-332.
- **What it does:** A learner can read a feed or file and see busy time in the planner.
- **Rules and edge cases:**
  - 1. `parseCalendarFeed` returns events and todos in a `ParsedCalendarFeed`.
  - 2. Events shaped by `calendarFeedEventSchema` are accepted and others are counted as skipped.
  - 3. A feed larger than 5 MB is refused with a size message, `proposal`.
  - 4. A feed with a bad line is read up to that line and the problem is reported, not hidden.
  - 5. Feed text is data, never run or followed as instructions.
  - 6. Imported events are marked as imported and are never edited in place.
  - 7. A second read of the same feed replaces the earlier import of that feed.
  - 8. A test feeds a truncated file and asserts events before the break are kept and a warning shown.
- **Data:** imported events with a source id (`new`).
- **API and events:** none. Events: `calendar.feed.read` (`new`).
- **UI:** an import dialog with a result summary.
- **Repo placement:** `packages/core/src/ics.ts`.
- **Dependencies:** PLN-332.
- **Acceptance:**
  - [ ] Skipped entries are counted.
  - [ ] A re-read replaces the old import.
- **Test plan:** a truncated-file test; a size test; a replace test.
- **Sources:** `packages/core/src/ics.ts:222` and `:98`.
- **Baseline:** `[~]` the parser exists, the 5 MB limit is a proposal.
- **Arabic and RTL:** Imported titles in Arabic keep direction per line.

### PLN-334 A response body that wraps calendar data

- **Parent / sub-features:** PLN-332.
- **What it does:** Calendar data inside a server reply is found and read.
- **Rules and edge cases:**
  - 1. `parseCalendarResponseBody` reads a body that may hold more than one calendar block.
  - 2. `extractVCalendarSegments` returns each block in order.
  - 3. A body with no block returns an empty result and a message, not an error.
  - 4. Blocks are read independently, so one bad block does not lose the rest.
  - 5. A body above the size limit is refused before parsing.
  - 6. Nothing from the body other than calendar fields is stored.
  - 7. The source URL, if any, is shown to the learner before the first read.
  - 8. A test with three blocks, one bad, asserts two read and one reported.
- **Data:** none beyond imports.
- **API and events:** none.
- **UI:** the same import summary.
- **Repo placement:** `packages/core/src/ics.ts`.
- **Dependencies:** PLN-332.
- **Acceptance:**
  - [ ] A bad block is isolated.
  - [ ] An empty body gives a message.
- **Test plan:** a three-block test; an empty-body test; a size test.
- **Sources:** `packages/core/src/ics.ts:363` and `:377`.
- **Baseline:** `[x]` the functions exist, behaviours above are `[unverified]`.
- **Arabic and RTL:** Not specific beyond the shared import summary.

### PLN-335 Busy time from a feed in the plan

- **Parent / sub-features:** PLN-332.
- **What it does:** Imported events block time in the planner without moving study items by themselves.
- **Rules and edge cases:**
  - 1. Imported events appear as busy blocks.
  - 2. The planner proposes a move for a study item that overlaps and never moves it silently.
  - 3. A proposal states the old and new time.
  - 4. A learner can mark a feed as ignored for planning.
  - 5. Tentative events are shown lighter and count as busy only if the learner chooses.
  - 6. A recurring event is expanded for the visible window only, `proposal`.
  - 7. A removed feed removes its blocks at once.
  - 8. A test overlaps a study item and asserts a proposal and no move.
- **Data:** a feed settings row (`new`): source id, ignored flag.
- **API and events:** none.
- **UI:** busy blocks and move proposals.
- **Repo placement:** `packages/core/src/planning/busy.ts` (`new`).
- **Dependencies:** PLN-332.
- **Acceptance:**
  - [ ] No silent move.
  - [ ] Removing a feed removes its blocks.
- **Test plan:** an overlap test; an ignore test; a removal test.
- **Sources:** `packages/core/src/ics.ts:98`.
- **Baseline:** `[ ]` no busy-time logic found.
- **Arabic and RTL:** Busy blocks mirror in right to left and keep time order.

### PLN-336 Todos from a feed

- **Parent / sub-features:** PLN-332.
- **What it does:** Feed todos are offered as plan items and the learner decides which to keep.
- **Rules and edge cases:**
  - 1. `calendarFeedTodoSchema` todos are listed after a read.
  - 2. A todo becomes a plan item only after the learner picks it.
  - 3. A todo with a due date keeps it, and one without gets none.
  - 4. A completed todo in the feed is shown as done and not offered.
  - 5. A todo picked once is not offered again on a re-read.
  - 6. A todo is matched by its source uid.
  - 7. Picked items remember their source so a delete in the feed is shown, not applied.
  - 8. A test reads the same feed twice and asserts a todo is offered once.
- **Data:** a source uid on plan items (`new`).
- **API and events:** none.
- **UI:** a pick list after import.
- **Repo placement:** `packages/core/src/planning/feed-todos.ts` (`new`).
- **Dependencies:** PLN-332.
- **Acceptance:**
  - [ ] A todo is offered once.
  - [ ] Completed todos are not offered.
- **Test plan:** a twice-read test; a completed test; a delete-in-feed test.
- **Sources:** `packages/core/src/ics.ts:114`.
- **Baseline:** `[ ]` no todo pick flow found.
- **Arabic and RTL:** The pick list mirrors.

### PLN-337 Calendar privacy

- **Parent / sub-features:** PLN-332.
- **What it does:** Calendar data stays on the device and is never turned into other uses.
- **Rules and edge cases:**
  - 1. Imported events are never sent to a server or a model.
  - 2. Imported event titles are never used in analytics.
  - 3. Exports and imports are counted but their content is not logged.
  - 4. Deleting a feed deletes its events, todos and links.
  - 5. An export can be limited to a date range chosen by the learner.
  - 6. A backup includes imported data only if the learner picks it, `proposal`.
  - 7. The privacy text is shown on the import dialog.
  - 8. A test scans events and logs for imported titles after a read and asserts none.
- **Data:** none new.
- **API and events:** none.
- **UI:** a privacy line on the dialog.
- **Repo placement:** `packages/core/src/ics.ts`.
- **Dependencies:** PLN-332.
- **Acceptance:**
  - [ ] No title in logs.
  - [ ] Delete removes all linked data.
- **Test plan:** a log-scan test; a delete test; a range test.
- **Sources:** `packages/core/src/ics.ts:222`.
- **Baseline:** `[~]` enforced for the plan export: the file carries block titles, days and times only, with no `DESCRIPTION`, `ATTENDEE`, `ORGANIZER` or location (asserted in `apps/web/tests/planner-export-ics-route.test.ts`), the route logs no title, and the learner picks the range (`from`, `to`, or the default year). `PlanExportCard` shows the privacy line. Not built: the log-scan test (rule 8) and the delete test (rule 4), which belong to the feed import.
- **Arabic and RTL:** The privacy text is in both languages.
