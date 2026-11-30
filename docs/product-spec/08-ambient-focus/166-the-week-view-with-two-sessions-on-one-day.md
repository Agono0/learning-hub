# 08.166 Ambient focus: the week view with two sessions on one day

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The week view is AMB-10200 and the week's total is AMB-13700. Sessions are read through `packages/db/src/repos/focus-extras.ts`.

### AMB-16600 The week view with two sessions on one day

- **Parent / sub-features:** child of AMB-10200, children AMB-16600.1 (the day), AMB-16600.2 (the totals), AMB-16600.3 (limits)
- **What it does:** Shows a day with two sessions as one day with their time added, not as two days.
- **Rules and edge cases:**
  - 1. A day with two sessions shows one column with both sessions' time added and the app never shows two columns.
  - 2. The app counts both sessions in the week's total and the app never counts one twice, on the rule in AMB-13700.
  - 3. The app keeps each session's own scene out of the week view and the app never lists scenes there.
  - 4. The app never shows the day's time as an average of the two.
  - 5. The app never merges the two sessions into one record, on the rule in AMB-4200.
  - 6. The app never shows a line about two sessions.
  - 7. The app keeps the day's own mark from its habit apart from the sessions' time, on the rule in AMB-13200.
- **Data:** none stored; the view is computed from sessions.
- **API and events:** none.
- **UI:** the week view; states: one session, two sessions.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`, week view (path unknown at 37105ab).
- **Dependencies:** AMB-10200, AMB-13700, AMB-4200.
- **Acceptance:**
  - [ ] One column per day.
  - [ ] Both sessions counted.
  - [ ] Not counted twice.
  - [ ] No average.
  - [ ] Records kept apart.
- **Test plan:** unit (two sessions in a day), manual script (run two sessions on one day and open the week).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds session rows at commit 37105ab and no rule covers the week view's day with two.
- **Arabic and RTL:** The week runs in the app's own direction and the app never reverses the order of days for a language.

### AMB-16601 Two sessions that overlap in the week view

- **Parent / sub-features:** child of AMB-16600, children AMB-16601.1 (the overlap), AMB-16601.2 (the day), AMB-16601.3 (limits)
- **What it does:** Keeps a day's time right when two sessions overlap on two devices.
- **Rules and edge cases:**
  - 1. Two sessions that overlap count the overlapped time once and the app never adds it twice, on the rule in AMB-7700.
  - 2. The app keeps both sessions in the record and the app never deletes one.
  - 3. The app never shows the day as longer than twenty four hours.
  - 4. The app never merges the overlapped part into one session's row.
  - 5. The app never shows a line about overlapping sessions.
  - 6. The app keeps the week's total right for the overlap, on the rule in AMB-13700.
  - 7. The app never counts the overlap as a break.
- **Data:** session start and end times per row.
- **API and events:** none.
- **UI:** the week view; states: overlapping sessions.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-16600, AMB-7700, AMB-13700.
- **Acceptance:**
  - [ ] Overlap counted once.
  - [ ] Both records kept.
  - [ ] Day not over a day long.
  - [ ] Total right.
  - [ ] No line shown.
- **Test plan:** unit (overlapping sessions), manual script (run two sessions on two devices at once).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers overlapping sessions at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16602 A day with a session and a break in the week view

- **Parent / sub-features:** child of AMB-16600, children AMB-16602.1 (the break), AMB-16602.2 (the day), AMB-16602.3 (limits)
- **What it does:** Keeps break time out of a day's working time in the week view.
- **Rules and edge cases:**
  - 1. A day's break time stays out of its working time and the app never adds it to the column, on the rule in AMB-8800.
  - 2. The app never hides a break so the day looks longer than it was.
  - 3. The app keeps the day's working time and its break time apart in the week's total.
  - 4. The app never shows a break as a session in the week view.
  - 5. The app never counts a break in the week's total of sessions.
  - 6. The app never shows a line about a day with a break.
  - 7. The app keeps the day's own habit mark right whether or not it had a break, on the rule in AMB-13200.
- **Data:** break rows per session.
- **API and events:** none.
- **UI:** the week view; states: session only, session with a break.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-16600, AMB-8800, AMB-13200.
- **Acceptance:**
  - [ ] Break time excluded.
  - [ ] Nothing hidden.
  - [ ] Times kept apart.
  - [ ] Break not a session.
  - [ ] Habit mark right.
- **Test plan:** unit (day with a break), manual script (run a session with a break and open the week).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a break in the week view at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16603 A day with a session the user deleted

- **Parent / sub-features:** child of AMB-16600, children AMB-16603.1 (the delete), AMB-16603.2 (the week), AMB-16603.3 (limits)
- **What it does:** Takes a deleted session out of the week without changing the days around it.
- **Rules and edge cases:**
  - 1. A session the user deletes leaves the week view and the app never shows it again.
  - 2. The app lowers the week's total by that session's time and the app never leaves the old number.
  - 3. The app keeps the other session on the same day and the app never removes it.
  - 4. The app never changes a neighbouring day's column for a delete.
  - 5. The app never asks the user to confirm a session delete twice.
  - 6. The app never shows a line after a delete.
  - 7. The app keeps the day's habit mark as it was, on the rule in AMB-13200.
- **Data:** the session row removed.
- **API and events:** DELETE `/api/focus/sessions/:id`.
- **UI:** the week view; states: before, after a delete.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-16600, AMB-13200.
- **Acceptance:**
  - [ ] Session gone.
  - [ ] Total lowered.
  - [ ] Other session kept.
  - [ ] No line shown.
  - [ ] Habit mark kept.
- **Test plan:** unit (delete a session), manual script (delete one of two sessions and open the week).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a deleted session in the week view at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16604 What the week view never does

- **Parent / sub-features:** child of AMB-16600, children AMB-16604.1 (no comparison), AMB-16604.2 (no report), AMB-16604.3 (limits)
- **What it does:** Keeps the week view from ranking days, comparing people or reporting the user.
- **Rules and edge cases:**
  - 1. The week view never marks a day as good or bad and the app never shows a goal line.
  - 2. The app never compares a user's week with another person's, on the rule in AMB-3600.
  - 3. The app never shows an average across weeks beside a day.
  - 4. The app never reports a week and never counts how often a user opens it.
  - 5. The app never tells a focus partner how long a user worked this week.
  - 6. The app never shows a week in a study room's shared display, on the rule in AMB-2200.
  - 7. The help states in one sentence that the week view adds a day's sessions together.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-16600, AMB-3600, AMB-2200.
- **Acceptance:**
  - [ ] No good or bad marks.
  - [ ] No comparison.
  - [ ] No average.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open the week view and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what the week view may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
