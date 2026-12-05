# 08.119 Ambient focus: a habit day left unmarked

**Status:** reachable - `packages/core/src/habits.ts` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. `packages/core/src/habits.ts` carries `solidifying(logDates, today)` with `SOLIDIFYING_THRESHOLDS` of 21 and 60, and it reads the days a habit was marked. A habit's mark is AMB-10103 and a day's total is AMB-10100.

### AMB-11900 A day that passes with no mark

- **Parent / sub-features:** child of AMB-10103, children AMB-11900.1 (the strip), AMB-11900.2 (the stage), AMB-11900.3 (limits)
- **What it does:** Shows a missed day as a day with no mark, without counting it as a break or a failure.
- **Rules and edge cases:**
  - 1. A day with no mark shows an empty place in the habit's strip and the app never shows a cross or a red mark.
  - 2. The app never fills a missed day for the user and never marks one for them.
  - 3. A missed day is left out of the days the stage reads and the app never counts it as a marked day.
  - 4. The app never resets a habit's stage to the start for a missed day.
  - 5. The app never shows a streak figure that breaks, on the rule in AMB-10103.
  - 6. The app never shows how many days a habit missed.
  - 7. The app never sends a message about a missed day.
- **Data:** habits.
- **API and events:** none.
- **UI:** the habit strip.
- **Repo placement:** habits.
- **Dependencies:** AMB-10103.
- **Acceptance:**
  - [ ] Empty place shown.
  - [ ] No red mark.
  - [ ] Never filled for the user.
  - [ ] Stage not reset.
  - [ ] No message.
- **Test plan:** unit (stage with missed days), visual check of the strip.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` works the stage out with `solidifying(logDates, today)` from the days marked at commit 37105ab.
- **Arabic and RTL:** The strip runs in the device's direction.

### AMB-11901 Marking a day after it passed

- **Parent / sub-features:** child of AMB-11900, children AMB-11901.1 (the mark), AMB-11901.2 (the stage), AMB-11901.3 (limits)
- **What it does:** Lets a user mark a day they did the habit late, and takes the mark as it is.
- **Rules and edge cases:**
  - 1. A user may mark a day that has passed and the app takes the mark, on the rule in AMB-10103.
  - 2. The stage is worked out again from the days marked and the app never keeps the old stage.
  - 3. The app never asks why a day was marked late.
  - 4. The app never marks more than one day at a time for a user.
  - 5. A mark on a future day is not taken and the app says nothing about it.
  - 6. The app never marks a day the habit did not exist on.
  - 7. The app never changes a day's mark on its own and never removes one.
- **Data:** habits.
- **API and events:** none.
- **UI:** the habit strip.
- **Repo placement:** habits.
- **Dependencies:** AMB-11900.
- **Acceptance:**
  - [ ] Late marks taken.
  - [ ] Stage worked out again.
  - [ ] Nothing asked.
  - [ ] One day per tap.
  - [ ] No future mark.
- **Test plan:** unit (stage after a late mark), check a future day.
- **Sources:** our design.
- **Baseline:** `[ ]` `solidifying(logDates, today)` reads a list of marked days at commit 37105ab and nothing limits a late mark.
- **Arabic and RTL:** Direction independent.

### AMB-11902 A habit with a week of no marks

- **Parent / sub-features:** child of AMB-11900, children AMB-11902.1 (the strip), AMB-11902.2 (the words), AMB-11902.3 (limits)
- **What it does:** Keeps a habit that went quiet readable without a warning.
- **Rules and edge cases:**
  - 1. A habit with a week of no marks shows its strip with the empty places and the app never hides the habit.
  - 2. The app never shows a line saying the habit was dropped.
  - 3. The app never moves the habit down the list for missed days.
  - 4. The app never offers to archive a habit because days were missed.
  - 5. A habit with no marks at all shows its strip from the day it was made and the app never shows days before that.
  - 6. The app never counts missed days and never shows a total.
  - 7. The app never turns a missed day into a reminder, on the rule in AMB-10103.
- **Data:** habits.
- **API and events:** none.
- **UI:** the habit strip.
- **Repo placement:** habits.
- **Dependencies:** AMB-11900.
- **Acceptance:**
  - [ ] Habit still shown.
  - [ ] No dropped line.
  - [ ] Order kept.
  - [ ] No archive offer.
  - [ ] No counts.
- **Test plan:** unit (habit with no marks), visual check of the strip.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a habit with no marks at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-11903 A stage after a missed day

- **Parent / sub-features:** child of AMB-11900, children AMB-11903.1 (the stage), AMB-11903.2 (the words), AMB-11903.3 (limits)
- **What it does:** Keeps the habit's stage honest when the days marked are not consecutive.
- **Rules and edge cases:**
  - 1. The stage is worked out from the days marked by the app's own rule and the app never counts a missed day as a marked one.
  - 2. The app never moves a habit back a stage for one missed day.
  - 3. The app never shows a stage the days marked do not give.
  - 4. The app never explains how the stage is worked out on the habit's own screen.
  - 5. A habit at the highest stage keeps it while days are marked, on the rule in `solidifying`.
  - 6. The app never shows a percentage and never shows a count of days towards the next stage.
  - 7. The app never compares two habits' stages.
- **Data:** habits.
- **API and events:** none.
- **UI:** the habit strip.
- **Repo placement:** habits.
- **Dependencies:** AMB-11900.
- **Acceptance:**
  - [ ] Stage from the days marked.
  - [ ] No step back for one day.
  - [ ] No explanation on screen.
  - [ ] No percentage.
  - [ ] No comparison.
- **Test plan:** unit (stage across a missed day), check the habit screen.
- **Sources:** our design.
- **Baseline:** `[ ]` `SOLIDIFYING_THRESHOLDS` in `packages/core/src/habits.ts` sets 21 and 60 days at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-11904 What a missed day never becomes

- **Parent / sub-features:** child of AMB-11900, children AMB-11904.1 (no blame), AMB-11904.2 (no report), AMB-11904.3 (limits)
- **What it does:** Keeps a missed day a plain gap and not a judgement on the user.
- **Rules and edge cases:**
  - 1. The app never uses a word about failing or falling behind for a missed day.
  - 2. The app never shows a colour that marks a day as bad.
  - 3. The app never counts missed days across habits and never reports one.
  - 4. The app never sends a message about habits at all.
  - 5. The app never shows a missed day in a week's bars, on the rule in AMB-10100.
  - 6. The app never puts a missed day in a summary of the user's week.
  - 7. The help states in one sentence that a day with no mark is simply a day with no mark.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-11900.
- **Acceptance:**
  - [ ] No blame words.
  - [ ] No bad colour.
  - [ ] No counts.
  - [ ] No messages.
  - [ ] Behaviour stated.
- **Test plan:** copy review of the habit screens.
- **Sources:** our design.
- **Baseline:** `[ ]` no habit copy about a missed day exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
