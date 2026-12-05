# 04.37 Pages on the calendar and date mentions

Dates written in pages, date properties, and showing pages on a calendar. PGS-163 and 164 own daily and period pages and TSK lanes own tasks. This file owns date mentions in text, the page calendar and the sync boundary with lane 19.

Research: `../research/obsidian-inventory-09-daily-notes.md` (dates and daily notes), `../research/notion-calendar-inventory-03.md` (calendar from databases), `../research/capacities-inventory-02-linking-graph-dates.md` (date links). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- Daily notes exist at a baseline (KNW-032). No date mention node and no page calendar exist.

### PGS-480 [ ] Date mention in text

- **Parent / sub-features:** parent PGS-480. Children .1 insert, .2 forms, .3 link.
- **What it does:** A date typed in text can become a date chip that links to the day.
- **Rules and edge cases:**
  1. Typing the date trigger opens a picker with today, tomorrow and a calendar.
  2. Typed forms accepted are ISO date, day month year, and relative words today, tomorrow and next week by locale.
  3. The chip stores the date as an ISO date and shows it in the user format and calendar.
  4. A chip links to the daily page of that date, created on first open.
  5. A chip in a past date shows no special style; a chip in the future shows nothing either unless a reminder is set.
  6. A date with a time stores the time and the timezone of the author.
  7. Editing a chip changes the stored date; the displayed text is generated.
  8. A relative date word is converted to a fixed date at the time of entry and never changes.
- **Data:** a date mention node stored in the block document.
- **API and events:** none.
- **UI:** a date chip.
- **Repo placement:** `apps/web/src/components/editor/DateMention.tsx` (new).
- **Dependencies:** PGS-163.
- **Acceptance:**
  - [ ] Relative words become fixed dates.
  - [ ] Chip links to the daily page.
  - [ ] Display is generated.
- **Test plan:** parse tests per form.
- **Sources:** `../research/notion-calendar-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Forms include Arabic month names and Arabic Indic digits.

### PGS-481 [ ] Date backlinks on daily pages

- **Parent / sub-features:** parent PGS-480. Children .1 list, .2 group, .3 count.
- **What it does:** A daily page lists pages that mention its date.
- **Rules and edge cases:**
  1. A Mentions of this date section lists pages with a chip for that date.
  2. Rows show the page title and the line of text around the chip.
  3. The list groups by page and shows at most 3 lines per page.
  4. The count excludes unreadable pages.
  5. A chip inside the daily page itself is not listed.
  6. The list updates within 5 seconds.
  7. The section is collapsible and remembers its state.
  8. Large lists load 20 pages at a time.
- **Data:** `date_mentions(page_id, block_id, date)`. New migration, number assigned at implementation.
- **API and events:** `GET /api/dates/[date]/mentions`.
- **UI:** a section on daily pages.
- **Repo placement:** `apps/web/src/components/pages/DateMentions.tsx` (new).
- **Dependencies:** PGS-480.
- **Acceptance:**
  - [ ] Self mentions are excluded.
  - [ ] Unreadable pages excluded from the count.
  - [ ] 20 per load.
- **Test plan:** index test.
- **Sources:** `../research/notion-calendar-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Lines of text keep their direction.

### PGS-482 [ ] Page calendar view

- **Parent / sub-features:** parent PGS-480. Children .1 month, .2 week, .3 source.
- **What it does:** A calendar shows pages by a chosen date field.
- **Rules and edge cases:**
  1. The source date field is created, updated or any date property.
  2. Month and week views show page chips on days.
  3. A day with more than 4 pages shows 3 and a More link.
  4. Dragging a chip to another day changes the chosen property only when it is a date property, and is refused for created and updated.
  5. A click opens the page in the peek.
  6. The view respects the first day of week setting.
  7. Filters from the page lists apply, such as space, tag and status.
  8. The view is read only for people without edit rights.
- **Data:** none new.
- **API and events:** `GET /api/pages/calendar?field=&from=&to=`.
- **UI:** a calendar view.
- **Repo placement:** `apps/web/src/components/pages/PageCalendar.tsx` (new).
- **Dependencies:** PGS-480.
- **Acceptance:**
  - [ ] Drag on created is refused.
  - [ ] More link at 4.
  - [ ] First day setting applies.
- **Test plan:** range test; drag test.
- **Sources:** `../research/notion-calendar-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The grid mirrors in RTL and weekday names follow the locale.

### PGS-483 [ ] Hijri and Gregorian display

- **Parent / sub-features:** parent PGS-480. Children .1 toggle, .2 header, .3 chips.
- **What it does:** The calendar and chips can show Hijri dates beside Gregorian.
- **Rules and edge cases:**
  1. A setting adds Hijri day numbers in small text in each day cell.
  2. Month headers show both month names when on.
  3. Chips show the secondary date in the tooltip only.
  4. The Hijri calculation method is named in settings and defaults to the civil tabular method for predictability.
  5. A method change shows a note that dates may shift by a day.
  6. Stored values stay Gregorian.
  7. Month navigation follows the primary calendar.
  8. Exports use ISO dates only.
- **Data:** `user_settings.hijri_method`.
- **API and events:** none.
- **UI:** a secondary date.
- **Repo placement:** `packages/core/src/pages/hijri.ts` (new).
- **Dependencies:** PGS-480, PGS-444.
- **Acceptance:**
  - [ ] Stored values stay Gregorian.
  - [ ] Method is named.
  - [ ] Exports use ISO.
- **Test plan:** date conversion fixtures.
- **Sources:** `../research/notion-calendar-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Hijri month names are shown in Arabic.

### PGS-484 [ ] Calendar feed boundary with planning

- **Parent / sub-features:** parent PGS-480. Children .1 events, .2 links, .3 sync.
- **What it does:** Pages can link to calendar events and planner blocks without owning them.
- **Rules and edge cases:**
  1. A page can hold an event link that stores the event id and shows its title and time.
  2. The title and time are read live from the planner lane; the page stores no copy.
  3. A removed event shows Removed with the old title cached for 30 days.
  4. Creating an event from a page calls the planner lane and stores only the link.
  5. No external calendar is accessed here; lane 19 owns provider sync.
  6. An event link in a published page shows the title only if the owner allows it.
  7. Event links show the time in the viewer's timezone.
  8. The boundary is a typed interface with a mock in tests.
- **Data:** event link nodes only.
- **API and events:** planner interface `getEvent(id)`.
- **UI:** an event chip.
- **Repo placement:** `packages/core/src/pages/event-link.ts` (new).
- **Dependencies:** PGS-480, lane 19.
- **Acceptance:**
  - [ ] No copy of event data.
  - [ ] Removed events show cached title 30 days.
  - [ ] No external calendar access.
- **Test plan:** mock interface test.
- **Sources:** `../research/notion-calendar-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Times use the viewer calendar and digits.

### PGS-485 [ ] Reminder from a date mention

- **Parent / sub-features:** parent PGS-480. Children .1 set, .2 fire, .3 clear.
- **What it does:** A date chip can carry a reminder.
- **Rules and edge cases:**
  1. Adding a reminder to a chip uses PGS-395 with the chip date and a time of day.
  2. A date only chip reminds at 09:00 in the person's timezone by default.
  3. Editing the chip date moves the reminder.
  4. Deleting the chip removes the reminder.
  5. A chip with a reminder shows a bell.
  6. A person can have at most 200 reminders as in PGS-395.
  7. Reminders never appear to other people.
  8. A copied chip does not copy the reminder.
- **Data:** uses `reminders`.
- **API and events:** `POST /api/reminders`.
- **UI:** a bell on the chip.
- **Repo placement:** `apps/web/src/components/editor/DateReminder.tsx` (new).
- **Dependencies:** PGS-480, PGS-395.
- **Acceptance:**
  - [ ] Edit moves the reminder.
  - [ ] Delete removes it.
  - [ ] Copy does not copy it.
- **Test plan:** reminder move test.
- **Sources:** `../research/notion-calendar-inventory-03.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Bell sits at the inline end.
