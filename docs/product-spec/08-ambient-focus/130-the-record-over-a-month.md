# 08.130 Ambient focus: the record over a month

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Sessions are kept in `apps/worker/src/study-room.ts`. A day's total is AMB-10100, a week's bars are AMB-10100 and the record view is AMB-9100.

### AMB-13000 A month of days in one view

- **Parent / sub-features:** child of AMB-9100, children AMB-13000.1 (the view), AMB-13000.2 (the figures), AMB-13000.3 (limits)
- **What it does:** Shows a month's days at a glance without a second kind of figure.
- **Rules and edge cases:**
  - 1. A month shows one mark per day in the app's own steps and the app never shows a bar per session.
  - 2. A day's mark follows its own total and the app never shows a figure inside the mark.
  - 3. The app never shows a month's own total across all its days.
  - 4. A day with no sessions shows an empty mark and the app never shows a zero.
  - 5. The app never fills a day the user did not run a session on.
  - 6. The app never compares one month with another.
  - 7. The app never shows a streak figure beside the month, on the rule in AMB-10103.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-9100.
- **Acceptance:**
  - [ ] One mark per day.
  - [ ] No figure in a mark.
  - [ ] No month total.
  - [ ] Empty marks for empty days.
  - [ ] No comparison.
- **Test plan:** unit (month view for a month with gaps), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps sessions at commit 37105ab and no month view exists.
- **Arabic and RTL:** The month follows the device's direction.

### AMB-13001 A month that starts mid week

- **Parent / sub-features:** child of AMB-13000, children AMB-13001.1 (the rows), AMB-13001.2 (the first week), AMB-13001.3 (limits)
- **What it does:** Keeps a month's days lined up with the weekdays the device uses.
- **Rules and edge cases:**
  - 1. A month's first row starts on the device's own first weekday and the app never pads it with another month's days.
  - 2. A month with a partial first week shows the days it has and the app never shows an empty mark for a day outside it.
  - 3. The app never moves a day to make the rows even.
  - 4. The app never shows a weekday name twice in one month.
  - 5. A day in the last partial week keeps its own mark, on the rule in AMB-13000.
  - 6. The app never shows a week number.
  - 7. The app never counts the days in a month.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-13000.
- **Acceptance:**
  - [ ] Device's first weekday used.
  - [ ] No padding.
  - [ ] Days never moved.
  - [ ] Last week kept.
  - [ ] No week numbers.
- **Test plan:** unit (month starting on each weekday).
- **Sources:** our design.
- **Baseline:** `[ ]` no month view exists at commit 37105ab.
- **Arabic and RTL:** The rows follow the device's direction.

### AMB-13002 A month's marks in Arabic

- **Parent / sub-features:** child of AMB-13000, children AMB-13002.1 (the rows), AMB-13002.2 (the figures), AMB-13002.3 (limits)
- **What it does:** Keeps a month readable in a right to left language, with the figures the device's own.
- **Rules and edge cases:**
  - 1. A month's rows run right to left in Arabic and the app never forces them the other way.
  - 2. A weekday name is the device's own and the app never shows two languages in one row.
  - 3. A figure inside a day's own line uses the device's numerals and the app never shows a second set.
  - 4. The app never mixes a direction mark into a month.
  - 5. The app never reverses the order of days within a week.
  - 6. The app never shows a month's name in two languages.
  - 7. The app never translates a month's name after it is shown.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-13000.
- **Acceptance:**
  - [ ] Rows right to left.
  - [ ] Device's weekday names.
  - [ ] Device's numerals.
  - [ ] No direction marks.
  - [ ] Day order kept.
- **Test plan:** visual check of a month in both languages.
- **Sources:** our design, with direction handling recorded in `cldr-arabic-numbers-dates-bidi-04.md`.
- **Baseline:** `[ ]` no month view exists at commit 37105ab.
- **Arabic and RTL:** This entry is the direction case.

### AMB-13003 A month and the sessions behind a mark

- **Parent / sub-features:** child of AMB-13000, children AMB-13003.1 (the mark), AMB-13003.2 (the day), AMB-13003.3 (limits)
- **What it does:** Keeps a month's marks a way into a day and not a second record.
- **Rules and edge cases:**
  - 1. A mark opens that day's own record and the app never opens a session straight from a month.
  - 2. The day shows its sessions in their own order, on the rule in AMB-9100.
  - 3. The app never shows a session's own scene in the month view.
  - 4. The app never shows a session's note in the month view.
  - 5. The app never sums a day's sessions in the month view beyond its own mark.
  - 6. The app never counts how often a mark is opened.
  - 7. The app never shows a month's mark for a day that is not in the month.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-13000.
- **Acceptance:**
  - [ ] Mark opens the day.
  - [ ] Sessions in their order.
  - [ ] No scene shown.
  - [ ] No note shown.
  - [ ] No counts.
- **Test plan:** unit (month mark opens a day), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no month view exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13004 What a month view never does

- **Parent / sub-features:** child of AMB-13000, children AMB-13004.1 (no summary), AMB-13004.2 (no report), AMB-13004.3 (limits)
- **What it does:** Keeps a month a picture of days and not a judgement or a message.
- **Rules and edge cases:**
  - 1. The app never shows a summary of a month in words.
  - 2. The app never shows a month's average or its busiest day.
  - 3. The app never shows a missed day in a colour, on the rule in AMB-11904.
  - 4. The app never sends a message about a month.
  - 5. The app never keeps a month's marks for a report.
  - 6. The app never shows a month's marks to a reader of a shared page.
  - 7. The help states in one sentence that the record shows each day's own time.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-13000.
- **Acceptance:**
  - [ ] No summary.
  - [ ] No averages.
  - [ ] No colour for a missed day.
  - [ ] No messages.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the month view's words.
- **Sources:** our design.
- **Baseline:** `[ ]` no month view exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
