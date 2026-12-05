# 08.129 Ambient focus: a habit marked twice in one day

**Status:** reachable - `packages/core/src/habits.ts` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. `packages/core/src/habits.ts` carries `solidifying(logDates, today)`, which reads a list of marked days. A habit's mark is AMB-10103 and a missed day is AMB-11900.

### AMB-12900 A second mark on the same day

- **Parent / sub-features:** child of AMB-10103, children AMB-12900.1 (the mark), AMB-12900.2 (the stage), AMB-12900.3 (limits)
- **What it does:** Keeps one day's mark from counting twice when a user taps twice.
- **Rules and edge cases:**
  - 1. A second mark on a day already marked leaves one mark and the app never adds another.
  - 2. The stage reads one day once and the app never counts a day twice, on the rule in `solidifying`.
  - 3. The app never shows a message about the second tap.
  - 4. The app never turns a second mark into an unmark.
  - 5. A user who wants a day unmarked uses the unmark action, on the rule in AMB-10103.
  - 6. The app never counts taps on a habit.
  - 7. The app never keeps two marks for one day anywhere.
- **Data:** habits.
- **API and events:** none.
- **UI:** the habit strip.
- **Repo placement:** habits.
- **Dependencies:** AMB-10103.
- **Acceptance:**
  - [ ] One mark per day.
  - [ ] Stage counts it once.
  - [ ] No message.
  - [ ] Second tap never unmarks.
  - [ ] No counts.
- **Test plan:** unit (mark twice), check the stage.
- **Sources:** our design.
- **Baseline:** `[ ]` `solidifying(logDates, today)` in `packages/core/src/habits.ts` reads a list of marked days at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12901 A habit marked on a day the app was not open

- **Parent / sub-features:** child of AMB-12900, children AMB-12901.1 (the mark), AMB-12901.2 (the words), AMB-12901.3 (limits)
- **What it does:** Takes a mark a user adds for a day they were away, and counts it as a marked day.
- **Rules and edge cases:**
  - 1. A day marked later counts as a marked day and the app never treats it as a missed one, on the rule in AMB-11901.
  - 2. The app never asks whether the user did the habit that day.
  - 3. The app never marks a run of days at once.
  - 4. The app never fills the days between two marks.
  - 5. A mark on a day before the habit was made is not taken, on the rule in AMB-11901.
  - 6. The app never shows a line about a late mark.
  - 7. The app never counts late marks.
- **Data:** habits.
- **API and events:** none.
- **UI:** the habit strip.
- **Repo placement:** habits.
- **Dependencies:** AMB-12900.
- **Acceptance:**
  - [ ] Late mark counts.
  - [ ] Nothing asked.
  - [ ] One day per mark.
  - [ ] No filling between marks.
  - [ ] No counts.
- **Test plan:** unit (late mark), check the stage.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a late mark beyond the one in AMB-11901 at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12902 A habit marked from two devices

- **Parent / sub-features:** child of AMB-12900, children AMB-12902.1 (each device), AMB-12902.2 (the stage), AMB-12902.3 (limits)
- **What it does:** Keeps two devices' marks for one day from counting twice.
- **Rules and edge cases:**
  - 1. Two devices marking the same day leave one mark where the devices share a record and the app never adds two.
  - 2. Where the devices keep their own records, each counts its own day, on the rule in AMB-11300.
  - 3. The app never merges two devices' habit records.
  - 4. The app never shows a mark twice in one strip.
  - 5. The app never asks which device's mark to keep.
  - 6. The app never sends a mark from one device to another.
  - 7. The app never counts devices a habit was marked on.
- **Data:** habits.
- **API and events:** none.
- **UI:** the habit strip.
- **Repo placement:** habits.
- **Dependencies:** AMB-12900.
- **Acceptance:**
  - [ ] One mark where records are shared.
  - [ ] Own days where they are not.
  - [ ] No merging.
  - [ ] No mark shown twice.
  - [ ] Nothing sent.
- **Test plan:** unit (marks from two devices), check the strip.
- **Sources:** our design.
- **Baseline:** `[ ]` no habit record is shared between devices at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12903 A habit marked on the day it was made

- **Parent / sub-features:** child of AMB-12900, children AMB-12903.1 (the first day), AMB-12903.2 (the stage), AMB-12903.3 (limits)
- **What it does:** Keeps a habit's own first day countable like any other.
- **Rules and edge cases:**
  - 1. A mark on the day a habit was made counts and the app never skips that day.
  - 2. The strip starts at the day the habit was made, on the rule in AMB-11902.
  - 3. The app never marks the first day for the user.
  - 4. The stage reads the first day like any other day marked.
  - 5. The app never shows a line about a habit's first day.
  - 6. A habit made and marked in the same moment leaves one mark and the app never adds a second.
  - 7. The app never counts first day marks.
- **Data:** habits.
- **API and events:** none.
- **UI:** the habit strip.
- **Repo placement:** habits.
- **Dependencies:** AMB-12900.
- **Acceptance:**
  - [ ] First day counts.
  - [ ] Strip starts there.
  - [ ] Nothing marked for the user.
  - [ ] Stage reads it.
  - [ ] One mark only.
- **Test plan:** unit (habit made and marked today).
- **Sources:** our design.
- **Baseline:** `[ ]` `solidifying(logDates, today)` reads marked days at commit 37105ab and nothing rules on a habit's first day.
- **Arabic and RTL:** Direction independent.

### AMB-12904 What a second mark never does

- **Parent / sub-features:** child of AMB-12900, children AMB-12904.1 (no rewards), AMB-12904.2 (no report), AMB-12904.3 (limits)
- **What it does:** Keeps a habit's marks from turning into a count or a reward.
- **Rules and edge cases:**
  - 1. The app never shows a number of marks for a day and never shows a total.
  - 2. The app never gives a reward for a mark and never shows a badge.
  - 3. The app never counts marks across habits.
  - 4. The app never sends a message about a mark.
  - 5. The app never shows marks in a session's record, on the rule in AMB-9100.
  - 6. The app never compares two habits' marks.
  - 7. The help states in one sentence that a day is either marked or not.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-12900.
- **Acceptance:**
  - [ ] No numbers.
  - [ ] No rewards.
  - [ ] No messages.
  - [ ] Not in a session record.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the strip's contents.
- **Sources:** our design.
- **Baseline:** `[ ]` no reward or count path exists for a habit mark at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
