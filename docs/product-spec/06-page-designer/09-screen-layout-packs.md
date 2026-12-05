# 06.09 Page designer: layout packs for each screen

**Status:** reachable - `apps/web/app/page.tsx` exists and the import graph reaches it; `packages/core/tests/designer-regions.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/app/page.tsx` (Today), `apps/web/app/courses`, `apps/web/app/decks`, `apps/web/app/exam-prep`, `apps/web/app/study-session`, `apps/web/app/reading` (routes exist as folders) and `apps/web/src/components/dashboard/widgets.tsx`. Entries below are our design unless a Sources line says otherwise.

### DSG-800 Today screen layout contract

- **Parent / sub-features:** child of DSG-007, children DSG-800.1 (regions), DSG-800.2 (pinned area), DSG-800.3 (fallbacks)
- **What it does:** The Today screen has three regions: a hero band, a main grid and a side rail on wide screens. A layout can fill the grid and rail, and the hero stays a fixed component with a small set of allowed settings.
- **Rules and edge cases:**
  - 1. The hero band holds greeting, date, streak and the start button; it is not a grid placement and cannot be removed, only configured (greeting on or off, date format).
  - 2. The main grid takes placements from the layout document; the rail takes at most 4 placements and collapses under the grid below 1100 px.
  - 3. On a phone the rail placements move to the end of the main grid in rail order.
  - 4. The start button always starts the recommended next action from the learning layer and never a placeholder.
  - 5. A layout with no placements in the grid shows the empty state (DSG-701) below the hero, never a blank page.
  - 6. The hero never blocks first paint; its data loads independently and shows a skeleton of fixed height.
  - 7. Region assignment is part of the layout document, so the same widget can sit in the grid on one layout and in the rail on another.
- **Data:** `LayoutDoc.surface = 'dashboard'` with `region: 'grid'|'rail'` per placement.
- **API and events:** layout save route; no new events.
- **UI:** edit mode shows the two regions with a dashed boundary and a region toggle per widget.
- **Repo placement:** page `apps/web/app/page.tsx` (extended), component `apps/web/src/components/dashboard/TodayRegions.tsx` (new), core `packages/core/src/designer/regions.ts` (new).
- **Dependencies:** DSG-002, DSG-007, DSG-701.
- **Acceptance:**
  - [ ] The hero cannot be removed and its settings are limited.
  - [ ] Rail limit of 4 is enforced.
  - [ ] Phone order is deterministic.
  - [ ] Empty grid shows the empty state.
- **Test plan:** UI (region toggle, phone layout), visual (three widths), manual script (remove every grid widget).
- **Sources:** our design.
- **Baseline:** `[~]` the Today page renders a fixed sequence of widgets with no regions.
- **Arabic and RTL:** The rail sits on the left in RTL, the hero content mirrors, and the date uses the locale calendar.

### DSG-801 Course page layout

- **Parent / sub-features:** child of DSG-022, children DSG-801.1 (header widgets), DSG-801.2 (body), DSG-801.3 (per course)
- **What it does:** A course page can carry a designed header with progress, next review and resource links, and a body that mixes notes, a lesson list and a schedule.
- **Rules and edge cases:**
  - 1. Header widgets are limited to the learning set (progress, next review, retention, exam countdown, resources) and at most 6.
  - 2. Header widgets read the course bound to the page and cannot be bound to a different course.
  - 3. The body supports any block type plus database views filtered to the course.
  - 4. A course page layout is a page template (DSG-021), so creating a course can apply it.
  - 5. Progress shown in the header matches the course progress elsewhere within 2 seconds of a change.
  - 6. A course with no lessons shows an empty header widget with a next action, not a zero ring.
  - 7. The layout is stored per page, with an option to save as the default for new courses.
- **Data:** `pages.style` plus a header `LayoutDoc` with surface `page` bound to the course id.
- **API and events:** page save; events `page.header.changed`.
- **UI:** header region in edit mode with the widget catalog filtered to the learning set.
- **Repo placement:** component `apps/web/src/components/pages/PageHeaderGrid.tsx` (new), template seed for courses.
- **Dependencies:** DSG-022, DSG-021, learning area.
- **Acceptance:**
  - [ ] Header widget limit and set are enforced.
  - [ ] Course binding cannot be changed in the header.
  - [ ] Progress matches elsewhere.
  - [ ] Empty lessons show a next action.
- **Test plan:** UI (header edit), handler (binding check), manual script (create a course from the template).
- **Sources:** our design.
- **Baseline:** `[~]` a courses route exists; designed course headers do not.
- **Arabic and RTL:** Header widgets mirror and numbers use locale digits; course titles keep their own direction.

### DSG-802 Deck page layout

- **Parent / sub-features:** child of DSG-022, children DSG-802.1 (stats header), DSG-802.2 (review entry), DSG-802.3 (notes)
- **What it does:** A deck page shows a designed header with due counts, retention and a review button, then the card browser and deck notes.
- **Rules and edge cases:**
  - 1. Header widgets are limited to due counts, retention forecast, review heat map and deck settings summary.
  - 2. The review button starts a review with this deck preselected and the user's default limits.
  - 3. Due counts refresh when the scheduler changes and at most every 30 seconds.
  - 4. The card browser is a block, not a widget, so it keeps its keyboard behavior.
  - 5. Deck notes are a page body bound to the deck, and they export with the deck.
  - 6. A deck with no cards shows the review button disabled with a reason and a link to add cards.
  - 7. The layout is stored per deck with an option to set it as the default for new decks.
- **Data:** page style and header document bound to the deck id.
- **API and events:** page save; events `page.header.changed`.
- **UI:** header region with the four allowed widgets and a review entry card.
- **Repo placement:** template seed for decks, component reuse from DSG-801.
- **Dependencies:** DSG-801, learning area (cards and scheduler).
- **Acceptance:**
  - [ ] Only the allowed widgets appear in the deck header.
  - [ ] Review entry preselects the deck.
  - [ ] Empty deck shows a disabled action with a reason.
  - [ ] Notes export with the deck.
- **Test plan:** UI (header, empty deck), handler (review start payload), manual script (change scheduler limits and check counts).
- **Sources:** our design.
- **Baseline:** `[~]` a decks route exists; designed deck headers do not.
- **Arabic and RTL:** Counts use locale digits and the header mirrors; card text keeps its own direction.

### DSG-803 Exam preparation layout

- **Parent / sub-features:** child of DSG-022, children DSG-803.1 (readiness), DSG-803.2 (plan), DSG-803.3 (weak topics)
- **What it does:** An exam preparation page shows readiness, days remaining, the study plan for the week and the weak topics list with actions.
- **Rules and edge cases:**
  - 1. Readiness shows a value, a trend and the last update time; a readiness with no data shows "not enough data" instead of zero.
  - 2. Days remaining counts calendar days to the exam date in the user's time zone and never shows a negative number (it shows "past").
  - 3. The plan widget reads the exam window (AMB-506) and links to the planner.
  - 4. Weak topics list at most 5 with a one click practice action each.
  - 5. The layout is bound to one exam and does not mix two exams in one page.
  - 6. Changing the exam date updates the page without a reload.
  - 7. The page works offline with the last readiness snapshot and shows its age.
- **Data:** page style and header document bound to an exam id.
- **API and events:** page save; events `page.header.changed`, `exam.date.changed`.
- **UI:** header with readiness, countdown and plan entry, then weak topics as a list block.
- **Repo placement:** template seed for exam pages, component reuse from DSG-801.
- **Dependencies:** DSG-801, exam prep and readiness areas, AMB-506.
- **Acceptance:**
  - [ ] No data shows as not enough data, never zero.
  - [ ] Countdown never goes negative.
  - [ ] One exam per page.
  - [ ] Offline shows the snapshot age.
- **Test plan:** UI (no data, past exam, offline), handler (exam date change), manual script (two exams on two pages).
- **Sources:** our design.
- **Baseline:** `[~]` an exam-prep route exists; a designed exam page does not.
- **Arabic and RTL:** Countdown and readiness numbers use locale digits and the locale calendar; the page mirrors.

### DSG-804 Study session layout

- **Parent / sub-features:** child of DSG-022, children DSG-804.1 (focus header), DSG-804.2 (task and queue), DSG-804.3 (session end)
- **What it does:** A session page shows the running timer, the current task and the next items in the queue, with the end of session prompt built in.
- **Rules and edge cases:**
  - 1. The timer widget is required on this surface and cannot be removed, only resized.
  - 2. The queue shows the next 3 items from the plan and updates when an item completes.
  - 3. The end of session prompt appears in place and replaces the queue, keeping the timer summary visible.
  - 4. The layout is per device because a session is device specific.
  - 5. A session started from a room shows the room chip in the header.
  - 6. The page never shows two timers; starting a second timer replaces the widget's state.
  - 7. Leaving the page with a running session keeps the timer running through the global chip.
- **Data:** local `session_layout` per device.
- **API and events:** none.
- **UI:** header with timer and task, queue below, end prompt in place.
- **Repo placement:** page `apps/web/app/study-session/page.tsx` (extended), component `apps/web/src/components/session/SessionHeader.tsx` (new).
- **Dependencies:** DSG-022, AMB-030, AMB-032.
- **Acceptance:**
  - [ ] Timer is required and only resizable.
  - [ ] Queue shows 3 and updates.
  - [ ] End prompt replaces the queue.
  - [ ] Only one timer can exist.
- **Test plan:** UI (session start, item complete, end prompt), manual script (start a second timer).
- **Sources:** our design.
- **Baseline:** `[~]` a study-session route exists; the layout above is not confirmed.
- **Arabic and RTL:** Timer digits follow the locale setting; the queue mirrors and task titles keep their own direction.

### DSG-805 Reading page layout

- **Parent / sub-features:** child of DSG-022, children DSG-805.1 (reader region), DSG-805.2 (annotations), DSG-805.3 (notes)
- **What it does:** A reading page places the document reader in the main region with an annotation panel beside it and a notes area below, and remembers the reader's zoom and page.
- **Rules and edge cases:**
  - 1. The reader region keeps at least 60 percent of the width when the annotation panel is open.
  - 2. Below 900 px the annotation panel becomes a bottom sheet.
  - 3. Zoom and page position are stored per document, not per layout.
  - 4. The notes area is a page body bound to the document with a backlink.
  - 5. A document that fails to load shows an error with a retry and a download option, not a blank reader.
  - 6. The layout never changes the reader's keyboard shortcuts.
  - 7. Printing the page prints the notes and annotations list, not the document itself, and says so.
- **Data:** page style and reader position per document.
- **API and events:** page save; reader position saved locally.
- **UI:** two column layout with a resizable divider between reader and annotations.
- **Repo placement:** page `apps/web/app/reading/page.tsx` (extended), component `apps/web/src/components/reading/ReaderLayout.tsx` (new).
- **Dependencies:** DSG-022, reading and annotation area.
- **Acceptance:**
  - [ ] Reader keeps 60 percent width.
  - [ ] Position is per document.
  - [ ] Load failure is explained with a retry.
  - [ ] Print behavior matches the rule.
- **Test plan:** UI (resize divider, narrow width), visual (print preview), manual script (reopen a document and check position).
- **Sources:** our design.
- **Baseline:** `[~]` a reading route exists; the reader layout is not confirmed.
- **Arabic and RTL:** The annotation panel sits on the left in RTL, page navigation mirrors, and page numbers use locale digits.

### DSG-806 Layouts for shared and public pages

- **Parent / sub-features:** child of DSG-060, children DSG-806.1 (public view), DSG-806.2 (personal widgets), DSG-806.3 (no data leaks)
- **What it does:** A page shared publicly renders the designed layout with personal widgets replaced by neutral versions or hidden, so a public visitor never sees the owner's numbers.
- **Rules and edge cases:**
  - 1. Widgets are classified as personal (due cards, streak, focus time), shared (a database the visitor can read) or neutral (quote, countdown, static content).
  - 2. A public render hides personal widgets and shows a placeholder only in edit preview, never in the live page.
  - 3. Shared widgets render with the visitor's own permissions; if the visitor cannot read the source, the widget is hidden.
  - 4. The public page shows a small footer stating who shared it and when it was last updated.
  - 5. The owner can preview the public view before sharing, with the exact widget set a visitor sees.
  - 6. Turning sharing off restores the full layout for the owner without losing anything.
  - 7. A public page never exposes database ids or counts the visitor is not allowed to see.
- **Data:** `layouts.access` and page grants; widget classification in the registry.
- **API and events:** share route; events `page.shared.public`, `page.unshared`.
- **UI:** a public preview mode with a banner in edit mode and a footer on the live page.
- **Repo placement:** component `apps/web/src/components/pages/PublicRender.tsx` (new), core `packages/core/src/pages/public-view.ts` (new).
- **Dependencies:** DSG-403, DSG-060, PRM-003.
- **Acceptance:**
  - [ ] Personal widgets never render for visitors.
  - [ ] Visitor permissions are applied per widget.
  - [ ] The owner can preview the public view.
  - [ ] No ids leak in the rendered output.
- **Test plan:** handler (public render payload), UI (preview mode), manual script (open the public link signed out).
- **Sources:** our design.
- **Baseline:** `[ ]` no public page rendering.
- **Arabic and RTL:** The footer and banner are translated; the public page keeps the owner's direction setting and numerals choice.
