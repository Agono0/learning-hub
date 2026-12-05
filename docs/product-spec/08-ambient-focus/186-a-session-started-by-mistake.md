# 08.186 Ambient focus: a session started by mistake

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Two presses on the start control is AMB-11000 and the record a session leaves is AMB-4000. The start control lives in the session screen (path unknown at 37105ab).

### AMB-18600 A session started by mistake

- **Parent / sub-features:** child of AMB-11000, children AMB-18600.1 (the start), AMB-18600.2 (the user), AMB-18600.3 (limits)
- **What it does:** Lets a user undo a session they started by accident without leaving a mark on their record.
- **Rules and edge cases:**
  - 1. A session ended within its first minute leaves no record and the app never counts it as a session, on the rule in AMB-4000.
  - 2. The app shows the end control in the same place from the first second.
  - 3. The app never asks the user whether they meant to start it.
  - 4. The app never shows a line about a short session.
  - 5. The app keeps the user's habit day unmarked for a session ended within its first minute, on the rule in AMB-13200.
  - 6. The app never keeps the scene playing after the end.
  - 7. A session ended after its first minute is recorded with its real length.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: just started, ended.
- **Repo placement:** session screen (path unknown at 37105ab), `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-11000, AMB-4000, AMB-13200.
- **Acceptance:**
  - [ ] No record within a minute.
  - [ ] End control present at once.
  - [ ] No question asked.
  - [ ] Habit day unmarked.
  - [ ] Longer session recorded.
- **Test plan:** unit (short session), manual script (start a session and end it after ten seconds).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` stores sessions at commit 37105ab and no rule covers a session ended at once.
- **Arabic and RTL:** Direction independent.

### AMB-18601 A session started by mistake in a study room

- **Parent / sub-features:** child of AMB-18600, children AMB-18601.1 (the room), AMB-18601.2 (the user), AMB-18601.3 (limits)
- **What it does:** Keeps a mistaken session from appearing to other people in a room.
- **Rules and edge cases:**
  - 1. A session ended within its first minute leaves the room's own count as it was and the app never shows it to anyone, on the rule in AMB-17900.
  - 2. The app keeps the other people's sessions running.
  - 3. The app never shows a line about a short session in a room.
  - 4. The app keeps the user's own place in the room.
  - 5. The app never ends another person's session for one that ended.
  - 6. The app keeps the room's own record free of the mistaken session.
  - 7. A user who starts again in the same room appears once, on the rule in AMB-17902.
- **Data:** none.
- **API and events:** none.
- **UI:** the room screen; states: short session ended.
- **Repo placement:** `apps/worker/src/study-room.ts`.
- **Dependencies:** AMB-18600, AMB-17900, AMB-17902.
- **Acceptance:**
  - [ ] Room count unchanged.
  - [ ] Others' sessions running.
  - [ ] No line in the room.
  - [ ] Room record clean.
  - [ ] Restart appears once.
- **Test plan:** unit (room with a short session), manual script (start and end a session in a room with another person).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a mistaken session in a room at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18602 A session started twice by mistake

- **Parent / sub-features:** child of AMB-18600, children AMB-18602.1 (the presses), AMB-18602.2 (the session), AMB-18602.3 (limits)
- **What it does:** Keeps two quick presses from starting a session and ending it at once.
- **Rules and edge cases:**
  - 1. Two quick presses on the start control start one session and the app never starts and ends one in a row, on the rule in AMB-11000.
  - 2. The app keeps the second press from ending the session it just started.
  - 3. The app never shows a line about a double press.
  - 4. The app keeps the session's own length counting from the first press.
  - 5. The app never records a session of no length.
  - 6. The app keeps the scene playing from the first press.
  - 7. A user who presses start again after a minute starts a second session on its own.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: one session.
- **Repo placement:** session screen (path unknown at 37105ab).
- **Dependencies:** AMB-18600, AMB-11000.
- **Acceptance:**
  - [ ] One session started.
  - [ ] Second press ignored.
  - [ ] Length from the first press.
  - [ ] No empty record.
  - [ ] Scene playing.
- **Test plan:** unit (double press), manual script (press start twice quickly).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two quick presses on start at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18603 A session the user starts and leaves at once

- **Parent / sub-features:** child of AMB-18600, children AMB-18603.1 (the leaving), AMB-18603.2 (the session), AMB-18603.3 (limits)
- **What it does:** Keeps a session from running on a phone the user put away by mistake.
- **Rules and edge cases:**
  - 1. A session whose app the user closes keeps running and the app never ends it, on the rule in AMB-4700.
  - 2. The app shows the session running when the user comes back, with the time it ran.
  - 3. The app never asks the user whether they meant to leave it running.
  - 4. The app never shows a line about a closed app.
  - 5. The app keeps the session's own length and its own scene.
  - 6. The app records the session as usual when it ends, on the rule in AMB-4000.
  - 7. A user who ends it within its first minute leaves no record, on the rule in AMB-18600.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: running after a close.
- **Repo placement:** `apps/web/src/lib/use-global-timer.tsx`.
- **Dependencies:** AMB-18600, AMB-4700, AMB-4000.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Time shown on return.
  - [ ] No question asked.
  - [ ] Length and scene kept.
  - [ ] Short one leaves no record.
- **Test plan:** unit (session after a close), manual script (start a session and close the app at once).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a session left running after a close at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18604 What a mistaken session never does

- **Parent / sub-features:** child of AMB-18600, children AMB-18604.1 (no mark), AMB-18604.2 (no report), AMB-18604.3 (limits)
- **What it does:** Keeps a mistaken session from marking a day, breaking a streak or reaching anyone else.
- **Rules and edge cases:**
  - 1. A session ended within its first minute never marks a habit day or breaks a streak, on the rule in AMB-11900.
  - 2. The app never counts it as a break, on the rule in AMB-11200.
  - 3. The app never reports that a user ended a session early.
  - 4. The app never tells a focus partner about a session that ended at once, on the rule in AMB-3600.
  - 5. The app never asks the user to confirm ending a session.
  - 6. The app never keeps a mistaken session's own scene as the scene the app starts with, on the rule in AMB-16200.
  - 7. The help states in one sentence that a session ended at once leaves nothing behind.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-18600, AMB-11900, AMB-11200.
- **Acceptance:**
  - [ ] No day marked.
  - [ ] No streak change.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (start and end a session at once and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a mistaken session may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
