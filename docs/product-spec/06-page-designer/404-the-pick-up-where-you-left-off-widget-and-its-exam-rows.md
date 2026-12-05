# 06.404 Page designer: the pick up where you left off widget and its exam rows

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The widget is `OpenLoopsWidget` in `apps/web/src/components/dashboard/widgets.tsx` (registry id `open-loops`, full width, titled "Pick up where you left off"). Its rows are built in `apps/web/src/server/handlers/dashboard/route.ts` (the `inProgress` and `upcomingExams` queries and the `openLoops` array, type `OpenLoop`). The agenda that reuses the same lesson and exam rows is specified in the 35 lane (AGD-102 and neighbors) and is not re-specified here. The review loop widget is `403-the-review-loop-widget-and-its-two-rings.md`.

### DSG-40400 An exam that is listed as something to continue

- **Parent / sub-features:** child of DSG-010, children DSG-40400.1 (the wording), DSG-40400.2 (the date), DSG-40400.3 (the link)
- **What it does:** Sets how an upcoming exam reads in a list about unfinished work.
- **Rules and edge cases:**
  - 1. The route adds up to two upcoming exams (date today or later, soonest first) after up to three lessons in progress. The widget draws all of them with the same row, so an exam is shown as a loop to close.
  - 2. Every row ends with "continue" with an arrow, so an exam that has not been started reads "continue". Nothing in the exam row says it has not been opened.
  - 3. The exam's context text is its raw date string (`2026-12-03`), shown after a dot, with no weekday and no "in N days". The lesson context is the course title.
  - 4. The empty text says "Lessons and exams you start will wait here until you finish them", which describes lessons only. An exam with a date shows here without being started.
  - 5. The exam row says "exam in 4 days" and its action reads "open", the lesson row keeps "continue".
  - 6. The icon differs by kind (a play circle for a lesson, a clock calendar for an exam), and both icons have no text for a screen reader, so the kind is told only by position and color. Each row carries a hidden kind word.
  - 7. The exam date test is a string compare with the UTC day key (`date >= today`), so an exam dated today in a zone ahead of UTC stays on the list until the UTC day ends, and one dated tomorrow shows from the moment the UTC day turns.
- **Data:** `OpenLoop {kind, href, title, context, at}`.
- **API and events:** `GET /api/dashboard` with `openLoops[]`.
- **UI:** the rows of the list; states: lesson, exam.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Dependencies:** DSG-010, AGD-102.
- **Acceptance:**
  - [ ] An exam row has its own action word.
  - [ ] The date shows as days left.
  - [ ] The empty text covers exams.
  - [ ] Each row names its kind for a screen reader.
  - [ ] The day rule is the same as the agenda.
- **Test plan:** component test (a lesson row and an exam row), unit (the exam date test at 23:30 UTC).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Baseline:** `[x]` the shared row, the "continue" with an arrow text, the raw date as context, the lesson only empty text and the UTC compare as read; `[ ]` an exam action word, days left and a kind word for a screen reader.
- **Arabic and RTL:** The arrow follows the end side. The raw date is replaced with a localized date.

### DSG-40401 Two exams without a course that share a row key

- **Parent / sub-features:** child of DSG-40400, children DSG-40401.1 (the key), DSG-40401.2 (the link), DSG-40401.3 (the order)
- **What it does:** Sets the identity of a row, since the key and the link are built from the kind and the path alone.
- **Rules and edge cases:**
  - 1. The React key is `loop.kind + loop.href`. For an exam with a course the link is `/courses/exam?id=<courseId>`, and for an exam with no course it is `/courses`.
  - 2. Two exams of one course share one key and one link. Two exams with no course share the key `exam/courses`. React warns about duplicate keys and may drop or repeat a row on an update.
  - 3. The schema allows both cases: `course_id` is a plain integer with no not null rule and no unique rule, and one course can have several exam dates.
  - 4. The exam page takes the course as its id, so a link for the second exam of a course opens the course's final exam and not a page for that date (the page's header comment says "Final exam (?id= course)").
  - 5. The row key carries the exam id, and the link says which exam the row is for or goes to the course page when the course has no exam page.
  - 6. A lesson key is the lesson link, which is unique per lesson, so lessons are safe.
  - 7. The rows are not sorted together. Lessons come first, and an exam due tomorrow is below three lessons from last month.
- **Data:** `OpenLoop.href`, the exam id (not in the type now).
- **API and events:** `GET /api/dashboard`.
- **UI:** the list.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40400.
- **Acceptance:**
  - [ ] Keys are unique.
  - [ ] An exam row's link says which exam it is.
  - [ ] A course with no exam page links to the course page.
  - [ ] Order puts a near exam first.
  - [ ] A test renders two exams of one course.
- **Test plan:** component test (two exams with the same course, two with none), unit (the row builder).
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/src/components/dashboard/widgets.tsx`, `packages/db/src/schema.ts`.
- **Baseline:** `[x]` the key rule, the two link forms and the schema columns as read; `[ ]` an exam id in the row, a unique key and a mixed order. Whether the exam page chooses an exam by date was not read beyond its header comment.
- **Arabic and RTL:** None.

### DSG-40402 A lesson that ranks by when it was first started

- **Parent / sub-features:** child of DSG-40400, children DSG-40402.1 (the order), DSG-40402.2 (the age), DSG-40402.3 (the reopen)
- **What it does:** Sets which in progress lessons show and in what order.
- **Rules and edge cases:**
  - 1. The query takes lessons with the status in progress, ordered by `started_at` newest first, and keeps three.
  - 2. The start time is set once, when the progress row is made. Finishing a lesson sets the completion fields and keeps the start. `reopenLesson` sets the status back to in progress and clears the completion time, and keeps the old start.
  - 3. So a lesson reopened today after a year sits below any lesson started last week, and is likely to be cut by the limit of three. The title says "pick up where you left off", while the order says "where you began".
  - 4. There is no age cap. A lesson opened once eight months ago and never touched is still a loop, and it takes a slot from a lesson the person is working on.
  - 5. The order uses the latest touch (`updated_at`), which the rows already have, and old loops fade after a set number of days or can be dismissed.
  - 6. A lesson whose course or unit was deleted does not show, because the query joins all three tables (inner joins).
  - 7. Only three show. The count in the header equals the rows fetched, so it never says "5 open" when five exist.
- **Data:** `lesson_progress.status`, `started_at`, `updated_at`.
- **API and events:** `GET /api/dashboard`.
- **UI:** the list and the header count.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts`, `packages/db/src/repos/learning.ts`.
- **Dependencies:** DSG-40401.
- **Acceptance:**
  - [ ] The order uses the latest touch.
  - [ ] A reopened lesson ranks high.
  - [ ] An old loop can fade or be dismissed.
  - [ ] The header count says when more exist.
  - [ ] A deleted course hides its lessons.
- **Test plan:** integration (three lessons, one reopened), unit (the order on seeded dates).
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts`, `packages/db/src/repos/learning.ts`.
- **Baseline:** `[x]` the order by `started_at`, the limit of 3, the inner joins and the reopen that keeps the start as read; `[ ]` an order by update time, an age cap and a dismiss. Whether `updated_at` is set on every lesson touch was not checked.
- **Arabic and RTL:** None.

### DSG-40403 A row that is one big link with a tiny word at its end

- **Parent / sub-features:** child of DSG-40400, children DSG-40403.1 (the target), DSG-40403.2 (the title), DSG-40403.3 (the motion)
- **What it does:** Sets the row's touch and reading behavior.
- **Rules and edge cases:**
  - 1. The whole row is one link with padding, so the touch target is the row. Its height is the text line plus 8 pixels above and below, which is under 44 pixels at the default text size. The badge on the review loop widget keeps a 44 pixel height, so the two widgets differ.
  - 2. The title and the context are cut with an ellipsis on one line. A long course title hides the lesson's own name or the reverse, and no tooltip shows the whole text.
  - 3. The "continue" with an arrow word is not part of the cut and always shows, which leaves less room for the title on narrow screens.
  - 4. The rows rise in one after another, only when motion is allowed, and the server renders the final state.
  - 5. The spec sets a minimum row height of 44 pixels, and lets the title wrap to two lines on narrow screens.
  - 6. The hover color has a dark theme rule. The focus ring of the link was not set in this file and follows the global style (unverified).
  - 7. The separator before the context is a middle dot, which is a non-ascii character in the source, and a screen reader says "dot" or nothing depending on the reader.
- **Data:** none new.
- **API and events:** none.
- **UI:** the list rows.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40402.
- **Acceptance:**
  - [ ] The row is at least 44 pixels tall.
  - [ ] The title can wrap or has a tooltip.
  - [ ] The end word does not squeeze the title.
  - [ ] Motion is off for reduced motion.
  - [ ] The separator is read in a sensible way.
- **Test plan:** component test (long titles at 320 pixels), manual script (tab through the rows with a screen reader).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`.
- **Baseline:** `[x]` one link per row, the truncation, the fixed end word, the vertical padding and the staggered rise as read; `[ ]` the 44 pixel height, a wrap or tooltip and a separator for readers.
- **Arabic and RTL:** The arrow and the icon swap sides in right to left. The dot is a neutral separator.

### DSG-40404 Limits of the open loops widget

- **Parent / sub-features:** child of DSG-40403, children DSG-40404.1 (scope), DSG-40404.2 (empty), DSG-40404.3 (data)
- **What it does:** Holds the limits of the list.
- **Rules and edge cases:**
  - 1. The widget fetches nothing and reads `openLoops` from the dashboard payload.
  - 2. The list has at most five rows (three lessons and two exams), and the header count shows how many came back.
  - 3. The empty state keeps the widget in the grid, so the column does not shift when the last loop is finished (the code comment cites audit S4).
  - 4. Cards, reading and notes in progress are not loops here. Only lessons and exam dates are.
  - 5. A loop cannot be dismissed, snoozed or marked done from the list.
  - 6. The widget has no settings (DSG-006).
  - 7. The Zeigarnik claim in the route comment (unfinished tasks pull attention) is a design reason and is not measured in the app.
- **Data:** none new.
- **API and events:** none new.
- **UI:** the widget.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40403, DSG-006.
- **Acceptance:**
  - [ ] No fetch in the widget.
  - [ ] The empty state keeps the layout.
  - [ ] The kinds counted are listed.
  - [ ] A dismiss exists or its absence is stated.
  - [ ] No claim about attention is shown as a fact.
- **Test plan:** component test (empty and five rows), review (read the kinds against the route).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Baseline:** `[x]` no fetch, the five row cap, the empty state and the two kinds as read; `[ ]` a dismiss and a settings contract.
- **Arabic and RTL:** No new direction rule.
