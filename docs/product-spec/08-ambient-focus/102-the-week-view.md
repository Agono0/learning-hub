# 08.102 Ambient focus: the week in the record

**Status:** reachable - `packages/core/src/habits.ts` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/worker/src/study-room.ts` and `packages/core/src/habits.ts`. The record view is AMB-9100; taking the record out is AMB-9800.

### AMB-10100 A week of sessions

- **Parent / sub-features:** child of AMB-9100, children AMB-10100.1 (the shape), AMB-10100.2 (what it shows), AMB-10100.3 (limits)
- **What it does:** Shows seven days of sessions in one view, so a user sees a week without adding up days.
- **Rules and edge cases:**
  - 1. The week runs from the device's own week start to its end, and the app never fixes a week to one country's start.
  - 2. Each day shows its total time in words and a bar whose height follows that total against the week's longest day.
  - 3. A day with no session draws an empty day rather than a gap in the row.
  - 4. The app never shows a weekly total as a target, a percentage or a comparison with an earlier week.
  - 5. A day whose sessions ran past midnight keeps its time on the day it started, on the rule in AMB-9702.
  - 6. The app never counts a break as time and never draws a break in the week.
  - 7. The week's bars draw from the same baseline, so two days of equal time stand the same height.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-9100.
- **Acceptance:**
  - [ ] Device's week start.
  - [ ] Totals in words and a bar.
  - [ ] Empty days drawn.
  - [ ] No target or comparison.
  - [ ] Same baseline for the bars.
- **Test plan:** unit (week build across a device with a Sunday and a Monday start), visual check of a week with one empty day.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/worker/src/study-room.ts` keeps sessions by day and has no week view; nothing draws a bar for a day's total.
- **Arabic and RTL:** The week's row reads right to left on an Arabic device and the days follow the device's first day.

### AMB-10101 A week with one long day

- **Parent / sub-features:** child of AMB-10100, children AMB-10101.1 (the scale), AMB-10101.2 (short days), AMB-10101.3 (limits)
- **What it does:** Keeps a week readable when one day holds far more time than the rest.
- **Rules and edge cases:**
  - 1. The week's bars scale to the longest day, and a day with a tenth of that time still draws a bar a reader can see.
  - 2. The app never rounds a day's total down to nothing and never hides a day whose time is small.
  - 3. A day of under a minute shows its bar at the smallest height the view draws, with its total in words.
  - 4. The app never labels the week's longest day and never marks it as a best.
  - 5. Where every day holds the same time, every bar stands the same height and the app says nothing about it.
  - 6. The app never changes the scale between two views of the same week.
  - 7. A week with no sessions draws seven empty days and one line saying so.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-10100.
- **Acceptance:**
  - [ ] Scale follows the longest day.
  - [ ] Small days still visible.
  - [ ] No best mark.
  - [ ] Scale steady between views.
  - [ ] Empty week draws seven days.
- **Test plan:** unit (bar heights across the cases), visual check of an uneven week.
- **Sources:** our design.
- **Baseline:** `[ ]` no week view exists.
- **Arabic and RTL:** Direction follows the device.

### AMB-10102 Moving between weeks

- **Parent / sub-features:** child of AMB-10100, children AMB-10102.1 (the control), AMB-10102.2 (the ends), AMB-10102.3 (limits)
- **What it does:** Lets a user look at an earlier week without a calendar or a date picker.
- **Rules and edge cases:**
  - 1. Two controls move the view one week back and one forward, and the week's days are named in the reader's language.
  - 2. The forward control is absent on the week the device is in, so a user cannot look at a week that has not happened.
  - 3. The back control stops at the week of the user's first session, and the app does not show empty weeks before it.
  - 4. The app never opens a calendar and never asks for a date to jump to.
  - 5. A week opened from the controls shows its days and its bars as the current week does, with no other difference.
  - 6. The app never remembers the week a user last looked at and always opens the current week.
  - 7. The app never counts how many weeks a user has and never shows a total across them.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-10100.
- **Acceptance:**
  - [ ] Two controls.
  - [ ] No forward past this week.
  - [ ] Back stops at the first session.
  - [ ] No date picker.
  - [ ] Opens on the current week.
- **Test plan:** unit (the ends of the range), check the forward control's absence.
- **Sources:** our design.
- **Baseline:** `[ ]` no week view exists.
- **Arabic and RTL:** The controls mirror and day names follow the device's language.

### AMB-10103 A week and the habits beside it

- **Parent / sub-features:** child of AMB-10100, children AMB-10103.1 (kept apart), AMB-10103.2 (the day), AMB-10103.3 (limits)
- **What it does:** Keeps the week's time from reading as a habit's marks, since the two count different things.
- **Rules and edge cases:**
  - 1. The week view shows sessions and never a habit's marks, on the rule in DSG-9701 for checklists and habits.
  - 2. A habit's day and a session's day are read from the same device day, and the app never shifts one to match the other.
  - 3. The app never draws a habit beside a day's bar and never links a habit to a session.
  - 4. The app never turns a session into a habit's mark and never counts a habit as time.
  - 5. Where a user keeps both, the two views stand apart and neither points at the other.
  - 6. The app never summarises a week's habits and sessions in one line.
  - 7. The app never suggests a habit from a week's sessions.
- **Data:** sessions, habits.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-10100.
- **Acceptance:**
  - [ ] Sessions only.
  - [ ] Same device day.
  - [ ] No habit beside a bar.
  - [ ] No conversion between the two.
  - [ ] No suggestion.
- **Test plan:** unit (a week with sessions and habit marks), check the two views.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` keeps habit marks by day and no view draws sessions and habits together.
- **Arabic and RTL:** Direction follows the device.

### AMB-10104 What the week view does not claim

- **Parent / sub-features:** child of AMB-10100, children AMB-10104.1 (no trend), AMB-10104.2 (no goal), AMB-10104.3 (limits)
- **What it does:** Keeps the week from being read as progress toward something.
- **Rules and edge cases:**
  - 1. The app draws no trend line, no average and no change from an earlier week.
  - 2. No copy calls a week good, strong or consistent, and the app never grades a week.
  - 3. The app never sets a weekly goal and never shows one a user did not set.
  - 4. The app never compares two weeks on one screen.
  - 5. The app never sends a weekly summary by mail, by message or in the app.
  - 6. No copy promises that the week view will help a user focus more.
  - 7. The help states in one sentence that the week view shows each day's time as a bar and a total in words.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-10100.
- **Acceptance:**
  - [ ] No trend or average.
  - [ ] No grading.
  - [ ] No weekly goal.
  - [ ] No week comparison.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no trend or summary path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no week view exists.
- **Arabic and RTL:** The sentence is translated.
