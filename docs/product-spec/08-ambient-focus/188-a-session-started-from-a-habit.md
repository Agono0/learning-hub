# 08.188 Ambient focus: a session started from a habit

**Status:** reachable - `packages/core/src/habits.ts` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session and a habit on one day is AMB-13200 and choosing a scene for a task is AMB-4200. Habits are held in `packages/core/src/habits.ts`.

### AMB-18800 A session started from a habit

- **Parent / sub-features:** child of AMB-13200, children AMB-18800.1 (the habit), AMB-18800.2 (the session), AMB-18800.3 (limits)
- **What it does:** Starts a session with the habit's own scene and length rather than the app's usual ones.
- **Rules and edge cases:**
  - 1. A session started from a habit uses the habit's own scene and its own length and the app never uses the app's usual length, on the rule in AMB-14600.
  - 2. The app marks the habit's day when the session ends, on the rule in AMB-13200.
  - 3. The app never marks the day when the session is ended within its first minute, on the rule in AMB-18600.
  - 4. The app keeps the user's own volume for the habit's scene.
  - 5. The app never shows a line about a habit inside the session.
  - 6. The app records the session with its own habit beside it.
  - 7. A habit with no scene of its own starts with the scene the app starts with, on the rule in AMB-16200.
- **Data:** the habit's own scene and length.
- **API and events:** none.
- **UI:** the session screen; states: from a habit.
- **Repo placement:** `packages/core/src/habits.ts`, `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-13200, AMB-14600, AMB-16200.
- **Acceptance:**
  - [ ] Habit's scene used.
  - [ ] Habit's length used.
  - [ ] Day marked at the end.
  - [ ] Volume kept.
  - [ ] Record names the habit.
- **Test plan:** unit (session from a habit), manual script (start a session from a habit with its own length).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` holds a habit's own settings at commit 37105ab and no rule covers a session started from one.
- **Arabic and RTL:** Direction independent.

### AMB-18801 A habit whose own length is longer than the app allows

- **Parent / sub-features:** child of AMB-18800, children AMB-18801.1 (the length), AMB-18801.2 (the habit), AMB-18801.3 (limits)
- **What it does:** Keeps a habit's own length usable when it runs past the app's usual choices.
- **Rules and edge cases:**
  - 1. A habit whose length is longer than the app's usual choices runs for its own length and the app never shortens it, on the rule in AMB-14600.
  - 2. The app keeps the time left counting for the whole length.
  - 3. The app never shows a line about a length.
  - 4. The app keeps the habit's own length as the user set it for the next day.
  - 5. The app never splits a long session into two records, on the rule in AMB-17704.
  - 6. The app keeps the session's own scene playing through the length.
  - 7. A user who ends the session early records the length it ran.
- **Data:** the habit's own length.
- **API and events:** none.
- **UI:** the session screen; states: long habit session.
- **Repo placement:** `packages/core/src/habits.ts`.
- **Dependencies:** AMB-18800, AMB-14600, AMB-17704.
- **Acceptance:**
  - [ ] Own length runs.
  - [ ] Time left counts.
  - [ ] Length kept for the next day.
  - [ ] One record.
  - [ ] Early end recorded.
- **Test plan:** unit (long habit), manual script (set a habit longer than the usual choices and start it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a habit's own length past the app's choices at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18802 A habit marked twice in one day

- **Parent / sub-features:** child of AMB-18800, children AMB-18802.1 (the second session), AMB-18802.2 (the day), AMB-18802.3 (limits)
- **What it does:** Keeps two sessions on one habit in one day from marking the day twice.
- **Rules and edge cases:**
  - 1. Two sessions on one habit in one day mark the day once and the app never counts it twice, on the rule in AMB-12900.
  - 2. The app records both sessions with their own lengths.
  - 3. The app keeps the habit's own streak as one day.
  - 4. The app never shows a line about a second session.
  - 5. The app keeps each session's own scene and volume.
  - 6. The app never merges the two sessions into one record, on the rule in AMB-4000.
  - 7. A user who marks the habit from the journal after a session finds the day already marked, on the rule in AMB-16900.
- **Data:** the habit's own day.
- **API and events:** none.
- **UI:** the habit screen; states: two sessions in a day.
- **Repo placement:** `packages/core/src/habits.ts`.
- **Dependencies:** AMB-18800, AMB-12900, AMB-16900.
- **Acceptance:**
  - [ ] Day marked once.
  - [ ] Both sessions recorded.
  - [ ] Streak counts one day.
  - [ ] No line shown.
  - [ ] Journal mark agrees.
- **Test plan:** unit (two sessions on a habit), manual script (run two sessions on one habit in a day).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two sessions on one habit in a day at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18803 A habit removed while its session runs

- **Parent / sub-features:** child of AMB-18800, children AMB-18803.1 (the removal), AMB-18803.2 (the session), AMB-18803.3 (limits)
- **What it does:** Keeps a running session whole when its habit is removed.
- **Rules and edge cases:**
  - 1. A habit removed during its own session leaves the session running and the app never ends it, on the rule in AMB-5800.
  - 2. The app records the session with its own length and no habit beside it.
  - 3. The app never recreates the habit to hold the session.
  - 4. The app never shows a line about a removed habit in the session.
  - 5. The app keeps the session's own scene playing.
  - 6. The app keeps the habit's earlier days in the record.
  - 7. A user who adds the habit again starts from a fresh streak.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: habit removed.
- **Repo placement:** `packages/core/src/habits.ts`.
- **Dependencies:** AMB-18800, AMB-5800.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Record kept without a habit.
  - [ ] Habit not recreated.
  - [ ] Scene playing.
  - [ ] Earlier days kept.
- **Test plan:** unit (habit removed mid session), manual script (remove a habit during its session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a habit removed during its session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18804 What a habit session never does

- **Parent / sub-features:** child of AMB-18800, children AMB-18804.1 (no auto start), AMB-18804.2 (no report), AMB-18804.3 (limits)
- **What it does:** Keeps a habit from starting sessions on its own, marking days for the user or telling anyone.
- **Rules and edge cases:**
  - 1. A habit never starts a session on its own at its own time; only the user starts one, on the rule in AMB-16500.
  - 2. The app never marks a habit's day without a session or a press, on the rule in AMB-13200.
  - 3. The app never reports which habits a user runs sessions for.
  - 4. The app never tells a focus partner which habit a user's session belongs to, on the rule in AMB-3600.
  - 5. The app never changes a habit's own length or scene on its own.
  - 6. The app never counts a habit session as a break, on the rule in AMB-11200.
  - 7. The help states in one sentence that a habit's session runs with the habit's own scene and length.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-18800, AMB-16500, AMB-3600.
- **Acceptance:**
  - [ ] No self start.
  - [ ] No day marked alone.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (start a habit session and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a habit session may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
