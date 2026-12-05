# 06.405 Page designer: the agenda, quote and activity widgets and what they say

**Status:** reachable - `apps/web/src/components/dashboard/widgets.tsx` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The widgets are `AgendaWidget`, `QuoteWidget`, `ActivityTimelineWidget` and `InsightsWidget` in `apps/web/src/components/dashboard/widgets.tsx`. The agenda rules are `packages/core/src/agenda.ts` and the facts are gathered in `apps/web/src/server/handlers/dashboard/route.ts`. The timeline route is `apps/web/src/server/handlers/timeline/route.ts`. The review, exam and unfinished-lesson widgets are `403-the-review-loop-widget-and-its-two-rings.md` and `404-the-pick-up-where-you-left-off-widget-and-its-exam-rows.md`. This file covers the four widgets that remain. All claims are a reading of the code and nothing was run.

### DSG-40500 An agenda with fixed priorities and a hard cut at two lessons

- **Parent / sub-features:** child of DSG-40400, children DSG-40500.1 (the order), DSG-40500.2 (the cut), DSG-40500.3 (the key)
- **What it does:** Sets what the "Today's agenda" list contains and in what order.
- **Rules and edge cases:**
  - 1. `buildAgenda` is a pure function. It turns six facts into rows: exams first (priority 0), due cards (1), up to two unfinished lessons (2), one focus block (3), the daily quest (4) and a small win (5). The sort is by priority, and rows of one priority keep the order they were made in.
  - 2. An exam with `daysLeft` below 0 is dropped. An exam today reads "today", and the others read "in N day(s)", with the word left as "day(s)" and not as a plural rule.
  - 3. Only the first two unfinished lessons are used, so a third is never shown here, while the lessons widget (404) shows more.
  - 4. The focus row shows while today's minutes are below 25, the constant `FOCUS_TARGET_MINUTES`. The target is not a setting. The widget never shows a done state for it other than the row vanishing.
  - 5. The list key in the widget is the kind plus the link. Two exam rows both link to `/courses`, so two exams that are both "exam" kind get the same key and React warns, and one may not update (the same fault as DSG-40401).
  - 6. The exam rows link to `/courses` and not to the exam, and the row has no date.
  - 7. When nothing is pending the text reads "Everything done for today, rest consolidates it." It does not tell a new person with no cards and no courses apart from a finished day, since the journal row is always there until a win is logged, so an empty list needs the journal to be done too.
- **Data:** none stored. The agenda is computed per request.
- **API and events:** the `agenda` field of the dashboard response.
- **UI:** a numbered list with the count in the header and three buttons (Review, Focus, Journal).
- **Repo placement:** `packages/core/src/agenda.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40400, DSG-010.
- **Acceptance:**
  - [ ] Exam rows have a key that includes the exam.
  - [ ] Exam rows link to their exam.
  - [ ] The day text uses a plural rule.
  - [ ] The focus target is a setting.
  - [ ] A test covers every priority and the two lesson cut.
- **Test plan:** unit (the existing agenda test plus two exams on one day and a negative days left), component test (two exam rows, watch for key warnings).
- **Sources:** `packages/core/src/agenda.ts`, `packages/core/tests/agenda.test.ts`, `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Baseline:** `[x]` the six priorities, the two lesson cut, the 25 minute constant and the key made from kind and link as read; `[ ]` an exam key, a plural rule and a focus setting. Whether the duplicate key warning shows was not run.
- **Arabic and RTL:** The numbers use a middle dot after the index. The arrow and dot are decoration and the day text is translated with a plural rule that has six forms in Arabic.

### DSG-40501 The "Everything done" line for a day that has not started

- **Parent / sub-features:** child of DSG-40500, children DSG-40501.1 (the empty), DSG-40501.2 (the day), DSG-40501.3 (the buttons)
- **What it does:** Sets what the agenda says when it has no rows.
- **Rules and edge cases:**
  - 1. The empty text is fixed. Because the journal row stays until a win is logged, the text shows only after a win is logged, so it always means a day with a journal entry.
  - 2. A person with a journal entry and nothing else due (no cards, no exams, 25 focus minutes) sees it, even if they never added a course.
  - 3. The "day" for the journal and focus facts is the UTC day, per the comment in the dashboard handler (the ADR 0004 note). In Cairo, a win logged at 01:00 local belongs to the day before for about two hours of the morning, so "Log a small win" can come back after midnight local time. The reading is from the comment and the handler's day key. It was not run.
  - 4. The three buttons below the list show in both states and always go to the same three pages.
  - 5. The date used for the agenda is the server's own day key, and the browser's local day is not sent.
  - 6. A request carries the local day, and the handler uses it for these facts (a proposal that also covers DSG-40300).
  - 7. A finished day has a different line from a day with nothing set up. The second links to the starter courses (a proposal).
- **Data:** none.
- **API and events:** the dashboard request would take a `day` value (proposal).
- **UI:** the empty line and the buttons.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40500, DSG-40300.
- **Acceptance:**
  - [ ] The local day is used for the facts.
  - [ ] A new person sees a setup line.
  - [ ] A finished day keeps the current line.
  - [ ] The buttons are the same in both states.
  - [ ] A test covers 01:00 local.
- **Test plan:** unit (a handler test with a Cairo day), manual script (log a win at 00:30 local and reload).
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Baseline:** `[x]` the fixed empty line, the three buttons and the UTC day key as read; `[ ]` a local day and a setup line. The midnight case is a reading, not run.
- **Arabic and RTL:** The line is translated, and "rest consolidates it" needs a natural Arabic phrase and not a word for word one.

### DSG-40502 A daily quote picked by a hash of the UTC date

- **Parent / sub-features:** child of DSG-40500, children DSG-40502.1 (the pick), DSG-40502.2 (the seed), DSG-40502.3 (the text)
- **What it does:** Sets which quote the "Daily quote" widget shows and how an empty library is filled.
- **Rules and edge cases:**
  - 1. The handler lists up to 500 quotes and picks the one at `hashString(today)` modulo the count. The same day gives the same quote on every device with the same list.
  - 2. When a quote is added or deleted the count changes and so does the pick, so the quote can change in the middle of a day. The hash is of the date alone.
  - 3. A library over 500 quotes is cut at the first 500 in the order the list returns, and the rest can never show. The order was not read here (unverified).
  - 4. The empty state offers one button, "Load starter quotes and mnemonics", which posts `seedCore: true` to `/api/starter`. The button text says quotes and mnemonics, and the toast says "Curated quotes and Major/PAO mnemonics loaded". A person who wants only quotes cannot get only quotes.
  - 5. On success the dashboard query is refreshed. On failure the toast shows the error message from the server as is.
  - 6. The quote and the author are text, shown inside curly quotes with a dash. The context after the author is optional. An author with no name shows a dash and nothing after it.
  - 7. The widget has no refresh, no favorite and no link to the quotes page. A person who dislikes today's quote cannot skip it (a proposal for a skip that is held in a setting, not specced here).
- **Data:** the `quotes` table, read only here.
- **API and events:** the `quote` field of the dashboard response, `POST /api/starter`.
- **UI:** a block quote, or the empty state with a button.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Dependencies:** DSG-40500, LOK-701.
- **Acceptance:**
  - [ ] The pick does not move when a quote is added.
  - [ ] The library is not cut at 500.
  - [ ] The seed button says what it loads.
  - [ ] A quote with no author has no dash.
  - [ ] A test covers add and delete on one day.
- **Test plan:** unit (the pick for a fixed date before and after an add), manual script (seed an empty library, then add a quote and reload).
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Baseline:** `[x]` the 500 limit, the hash modulo pick, the single seed button and the two toasts as read; `[ ]` a stable pick, a quotes only seed and a missing author rule. The order of the list was not read.
- **Arabic and RTL:** A quote in Arabic is shown with its own direction on the block. The curly marks are replaced by the marks of the quote's language, and the dash sits at the start side.

### DSG-40503 An activity stream that shows 12 rows of a week and says "just now" forever

- **Parent / sub-features:** child of DSG-40500, children DSG-40503.1 (the fetch), DSG-40503.2 (the rows), DSG-40503.3 (the stamps)
- **What it does:** Sets what the Activity widget loads and how it labels time.
- **Rules and edge cases:**
  - 1. The widget asks for `/api/timeline?days=7` with a stale time of 30 seconds. The route accepts 1 to 31 days and falls back to 14. The widget never asks for more than 7.
  - 2. The first 12 entries show, and "Show all N" reveals the rest. There is no paging, so the length is whatever the 7 days hold. A busy week of reviews can fill the list. The route does not state a cap on entries (unverified, the db function was not read here).
  - 3. The stamp is computed in `relativeStamp` from the clock at render: under a minute reads "just now", under an hour "Nm ago", under a day "Nh ago", and older shows the short weekday. It is not redone on a timer, so a row that says "just now" stays that way until another render.
  - 4. Two entries can have the same time and index only through the key `at` plus the position, so the key is stable while the list is not reordered, and shifts when a new entry arrives at the top.
  - 5. Each kind has its own icon and color, and an unknown kind falls back to a neutral one.
  - 6. A failed fetch shows a danger callout with the message, a loading state shows three skeleton lines, and an empty week shows a line that names reviews, focus sessions and planted trees.
  - 7. The weekday label for rows older than a day has no date, so a row from six days ago and a row from yesterday are told apart only by the weekday word, and rows from 7 days ago repeat today's weekday.
- **Data:** none stored. The stream is merged from the ledgers (reviews, XP, focus, trees, coins, friction).
- **API and events:** `GET /api/timeline?days=7`.
- **UI:** a list with an icon, a stamp, a title and a detail, and a "Show all" button.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/timeline/route.ts`.
- **Dependencies:** DSG-40500.
- **Acceptance:**
  - [ ] The stamp updates on a minute timer.
  - [ ] Rows older than 6 days show a date.
  - [ ] The key does not shift on a new entry.
  - [ ] The route states a cap.
  - [ ] A test covers the four stamp ranges.
- **Test plan:** unit (the stamp function at 59 seconds, 59 minutes, 23 hours and 8 days), manual script (leave the page open for ten minutes).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/timeline/route.ts`.
- **Baseline:** `[x]` the 7 day query, the 12 row cut, the four stamp ranges, the three states and the position based key as read; `[ ]` a timer, a date for old rows and a cap. The db function behind the route was not read.
- **Arabic and RTL:** The stamps are translated with a plural rule, the weekday uses the locale, and the icon sits at the start side.

### DSG-40504 Insights that show one sentence and hide the rest

- **Parent / sub-features:** child of DSG-40503, children DSG-40504.1 (the pick), DSG-40504.2 (the gate), DSG-40504.3 (the text)
- **What it does:** Sets which insight the "What helps you" widget shows.
- **Rules and edge cases:**
  - 1. The widget fetches `/api/insights` with a stale time of five minutes, and takes the first insight whose correlation `r` is not null and has an absolute value of 0.3 or more. The first one in the list wins, and the list is not sorted by size in the widget, so a weak 0.31 that comes first hides a strong 0.8 behind it. The order from the route was not read (unverified).
  - 2. Only the statement shows. The widget does not show `r`, the number of days behind it or a warning that a correlation is not a cause. The statement text comes from the route.
  - 3. The empty text, "Keep logging sleep, exercise and mood", shows both for a person who has not logged and for a person whose correlations are all below 0.3. The second person is told to keep logging when nothing more would help.
  - 4. A failed fetch shows a danger callout, and a loading state shows one skeleton line.
  - 5. The link "all insights" goes to the analytics page, the same as the Activity widget.
  - 6. The widget picks the strongest absolute `r` and not the first.
  - 7. The widget shows the count of days behind a statement and the words "may not be a cause" (a proposal that depends on what the route returns).
- **Data:** none stored.
- **API and events:** `GET /api/insights`.
- **UI:** a heading, a link and one sentence.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40503, LSI-602.
- **Acceptance:**
  - [ ] The strongest insight is shown.
  - [ ] The sample size is shown.
  - [ ] A "not a cause" note is shown.
  - [ ] The weak-only case has its own text.
  - [ ] A test covers an unsorted list.
- **Test plan:** component test (an unsorted list with 0.31 first), manual script (a week with a weak correlation only).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`.
- **Baseline:** `[x]` the 0.3 gate, the first match pick, the one sentence and the single empty text as read; `[ ]` the strongest pick, a sample size and a weak-only text. The route's order was not read.
- **Arabic and RTL:** The statement is shown as the route returns it and its language depends on the route. Numbers use locale digits.
