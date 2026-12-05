# 08.320 Ambient focus: a session the user starts from a key press

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user starts from the menu bar is AMB-23200, the focus timer lives in `packages/core/src/focus-timer.ts`, and a session's own settings live in `packages/db/src/repos/focus-extras.ts`.

### AMB-32000 A session the user starts from a key press

- **Parent / sub-features:** child of AMB-23200, children AMB-32000.1 (the key press), AMB-32000.2 (the user), AMB-32000.3 (limits)
- **What it does:** Starts a session with the user's own last settings from a key press anywhere on the desktop, and never starts one they did not ask for.
- **Rules and edge cases:**
  - 1. A user starts a session from their own key press anywhere, on the rule in AMB-23200.
  - 2. The app never starts a session from a key press the user did not make, on the rule in AMB-32004.
  - 3. A user who presses the keys sees a plain line that the session started, on the rule in AMB-32000.
  - 4. The app never changes the user's own last settings for a key press, on the rule in AMB-32000.
  - 5. A session started this way runs as any other, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never counts a key press as a session the user set up, on the rule in AMB-32004.
  - 7. A user who presses the keys during a session sees it end, on the rule in AMB-32002.
- **Data:** the user's own last settings.
- **API and events:** none.
- **UI:** the desktop; states: started by key press.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-23200.
- **Acceptance:**
  - [ ] One key press starts it.
  - [ ] Nothing starts unasked.
  - [ ] Line shown.
  - [ ] Last settings kept.
  - [ ] Second press ends it.
- **Test plan:** unit (key path), manual script (start a session from the key press and end it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` runs a session's own timer at commit 37105ab and no rule covers a key press that starts one.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-32001 A key press the user's own system already uses

- **Parent / sub-features:** child of AMB-32000, children AMB-32001.1 (the clash), AMB-32001.2 (the user), AMB-32001.3 (limits)
- **What it does:** Says plainly when the user's keys are already taken by another app, and never takes them anyway.
- **Rules and edge cases:**
  - 1. Keys another app already uses show one plain line to the user, on the rule in AMB-23200.
  - 2. The app never takes keys another app uses without the user's yes, on the rule in AMB-32004.
  - 3. A user who sees the line can pick other keys, on the rule in AMB-32001.
  - 4. The app never changes another app's own keys, on the rule in AMB-32001.
  - 5. A user who picks free keys sees them work, on the rule in AMB-32000.
  - 6. The app never counts a clash as a broken session, on the rule in AMB-32004.
  - 7. A user who keeps the clashing keys sees the other app answer instead, on the rule in AMB-32001.
- **Data:** the user's own key choice.
- **API and events:** none.
- **UI:** the settings; states: keys taken.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the user's own settings.
- **Dependencies:** AMB-32000.
- **Acceptance:**
  - [ ] Clash stated.
  - [ ] Nothing taken.
  - [ ] Other keys pickable.
  - [ ] Other app kept.
  - [ ] Free keys work.
- **Test plan:** unit (clash path), manual script (pick keys another app uses).
- **Sources:** our design.
- **Baseline:** no rule covers a key press another app already uses at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-32002 A second key press during a session

- **Parent / sub-features:** child of AMB-32000, children AMB-32002.1 (the second press), AMB-32002.2 (the user), AMB-32002.3 (limits)
- **What it does:** Ends the session on a second press and asks once whether the user meant to stop, and never throws the session away without their yes.
- **Rules and edge cases:**
  - 1. A second press asks once whether the user means to stop, on the rule in AMB-23200.
  - 2. The app never ends a session without the user's yes after a press, on the rule in AMB-32004.
  - 3. A user who says yes sees the session end and its time kept, on the rule in AMB-32002.
  - 4. The app never keeps a session running behind a closed window, on the rule in AMB-32002.
  - 5. A user who says no sees the session carry on where it was, on the rule in AMB-32000.
  - 6. The app never counts a stopped session as a finished one, on the rule in AMB-32004.
  - 7. A user who waits past the ask sees the session carry on, on the rule in AMB-32002.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the desktop; states: asked to stop.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-32000.
- **Acceptance:**
  - [ ] One ask.
  - [ ] Nothing dropped silently.
  - [ ] Time kept.
  - [ ] Nothing runs hidden.
  - [ ] Waiting continues.
- **Test plan:** unit (second press path), manual script (press twice and answer both ways).
- **Sources:** our design.
- **Baseline:** no rule covers a second key press during a session at commit 37105ab.
- **Arabic and RTL:** The ask reads in the user's own direction.

### AMB-32003 A key press while the screen is locked

- **Parent / sub-features:** child of AMB-32000, children AMB-32003.1 (the locked screen), AMB-32003.2 (the user), AMB-32003.3 (limits)
- **What it does:** Ignores a key press while the user's screen is locked, and never starts a session nobody is at.
- **Rules and edge cases:**
  - 1. A key press while the screen is locked starts nothing, on the rule in AMB-23200.
  - 2. The app never starts a session nobody is at, on the rule in AMB-32004.
  - 3. A user who unlocks and presses again sees the session start, on the rule in AMB-32003.
  - 4. The app never keeps a session running through a lock the user did not end, on the rule in AMB-32003.
  - 5. A user who locks the screen mid session sees it keep its own time, on the rule in AMB-32000.
  - 6. The app never counts a locked press as a session, on the rule in AMB-32004.
  - 7. A user who unlocks sees the session where it stood, on the rule in AMB-32003.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the desktop; states: locked.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-32000.
- **Acceptance:**
  - [ ] Nothing starts locked.
  - [ ] Unlock and press works.
  - [ ] Time kept through a lock.
  - [ ] Nothing counted.
  - [ ] Session restored.
- **Test plan:** unit (locked path), manual script (press keys on a locked screen).
- **Sources:** our design.
- **Baseline:** no rule covers a key press while the screen is locked at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-32004 What a key press never changes

- **Parent / sub-features:** child of AMB-32000, children AMB-32004.1 (the limits), AMB-32004.2 (the user), AMB-32004.3 (limits)
- **What it does:** Keeps a key press a way to start a session, and never a change to the user's settings, their sounds or anyone else's session.
- **Rules and edge cases:**
  - 1. A key press never changes the user's own last settings, on the rule in AMB-32004.
  - 2. A key press never changes a sound the user picked, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 3. A key press never changes the user's own session history, on the rule in AMB-32004.
  - 4. A key press never changes another app's own keys, on the rule in AMB-32001.
  - 5. A key press never changes the volume the user's system had, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. A key press never changes another person's own session, on the rule in AMB-32004.
  - 7. A key press never changes what the app stores about the user's own time, on the rule in AMB-32004.
- **Data:** none.
- **API and events:** none.
- **UI:** the desktop; states: any key press.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-32000.
- **Acceptance:**
  - [ ] Settings kept.
  - [ ] Sound kept.
  - [ ] History kept.
  - [ ] System volume kept.
  - [ ] Others' sessions kept.
- **Test plan:** unit (no stored change), manual script (press keys and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a key press never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
