# 08.374 Ambient focus: a session whose progress the user sees on a watch

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user checks with the phone in a pocket is AMB-36600, a session set to start at a time is AMB-36400, and timer state lives in `packages/core/src/focus-timer.ts`.

### AMB-37400 A session whose progress the user sees on a watch

- **Parent / sub-features:** child of AMB-36600, children AMB-37400.1 (the watch), AMB-37400.2 (the user), AMB-37400.3 (limits)
- **What it does:** Shows the time left on the user's watch, and never shows the session's own name to anyone who glances at it.
- **Rules and edge cases:**
  - 1. A watch shows the time left, on the rule in AMB-36600.
  - 2. The app never shows a session's own name on a watch others can see, on the rule in AMB-37404.
  - 3. A user who looks sees minutes and a bar, on the rule in AMB-37400.
  - 4. The app never changes the session's own clock for the display, on the rule in AMB-37400.
  - 5. A user who glances sees the same time as the phone, on the rule in AMB-37402.
  - 6. The app never counts the watch as a second session, on the rule in AMB-37404.
  - 7. A user who takes the watch off sees the phone carry on, on the rule in AMB-37401.
- **Data:** the session's own remaining time.
- **API and events:** none.
- **UI:** the watch; states: time left.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36600.
- **Acceptance:**
  - [ ] Time shown.
  - [ ] Name hidden.
  - [ ] Minutes and a bar.
  - [ ] Same as the phone.
  - [ ] Phone carries on.
- **Test plan:** unit (watch path), manual script (start a session and glance at the watch).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers a watch.
- **Arabic and RTL:** The minutes read in the user's own direction.

### AMB-37401 A watch that loses the phone

- **Parent / sub-features:** child of AMB-37400, children AMB-37401.1 (the gap), AMB-37401.2 (the user), AMB-37401.3 (limits)
- **What it does:** Says plainly when the watch cannot reach the phone, and never shows a time that stopped moving as if it were live.
- **Rules and edge cases:**
  - 1. A watch that cannot reach the phone says so, on the rule in AMB-36600.
  - 2. The app never shows a stopped time as if it were live, on the rule in AMB-37404.
  - 3. A user who looks sees the last time it heard, on the rule in AMB-37401.
  - 4. The app never changes the session's own clock for the gap, on the rule in AMB-37401.
  - 5. A user who comes back in range sees the time catch up, on the rule in AMB-37400.
  - 6. The app never counts the gap as a pause, on the rule in AMB-37404.
  - 7. A user who leaves the phone at home sees the session end on time there, on the rule in AMB-37401.
- **Data:** the session's own remaining time.
- **API and events:** none.
- **UI:** the watch; states: out of range.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37400.
- **Acceptance:**
  - [ ] Gap named.
  - [ ] Nothing looks live.
  - [ ] Last time shown.
  - [ ] Clock kept.
  - [ ] Catching up works.
- **Test plan:** unit (gap path), manual script (walk out of range mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a watch that loses the phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37402 A watch the user taps to end the session

- **Parent / sub-features:** child of AMB-37400, children AMB-37402.1 (the tap), AMB-37402.2 (the user), AMB-37402.3 (limits)
- **What it does:** Ends a session from the watch, and never ends it from a tap the user did not mean.
- **Rules and edge cases:**
  - 1. A tap on the watch ends the session, on the rule in AMB-36600.
  - 2. The app never ends a session from a tap the user did not mean, on the rule in AMB-37404.
  - 3. A user who ends it sees a plain confirmation on the watch, on the rule in AMB-37402.
  - 4. The app never changes the session's own history for the end, on the rule in AMB-37402.
  - 5. A user who looks at the phone sees the session finished, on the rule in AMB-37400.
  - 6. The app never counts the tap as a pause, on the rule in AMB-37404.
  - 7. A user who taps by accident sees a plain way to start again, on the rule in AMB-37402.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the watch; states: ended.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37400.
- **Acceptance:**
  - [ ] End works.
  - [ ] No accidental ends.
  - [ ] Confirmation shown.
  - [ ] History kept.
  - [ ] Starting again works.
- **Test plan:** unit (tap path), manual script (end a session from the watch).
- **Sources:** our design.
- **Baseline:** no rule covers ending a session from a watch at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37403 A watch that buzzes at the end

- **Parent / sub-features:** child of AMB-37400, children AMB-37403.1 (the buzz), AMB-37403.2 (the user), AMB-37403.3 (limits)
- **What it does:** Buzzes at the end of a session when the sound is off, and never buzzes for anything else.
- **Rules and edge cases:**
  - 1. A watch buzzes at the session's end, on the rule in AMB-36600.
  - 2. The app never buzzes the watch for anything else, on the rule in AMB-37404.
  - 3. A user who sets it sees the buzz named in plain words, on the rule in AMB-37403.
  - 4. The app never changes the session's own sound for the buzz, on the rule in AMB-37403.
  - 5. A user who feels it sees the session finished on the watch, on the rule in AMB-37400.
  - 6. The app never counts the buzz as a notice from another app, on the rule in AMB-37404.
  - 7. A user who turns it off sees the end on the watch without a buzz, on the rule in AMB-37403.
- **Data:** the session's own end time.
- **API and events:** none.
- **UI:** the watch; states: buzz at the end.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37400.
- **Acceptance:**
  - [ ] Buzz at the end.
  - [ ] Nothing else buzzes.
  - [ ] Buzz named.
  - [ ] Sound kept.
  - [ ] Turning it off works.
- **Test plan:** unit (buzz path), manual script (end a silent session and feel the watch).
- **Sources:** our design.
- **Baseline:** no rule covers a watch that buzzes at the end at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37404 What a watch never changes

- **Parent / sub-features:** child of AMB-37400, children AMB-37404.1 (the limits), AMB-37404.2 (the user), AMB-37404.3 (limits)
- **What it does:** Keeps a watch a place the user reads a session, and never a change to the session, its sound or the user's history.
- **Rules and edge cases:**
  - 1. A watch never changes the session's own sound, on the rule in AMB-37404.
  - 2. A watch never changes the session's own length, on the rule in AMB-37404.
  - 3. A watch never changes the session's own start time, on the rule in AMB-37404.
  - 4. A watch never changes the user's own history of sessions, on the rule in AMB-37404.
  - 5. A watch never changes another device's own session, on the rule in AMB-37404.
  - 6. A watch never changes the sound's own layers, on the rule in AMB-37404.
  - 7. A watch never changes the user's own reminders, on the rule in AMB-37404.
- **Data:** none.
- **API and events:** none.
- **UI:** the watch; states: any watch.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37400.
- **Acceptance:**
  - [ ] Sound kept.
  - [ ] Length kept.
  - [ ] Start kept.
  - [ ] History kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (read a session on a watch and compare the phone).
- **Sources:** our design.
- **Baseline:** no rule covers what a watch never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
