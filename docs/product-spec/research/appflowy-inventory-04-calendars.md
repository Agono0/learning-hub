# AppFlowy Feature Inventory - Chunk 4: Calendars - delta to chunk 2

Calendar is a database view; chunk 2 (section 3.4) carries the baseline. This chunk adds only new verified details and corrections, per review. Conventions: **verified** = observed on cited official source; **proposal** = inference; **unknown** = not found. All "Proposed test" items are proposed tests, not verified runtime behavior.

Source URLs used in this chunk:

- B-CAL: https://appflowy.com/blog/creating-a-calendar-view-for-the-appflowy-database (August 2023, mentorship-program post on the official blog)
- D-CAL: https://docs.appflowy.io/docs/documentation/software-contributions/architecture/frontend/database-view/calendar (self-marked WIP; last updated 3 years ago)
- D-VIEW: https://docs.appflowy.io/docs/documentation/software-contributions/architecture/frontend/database-view
- B-125: https://appflowy.com/blog/appflowy-updates-tab-management-database-row-comments-board-colors-and-more
- CL: https://raw.githubusercontent.com/AppFlowy-IO/AppFlowy/main/CHANGELOG.md

## 1. Correction to chunk 2

### 1.1 Drag-to-reschedule events (was: unknown)

- Chunk 2 listed drag-to-move as unknown. It exists: users can drag and drop event cards on the calendar to reschedule them, implemented through a dedicated move-event path. Status: verified. Source: B-CAL (2023; flagged older, see section 3).
- Data-model hint: Rescheduling writes the new date into the row's active date-field cell; the backend exposes a dedicated move operation that takes the event and target date (verified as documented: a move-calendar-event operation exists alongside get operations, B-CAL).
- Proposed test: Dragging an event from one day cell to another updates the row's date property; the change is visible in grid view.

## 2. New verified details beyond chunk 2

### 2.1 Event cards and unscheduled events

- Event cards show the row title plus other associated properties, such as select options. Clicking a card opens the row as a page, where the event's properties can be edited and the event hidden, duplicated, or deleted. Rows with no value in the active date field are collected in an unscheduled-events list, exposed from the calendar header as a dropdown. The header shows the current month/year with previous/next navigation and a jump back to the current month. Status: verified. Source: B-CAL (2023; flagged older).
- Data-model hint (proposal, inferred from the described fetch design): the calendar requests rows together with their timestamp for the active date field (rather than fetching rows then timestamps separately), so the event payload is (row metadata, date field id, title, timestamp, scheduled flag).
- Proposed test: A row whose date is empty appears only in the unscheduled list; setting its date moves it onto the calendar grid; hiding an event removes it from view without deleting the row.

### 2.2 Database and view data-model (verified, architecture-level)

- The official calendar-view post documents the storage split in words: the shared `Database` holds fields (name, id, type option), row documents (`metas`), all rows' data (`block`), and the view list (`views`). Each `DatabaseView` holds its own configuration: id, database id, name, layout, layout settings, filters, group settings, sorts, row orders, field orders, created/modified timestamps. Status: verified as documented. Source: B-CAL. (Struct names reported as facts; no code copied.)
- Calendar layout settings are stored per layout type and cover: layout type, first day of week, show weekends, show week numbers, and the id of the date field used to place events. Status: verified as documented. Source: B-CAL.
- Storage/sync uses a CRDT (the `yrs` library) with values kept in an any-type map used for cell data, field type options, and sort/filter configurations; layout settings convert to and from that map for storage and sync. Status: verified as documented. Source: B-CAL.
- Frontend-backend communication is event/notification based over Protobuf; calendar-specific operations fetch all events, fetch no-date events, fetch one event, and move an event, with layout-setting get/set events and an update notification. Status: verified as documented. Sources: B-CAL, D-CAL.
- Data-model hint (proposal, bundled inference in the editing-mechanics style): for Learning Hub, the reusable shape is "one shared record store, N view configs keyed by layout, per-layout settings bags, event payloads pre-joined with their sort key (the date timestamp)". This is an inference from the documented design, not a stated recommendation.
- Proposed test: Changing only first-day-of-week does not refetch events (the documented client reloads events only when the date field id changes); changing the date field re-layouts all events.

### 2.3 Layout options (version conflict flagged)

- D-CAL (docs, self-marked WIP, last updated 3 years ago) lists day, week, and month as selectable layouts. B-CAL (2023) says only month layout was supported at that time, with week and day hoped for. Chunk 2 repeated the D-CAL list. Resolution: month is verified by both; day/week are documented in D-CAL but not confirmed by any recent user-facing source observed. Status: day/week unknown-to-dated-docs-only.
- Proposed test: Record which layout options the current view settings menu actually offers.

## 3. Source-age flags

- B-CAL is from August 2023 and D-CAL is 3 years old and self-marked WIP; UI details (header layout, dropdown placement) may have changed. The structural facts (view config split, layout settings fields, move-event operation, CRDT storage) are architecture-level and were not contradicted by any newer source observed, but none of the newer sources re-confirm them either.
- Newer corroboration where it exists: week-start setting syncing across devices is from CL v0.9.8 (August 2025); the layout-settings event/notification model is also described in D-CAL.

## 4. Addenda affecting chunk 2 (database-level, from B-125, June 2026)

These were published after the sources behind chunk 2 and belong to the databases area:

- Database version history is officially listed as work in progress (not shipped). Status: proposal/upcoming, verified as WIP. Source: B-125.
- A revamped database Relations UX is listed as upcoming. Status: proposal/upcoming. Source: B-125.
- Row pages gained block-level comments with emoji reactions and @mentions, with in-app and mobile push notifications for mentioned teammates (shipped v0.12.5). Status: verified. Source: B-125. Detail belongs to the collaboration chunk.

## 5. Gaps and unknowns

- Whether events can be resized to multi-day ranges directly on the calendar: unknown.
- Whether more than one date field can feed one calendar simultaneously (settings hold a single date field id; multiple fields would imply switching, not merging): unknown beyond the single-field setting.
- Reminders tied to calendar events (beyond the document-level reminder mentions in chunk 1): unknown.
