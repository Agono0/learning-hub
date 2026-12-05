# 08.198 Ambient focus: the record after a change of timezone

**Status:** reachable - `packages/core/src/weekly.ts` exists and the import graph reaches it; `packages/core/tests/weekly.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The session's record is stored through `packages/db/src/repos/focus-extras.ts` and the week's totals in `packages/core/src/weekly.ts`. A habit's own day is AMB-16900.

### AMB-19800 The record after the user flies to another timezone

- **Parent / sub-features:** child of AMB-13000, children AMB-19800.1 (the moments), AMB-19800.2 (the days), AMB-19800.3 (limits)
- **What it does:** Keeps a session's own moments as they happened and draws the days around them in the timezone the user is in now.
- **Rules and edge cases:**
  - 1. A session keeps the moment it started and the app never moves that moment when the user changes timezone.
  - 2. The day a session is shown under follows the timezone the user is in now, and the app never keeps the day it had before the flight.
  - 3. The app never splits a session across two days because of a change of timezone.
  - 4. The session's own length is the length the user focused and the app never adds or removes an hour because of the flight.
  - 5. The app never shows a session as having happened in the future because the user flew east.
  - 6. The app never asks the user which timezone a session belongs to.
  - 7. A record exported before the flight keeps the days it was exported with, on the rule in AMB-19804.
- **Data:** each session's own start and end moments.
- **API and events:** none.
- **UI:** the record view; states: before the flight, after.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts` for the record; `packages/core/src/weekly.ts` for the week's totals.
- **Dependencies:** AMB-13000.
- **Acceptance:**
  - [ ] Moments kept.
  - [ ] Day follows the current timezone.
  - [ ] Session not split.
  - [ ] Length kept.
  - [ ] Nothing in the future.
- **Test plan:** unit (day from a moment in two timezones), manual script (change the device timezone and open the record).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the record at commit 37105ab and no rule covers a change of timezone.
- **Arabic and RTL:** The record's dates follow the user's own setting and direction.

### AMB-19801 A session that straddles midnight in two timezones

- **Parent / sub-features:** child of AMB-19800, children AMB-19801.1 (the midnight), AMB-19801.2 (the totals), AMB-19801.3 (limits)
- **What it does:** Puts a session that crosses midnight under the day it started in, whatever timezone the user is in now.
- **Rules and edge cases:**
  - 1. A session that crosses midnight belongs to the day it started and the app never splits its minutes across two days.
  - 2. A session that crosses midnight in the timezone the user flew to belongs to the day it started there, and the app never moves it back.
  - 3. The app never counts a session in two days' totals, on the rule in AMB-19802.
  - 4. The app never moves a session to the day it ended when the start is on the day before.
  - 5. A session started a minute before midnight and ended after it shows under the first day with its whole length.
  - 6. The app never shows a session twice when a day's totals are drawn.
  - 7. The app never writes the midnight moment into the session's own record.
- **Data:** each session's own start moment.
- **API and events:** none.
- **UI:** the record view; states: one day, midnight crossed.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts` for the record; `packages/core/src/weekly.ts` for the totals.
- **Dependencies:** AMB-19800.
- **Acceptance:**
  - [ ] Start day used.
  - [ ] Minutes not split.
  - [ ] Counted once.
  - [ ] Whole length shown.
  - [ ] No midnight in the record.
- **Test plan:** unit (session across midnight), manual script (run a session over midnight and read both days).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a session across midnight at commit 37105ab; the record is in `packages/db/src/repos/focus-extras.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-19802 The day's totals after a timezone change

- **Parent / sub-features:** child of AMB-19800, children AMB-19802.1 (the totals), AMB-19802.2 (the week), AMB-19802.3 (limits)
- **What it does:** Draws a day's and a week's totals from the sessions' own moments, so a timezone change moves the days and never the minutes.
- **Rules and edge cases:**
  - 1. A day's total adds the sessions that started in that day and the app never adds a session from the day beside it.
  - 2. The week's total is the sum of its days and the app never computes it from a different set of sessions.
  - 3. A timezone change moves which sessions fall in a day and the app never changes their minutes.
  - 4. The app never shows a total that disagrees with the sessions listed under it.
  - 5. A day with no sessions shows no total and the app never draws a zero bar.
  - 6. The app never rewrites a stored total when the timezone changes and draws it again from the sessions.
  - 7. A week that loses or gains a session at its edge keeps the other days as they were.
- **Data:** the sessions' own start moments and lengths.
- **API and events:** none.
- **UI:** the record view; states: day, week.
- **Repo placement:** `packages/core/src/weekly.ts` for the week's totals; db repo `packages/db/src/repos/focus-extras.ts` for the sessions.
- **Dependencies:** AMB-19800, AMB-19801.
- **Acceptance:**
  - [ ] Total matches the listed sessions.
  - [ ] Week is the sum of days.
  - [ ] Minutes unchanged.
  - [ ] No zero bar.
  - [ ] Redrawn, not rewritten.
- **Test plan:** unit (day totals in two timezones), manual script (change the timezone and compare a day's total).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/weekly.ts` holds the week's totals at commit 37105ab and no rule covers a timezone change.
- **Arabic and RTL:** The totals' numbers follow the user's own setting.

### AMB-19803 A habit's day after the change

- **Parent / sub-features:** child of AMB-19800, children AMB-19803.1 (the habit), AMB-19803.2 (the user), AMB-19803.3 (limits)
- **What it does:** Keeps a habit's own day in step with the sessions the record shows after a timezone change.
- **Rules and edge cases:**
  - 1. A habit marked by a session keeps its mark when the timezone changes and the app never unmarks it.
  - 2. The day a habit's mark falls on follows the session's own start, on the rule in AMB-19801.
  - 3. The app never marks a habit twice because a session moved between days.
  - 4. The app never marks a habit for a day the record shows with no sessions, on the rule in AMB-16900.
  - 5. A habit's own streak is drawn from the days the record shows and the app never keeps a streak the record no longer supports.
  - 6. The app never tells the user their streak broke because of a flight.
  - 7. The app never asks the user to confirm a habit's day after a change.
- **Data:** the habit's own marks and the sessions behind them.
- **API and events:** none.
- **UI:** the habit view; states: marked, unmarked.
- **Repo placement:** db repo `packages/db/src/repos/habits.ts` for the habit's marks; `packages/core/src/weekly.ts` for the days.
- **Dependencies:** AMB-19801, AMB-16900.
- **Acceptance:**
  - [ ] Mark kept.
  - [ ] Day follows the session.
  - [ ] Not marked twice.
  - [ ] Streak matches the record.
  - [ ] Nothing asked.
- **Test plan:** unit (habit mark after a timezone change), manual script (mark a habit, change the timezone, open the habit).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/habits.ts` holds the habit's marks at commit 37105ab and no rule covers a timezone change.
- **Arabic and RTL:** The habit's days follow the user's own setting.

### AMB-19804 A record exported in another timezone

- **Parent / sub-features:** child of AMB-19800, children AMB-19804.1 (the export), AMB-19804.2 (the user), AMB-19804.3 (limits)
- **What it does:** Writes an export with the timezone its days were drawn in, so the days can be read back the same way.
- **Rules and edge cases:**
  - 1. An export names the timezone its days were drawn in and the app never leaves it out.
  - 2. The export's moments are written as they happened and the app never shifts them into the timezone of the day.
  - 3. The app never writes a day's total that disagrees with the sessions in the export.
  - 4. An export taken after a change of timezone uses the timezone the user is in now and the app never mixes two timezones in one file.
  - 5. The app never changes a record already exported, on the rule in AMB-19800.
  - 6. The app never exports the user's own notes with the moments unless they ask for them, on the rule in AMB-18900.
  - 7. An export that fails leaves the record as it was and the app never writes a partial file.
- **Data:** the sessions and the timezone the export was drawn in.
- **API and events:** none.
- **UI:** the export control; states: one timezone, none.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts` for the record; `packages/core/src/weekly.ts` for the days.
- **Dependencies:** AMB-19800, AMB-18900.
- **Acceptance:**
  - [ ] Timezone named.
  - [ ] Moments as they happened.
  - [ ] Totals match.
  - [ ] One timezone per file.
  - [ ] No partial file.
- **Test plan:** unit (export header), manual script (export, change timezone, export again and compare).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an export's timezone at commit 37105ab; the record is in `packages/db/src/repos/focus-extras.ts`.
- **Arabic and RTL:** The export's own dates follow the user's setting.
