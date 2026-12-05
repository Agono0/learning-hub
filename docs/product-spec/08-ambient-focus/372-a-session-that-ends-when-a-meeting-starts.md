# 08.372 Ambient focus: a session that ends when a meeting starts

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session whose end notice is spoken is AMB-34200, a session set to start at a time is AMB-36400, and timer state lives in `packages/core/src/focus-timer.ts`.

### AMB-37200 A session that ends when a meeting starts

- **Parent / sub-features:** child of AMB-34200, children AMB-37200.1 (the meeting), AMB-37200.2 (the user), AMB-37200.3 (limits)
- **What it does:** Ends a session when the user's next meeting starts, and never reads the meeting's own title aloud.
- **Rules and edge cases:**
  - 1. A session ends when the next meeting starts, on the rule in AMB-34200.
  - 2. The app never reads a meeting's own title aloud, on the rule in AMB-37204.
  - 3. A user who sets it sees the meeting's start named, on the rule in AMB-37200.
  - 4. The app never changes the session's own sound for the end, on the rule in AMB-37200.
  - 5. A user who listens hears the end notice a minute early, on the rule in AMB-37202.
  - 6. The app never counts the meeting as a session, on the rule in AMB-37204.
  - 7. A user who moves the meeting sees the session end at the new time, on the rule in AMB-37201.
- **Data:** the session's own end time.
- **API and events:** none.
- **UI:** the session screen; states: ends with a meeting.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-34200.
- **Acceptance:**
  - [ ] Ends at the start.
  - [ ] No title read out.
  - [ ] Start named.
  - [ ] Sound kept.
  - [ ] Moving the meeting works.
- **Test plan:** unit (meeting path), manual script (set a session to end at a meeting).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers ending at a meeting.
- **Arabic and RTL:** The start time reads in the user's own direction.

### AMB-37201 A meeting that moves while the session runs

- **Parent / sub-features:** child of AMB-37200, children AMB-37201.1 (the move), AMB-37201.2 (the user), AMB-37201.3 (limits)
- **What it does:** Moves a session's end with a meeting that moves, and never ends it at the time the meeting used to start.
- **Rules and edge cases:**
  - 1. A session's end moves with the meeting, on the rule in AMB-34200.
  - 2. The app never ends a session at the meeting's old time, on the rule in AMB-37204.
  - 3. A user who moves the meeting sees the new end named, on the rule in AMB-37201.
  - 4. The app never changes the session's own sound for the move, on the rule in AMB-37201.
  - 5. A user who listens hears the end at the new time, on the rule in AMB-37200.
  - 6. The app never counts the move as a new session, on the rule in AMB-37204.
  - 7. A user who cancels the meeting sees the session run its own length, on the rule in AMB-37201.
- **Data:** the session's own end time.
- **API and events:** none.
- **UI:** the session screen; states: meeting moved.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37200.
- **Acceptance:**
  - [ ] End moves.
  - [ ] Nothing at the old time.
  - [ ] New end named.
  - [ ] Sound kept.
  - [ ] Cancelled meeting handled.
- **Test plan:** unit (move path), manual script (move a meeting mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a meeting that moves while a session runs at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37202 A meeting that starts early

- **Parent / sub-features:** child of AMB-37200, children AMB-37202.1 (the early start), AMB-37202.2 (the user), AMB-37202.3 (limits)
- **What it does:** Ends a session when a meeting starts early, and never keeps playing into the room.
- **Rules and edge cases:**
  - 1. A meeting that starts early ends the session, on the rule in AMB-34200.
  - 2. The app never keeps playing into a meeting room, on the rule in AMB-37204.
  - 3. A user who looks sees the end named with its reason, on the rule in AMB-37202.
  - 4. The app never changes the session's own history for the early end, on the rule in AMB-37202.
  - 5. A user who listens hears the sound stop, on the rule in AMB-37200.
  - 6. The app never counts the early end as a fault, on the rule in AMB-37204.
  - 7. A user who comes back after the meeting sees the session finished, on the rule in AMB-37202.
- **Data:** the session's own end time.
- **API and events:** none.
- **UI:** the session screen; states: ended early.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37200.
- **Acceptance:**
  - [ ] Ends.
  - [ ] Nothing plays on.
  - [ ] Reason shown.
  - [ ] History kept.
  - [ ] Finished state shown.
- **Test plan:** unit (early path), manual script (start a meeting early during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a meeting that starts early at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37203 A meeting the user has no calendar for

- **Parent / sub-features:** child of AMB-37200, children AMB-37203.1 (the missing calendar), AMB-37203.2 (the user), AMB-37203.3 (limits)
- **What it does:** Says plainly when no meeting can be read, and never ends a session at a time it guessed.
- **Rules and edge cases:**
  - 1. No meeting to read says so plainly, on the rule in AMB-34200.
  - 2. The app never ends a session at a guessed time, on the rule in AMB-37204.
  - 3. A user who sees it can set an end time by hand, on the rule in AMB-37203.
  - 4. The app never changes the session's own length for the missing calendar, on the rule in AMB-37203.
  - 5. A user who looks sees the session run its own length, on the rule in AMB-37200.
  - 6. The app never counts the missing calendar as an error, on the rule in AMB-37204.
  - 7. A user who connects a calendar later sees the meeting read, on the rule in AMB-37203.
- **Data:** the session's own end time.
- **API and events:** none.
- **UI:** the session screen; states: no calendar.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing guessed.
  - [ ] Manual end offered.
  - [ ] Length kept.
  - [ ] Calendar later works.
- **Test plan:** unit (missing path), manual script (ask for the rule with no calendar connected).
- **Sources:** our design.
- **Baseline:** no rule covers a meeting with no calendar to read at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-37204 What a meeting never changes

- **Parent / sub-features:** child of AMB-37200, children AMB-37204.1 (the limits), AMB-37204.2 (the user), AMB-37204.3 (limits)
- **What it does:** Keeps a meeting a time the session ends, and never a change to the meeting, the session's sound or the user's calendar.
- **Rules and edge cases:**
  - 1. A meeting never changes the session's own sound, on the rule in AMB-37204.
  - 2. A meeting never changes the session's own start time, on the rule in AMB-37204.
  - 3. A meeting never changes the user's own calendar, on the rule in AMB-37204.
  - 4. A meeting never changes the user's own history of sessions, on the rule in AMB-37204.
  - 5. A meeting never changes another device's own session, on the rule in AMB-37204.
  - 6. A meeting never changes the sound's own layers, on the rule in AMB-37204.
  - 7. A meeting never changes the user's own reminders, on the rule in AMB-37204.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any meeting.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37200.
- **Acceptance:**
  - [ ] Sound kept.
  - [ ] Start kept.
  - [ ] Calendar kept.
  - [ ] History kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (end a session at a meeting and compare the calendar).
- **Sources:** our design.
- **Baseline:** no rule covers what a meeting never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
