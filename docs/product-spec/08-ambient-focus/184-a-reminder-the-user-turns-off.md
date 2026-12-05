# 08.184 Ambient focus: a reminder the user turns off

**Status:** reachable - `packages/core/src/habits.ts` exists and the import graph reaches it; `packages/core/tests/habits.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A reminder that arrives while a session runs is AMB-16500 and a day that passes with no session is AMB-11900. Habits are held in `packages/core/src/habits.ts`.

### AMB-18400 A reminder the user turns off

- **Parent / sub-features:** child of AMB-16500, children AMB-18400.1 (the reminder), AMB-18400.2 (the habit), AMB-18400.3 (limits)
- **What it does:** Stops a habit's reminder for good without touching the habit itself.
- **Rules and edge cases:**
  - 1. A reminder turned off stops arriving and the app never shows it again for that habit.
  - 2. The app keeps the habit itself and its own day marks, on the rule in AMB-11900.
  - 3. The app never turns the habit off with its reminder.
  - 4. The app never asks the user why they turned it off.
  - 5. The app keeps the user's own time for the habit as they set it.
  - 6. The app never shows a line after a reminder is turned off.
  - 7. A reminder turned off on one device is off on the user's other devices, on the rule in AMB-5600.
- **Data:** the habit's own reminder setting.
- **API and events:** none.
- **UI:** the habit screen; states: reminder on, reminder off.
- **Repo placement:** `packages/core/src/habits.ts`.
- **Dependencies:** AMB-16500, AMB-11900, AMB-5600.
- **Acceptance:**
  - [ ] Reminder stops.
  - [ ] Habit kept.
  - [ ] Habit not turned off.
  - [ ] No question asked.
  - [ ] Off on other devices.
- **Test plan:** unit (reminder off), manual script (turn off a habit's reminder and wait for its time).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/habits.ts` holds a habit's own settings at commit 37105ab and no rule covers a reminder the user turns off.
- **Arabic and RTL:** Direction independent.

### AMB-18401 A reminder turned back on after weeks

- **Parent / sub-features:** child of AMB-18400, children AMB-18401.1 (the return), AMB-18401.2 (the habit), AMB-18401.3 (limits)
- **What it does:** Keeps a habit's own history when its reminder comes back after weeks.
- **Rules and edge cases:**
  - 1. A reminder turned back on after weeks arrives at the user's own time and the app never fills the weeks with missed reminders.
  - 2. The app keeps the habit's own day marks from before the reminder was off.
  - 3. The app never marks the days without a reminder as misses, on the rule in AMB-11900.
  - 4. The app never shows a line about the weeks the reminder was off.
  - 5. The app keeps the user's own streak as it stood.
  - 6. The app never sends a reminder at once when it is turned back on.
  - 7. A reminder turned back on in the same day arrives once, not twice.
- **Data:** the habit's own setting.
- **API and events:** none.
- **UI:** the habit screen; states: reminder back on.
- **Repo placement:** `packages/core/src/habits.ts`.
- **Dependencies:** AMB-18400, AMB-11900.
- **Acceptance:**
  - [ ] No filled reminders.
  - [ ] Earlier marks kept.
  - [ ] No misses marked.
  - [ ] Streak kept.
  - [ ] No reminder at once.
- **Test plan:** unit (reminder re-enabled), manual script (turn a reminder off for two weeks and back on).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a reminder turned back on after weeks at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18402 A reminder turned off during a session

- **Parent / sub-features:** child of AMB-18400, children AMB-18402.1 (the session), AMB-18402.2 (the reminder), AMB-18402.3 (limits)
- **What it does:** Keeps a session running when its habit's reminder is turned off in the middle.
- **Rules and edge cases:**
  - 1. A reminder turned off during a session leaves the session running and the app never ends it, on the rule in AMB-16500.
  - 2. The app never shows the reminder after it was turned off.
  - 3. The app keeps the session's own record and its own length.
  - 4. The app keeps the habit's day marked for the session that ran, on the rule in AMB-13200.
  - 5. The app never shows a line about a reminder during a session.
  - 6. The app keeps the user's own volume and scene.
  - 7. A user who turns the reminder off before a session starts sees no reminder during it.
- **Data:** the habit's own setting.
- **API and events:** none.
- **UI:** the session screen; states: reminder turned off.
- **Repo placement:** `packages/core/src/habits.ts`.
- **Dependencies:** AMB-18400, AMB-16500, AMB-13200.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] No reminder shown.
  - [ ] Record kept.
  - [ ] Day marked.
  - [ ] Volume and scene kept.
- **Test plan:** unit (reminder off mid session), manual script (turn off a reminder during its habit's session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a reminder turned off during a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18403 A habit whose reminder is off in a study room

- **Parent / sub-features:** child of AMB-18400, children AMB-18403.1 (the room), AMB-18403.2 (the reminder), AMB-18403.3 (limits)
- **What it does:** Keeps a person's reminder settings from reaching anyone else in a room.
- **Rules and edge cases:**
  - 1. A person's reminder settings never appear in a room and the app never shows them to another person, on the rule in AMB-17903.
  - 2. The app keeps each person's own reminders apart in a room.
  - 3. The app never sends a reminder to a room instead of a device.
  - 4. The app never shows a line about reminders in a room.
  - 5. The app keeps a room's own screen free of habit names, on the rule in AMB-17903.
  - 6. A reminder that arrives during a room session goes to the person's own device alone.
  - 7. A person who turns off a reminder in a room leaves the others' reminders as they were.
- **Data:** none.
- **API and events:** none.
- **UI:** the room screen; states: reminder settings off.
- **Repo placement:** `packages/core/src/habits.ts`, `apps/worker/src/study-room.ts`.
- **Dependencies:** AMB-18400, AMB-17903.
- **Acceptance:**
  - [ ] Settings not in the room.
  - [ ] Reminders apart per person.
  - [ ] No room reminder.
  - [ ] No habit names on the room screen.
  - [ ] Others' reminders unchanged.
- **Test plan:** unit (reminder scope), manual script (turn off a reminder while in a room with another person).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers reminder settings in a study room at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18404 What a turned off reminder never does

- **Parent / sub-features:** child of AMB-18400, children AMB-18404.1 (no habit change), AMB-18404.2 (no report), AMB-18404.3 (limits)
- **What it does:** Keeps a reminder setting from changing a habit, a streak or what anyone is told.
- **Rules and edge cases:**
  - 1. A turned off reminder never deletes a habit or its day marks.
  - 2. The app never breaks a streak for a reminder that was off, on the rule in AMB-11900.
  - 3. The app never reports which reminders a user turned off.
  - 4. The app never tells a focus partner that a user's reminder is off, on the rule in AMB-3600.
  - 5. The app never turns a reminder back on after a set time.
  - 6. The app never sends a reminder by another route, on the rule in AMB-18403.
  - 7. The help states in one sentence that a reminder can be turned off without touching the habit.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-18400, AMB-11900, AMB-3600.
- **Acceptance:**
  - [ ] Habit kept.
  - [ ] Streak kept.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (turn off a reminder and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a turned off reminder may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
