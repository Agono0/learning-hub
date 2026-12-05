# 08.132 Ambient focus: a session's record and a habit's day

**Status:** reachable - `packages/core/src/habits.ts` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Habits are in `packages/core/src/habits.ts`, a session's record is AMB-9100 and a habit's mark is AMB-10103. Nothing links a session to a habit at this commit.

### AMB-13200 A session and a habit on the same day

- **Parent / sub-features:** child of AMB-9100, children AMB-13200.1 (the mark), AMB-13200.2 (the record), AMB-13200.3 (limits)
- **What it does:** Keeps a session from marking a habit on the user's behalf.
- **Rules and edge cases:**
  - 1. A session never marks a habit and the app never marks one when a session ends.
  - 2. The app never offers to mark a habit from a session's screen.
  - 3. A user marks a habit themselves, on the rule in AMB-10103.
  - 4. A session's record never shows a habit's name.
  - 5. A habit's strip never shows a session's own time.
  - 6. The app never counts sessions and marks together.
  - 7. The app never asks whether a session counts for a habit.
- **Data:** sessions, habits.
- **API and events:** none.
- **UI:** the record view, the habit strip.
- **Repo placement:** session record.
- **Dependencies:** AMB-9100.
- **Acceptance:**
  - [ ] No mark from a session.
  - [ ] Nothing offered.
  - [ ] Habit names kept out of the record.
  - [ ] No counts.
  - [ ] Nothing asked.
- **Test plan:** unit (habit state after a session), visual check of both screens.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` works a habit's stage out with `solidifying(logDates, today)` at commit 37105ab and nothing links a session to it.
- **Arabic and RTL:** Direction independent.

### AMB-13201 A day with a session and no habit mark

- **Parent / sub-features:** child of AMB-13200, children AMB-13201.1 (the strip), AMB-13201.2 (the words), AMB-13201.3 (limits)
- **What it does:** Keeps a day with a session and no mark as a day with no mark.
- **Rules and edge cases:**
  - 1. A day with a session and no mark shows an empty place in the habit's strip, on the rule in AMB-11900.
  - 2. The app never fills the mark because a session ran.
  - 3. The app never shows a line that a session ran on an unmarked day.
  - 4. The app never compares a session's time with a habit's mark.
  - 5. The app never treats a session as a reason to show the habit first.
  - 6. The app never counts unmarked days with sessions.
  - 7. The app never sends a message about an unmarked day, on the rule in AMB-11904.
- **Data:** sessions, habits.
- **API and events:** none.
- **UI:** the habit strip.
- **Repo placement:** habits.
- **Dependencies:** AMB-13200.
- **Acceptance:**
  - [ ] Empty place shown.
  - [ ] Nothing filled.
  - [ ] No line about the session.
  - [ ] No comparison.
  - [ ] No messages.
- **Test plan:** unit (strip after a session on an unmarked day).
- **Sources:** our design.
- **Baseline:** `[ ]` `solidifying(logDates, today)` reads marked days at commit 37105ab and no session feeds it.
- **Arabic and RTL:** Direction independent.

### AMB-13202 A habit mark with no session

- **Parent / sub-features:** child of AMB-13200, children AMB-13202.1 (the record), AMB-13202.2 (the words), AMB-13202.3 (limits)
- **What it does:** Keeps a marked day from showing a session the user never ran.
- **Rules and edge cases:**
  - 1. A day marked with no session shows no session in its record and the app never shows a zero.
  - 2. The app never shows a session for a marked day.
  - 3. The app never treats a mark as a session.
  - 4. The record's own view shows the day as empty, on the rule in AMB-13000.
  - 5. The app never fills a day's total from a habit.
  - 6. The app never counts marked days without sessions.
  - 7. The app never shows a line about a mark in a day's record.
- **Data:** sessions, habits.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-13200.
- **Acceptance:**
  - [ ] No session shown.
  - [ ] No zero shown.
  - [ ] Mark never read as a session.
  - [ ] Total not filled.
  - [ ] No counts.
- **Test plan:** unit (record for a marked day with no session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule ties a habit mark to a day's total at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13203 A habit and a session in a week's view

- **Parent / sub-features:** child of AMB-13200, children AMB-13203.1 (the bars), AMB-13203.2 (the strip), AMB-13203.3 (limits)
- **What it does:** Keeps a week's bars and a habit's strip in their own places rather than one picture.
- **Rules and edge cases:**
  - 1. A week's bars show sessions and nothing about habits, on the rule in AMB-10100.
  - 2. A habit's strip shows marks and nothing about sessions.
  - 3. The app never draws both in one picture.
  - 4. The app never shows a mark on a week's bar.
  - 5. The app never shows a session's time in a habit's strip.
  - 6. The app never orders a week's days by their marks.
  - 7. The app never counts days with both.
- **Data:** sessions, habits.
- **API and events:** none.
- **UI:** the record view, the habit strip.
- **Repo placement:** session record.
- **Dependencies:** AMB-13200.
- **Acceptance:**
  - [ ] Bars show sessions only.
  - [ ] Strip shows marks only.
  - [ ] Never one picture.
  - [ ] No marks on bars.
  - [ ] No counts.
- **Test plan:** visual check of both views side by side.
- **Sources:** our design.
- **Baseline:** `[ ]` no combined view exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13204 What the link between them never becomes

- **Parent / sub-features:** child of AMB-13200, children AMB-13204.1 (no rule), AMB-13204.2 (no report), AMB-13204.3 (limits)
- **What it does:** Keeps the app from inventing a rule about which sessions count for which habit.
- **Rules and edge cases:**
  - 1. The app never works out a habit from a session's length and never sets a minimum time.
  - 2. The app never marks a habit for a session over a time it chose.
  - 3. The app never asks the user to set a time for a habit.
  - 4. The app never shows a line about sessions and habits together.
  - 5. The app never sends anything about a habit with a session's record.
  - 6. The app never counts how many sessions ran on marked days.
  - 7. The help states in one sentence that a habit is marked by the user and a session is recorded on its own.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-13200.
- **Acceptance:**
  - [ ] No minimum time.
  - [ ] Nothing marked by the app.
  - [ ] Nothing set by the user.
  - [ ] Nothing sent.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check a session's payload.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule linking a session to a habit exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
