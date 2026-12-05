# 08.274 Ambient focus: a session the user starts with the screen locked

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session started from a dashboard widget is AMB-12100, the app's notifications turned off is AMB-7000, and the session state lives in `packages/core/src/focus-timer.ts`.

### AMB-27400 A session the user starts with the screen locked

- **Parent / sub-features:** child of AMB-12100, children AMB-27400.1 (the locked start), AMB-27400.2 (the user), AMB-27400.3 (limits)
- **What it does:** Starts a session from the phone's lock screen without unlocking it, and never asks for a passcode to play a scene.
- **Rules and edge cases:**
  - 1. A session starts from the lock screen without an unlock, on the rule in AMB-12100.
  - 2. The app never asks for the phone's own passcode to start a scene, on the rule in AMB-27404.
  - 3. A user who starts from the lock screen sees the scene's own name there, on the rule in AMB-27400.
  - 4. The app never shows the record on a locked screen, on the rule in AMB-27404.
  - 5. A user who starts a session locked hears it begin as any other, on the rule in AMB-27400.
  - 6. The app never keeps the session running after the phone locks again if the user set it to stop, on the rule in AMB-27402.
  - 7. A user whose phone needs an unlock for the control sees the control and the reason, on the rule in AMB-27403.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the lock screen; states: session started locked.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-12100.
- **Acceptance:**
  - [ ] Start without unlock.
  - [ ] No passcode asked.
  - [ ] Scene named on the lock screen.
  - [ ] Record not shown.
  - [ ] Reason shown when a code is needed.
- **Test plan:** unit (locked start path), manual script (start a session from a locked phone).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session's own state at commit 37105ab and no rule covers a start from a locked screen.
- **Arabic and RTL:** The scene's own name on the lock screen reads in its own direction, whatever the phone's language.

### AMB-27401 A session whose timer shows on the lock screen

- **Parent / sub-features:** child of AMB-27400, children AMB-27401.1 (the timer), AMB-27401.2 (the user), AMB-27401.3 (limits)
- **What it does:** Shows a running session's own timer on the lock screen, and never shows what the user is listening to by name unless they chose that.
- **Rules and edge cases:**
  - 1. A running session's own timer shows on the lock screen, on the rule in AMB-27400.
  - 2. The app never shows the scene's own name there unless the user chose it, on the rule in AMB-27404.
  - 3. A user who glances at a locked phone sees how long is left, on the rule in AMB-27401.
  - 4. The app never shows the user's own record or their notes on the lock screen, on the rule in AMB-27404.
  - 5. A user who turns the lock screen timer off sees nothing there, on the rule in AMB-27401.
  - 6. The app never keeps the lock screen lit for the timer, on the rule in AMB-27401.
  - 7. A user whose session ends while the phone is locked sees the end when they look, on the rule in AMB-26301.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the lock screen; states: timer shown.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-27400.
- **Acceptance:**
  - [ ] Timer on the lock screen.
  - [ ] Name only if chosen.
  - [ ] Nothing of the record.
  - [ ] Off means nothing.
  - [ ] Screen not kept lit.
- **Test plan:** unit (timer path), manual script (lock the phone during a session and glance at it).
- **Sources:** our design.
- **Baseline:** no rule covers a session whose timer shows on the lock screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27402 A phone locked again during a session

- **Parent / sub-features:** child of AMB-27400, children AMB-27402.1 (the relock), AMB-27402.2 (the user), AMB-27402.3 (limits)
- **What it does:** Keeps a session running when the phone locks again, unless the user set it to stop, and never stops it by default.
- **Rules and edge cases:**
  - 1. A session keeps running when the phone locks again, on the rule in AMB-27400.
  - 2. The app never stops a session because the phone locked, unless the user set it to, on the rule in AMB-27404.
  - 3. A user who locks the phone mid session hears the scene continue, on the rule in AMB-27402.
  - 4. The app never restarts the scene when the phone locks, on the rule in AMB-27402.
  - 5. A user who set the session to stop on lock hears it stop, on the rule in AMB-27400.
  - 6. The app never counts a lock as a pause, on the rule in AMB-15603.
  - 7. A user who unlocks after an hour finds the session where it should be, on the rule in AMB-27402.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: phone locked again.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-27400.
- **Acceptance:**
  - [ ] Keeps running by default.
  - [ ] Stops only if set.
  - [ ] No restart.
  - [ ] Not a pause.
  - [ ] State right after an hour.
- **Test plan:** unit (relock path), manual script (lock the phone during a session and unlock it later).
- **Sources:** our design.
- **Baseline:** no rule covers a phone locked again during a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27403 A phone that needs a code for the lock screen control

- **Parent / sub-features:** child of AMB-27400, children AMB-27403.1 (the code), AMB-27403.2 (the user), AMB-27403.3 (limits)
- **What it does:** Tells a user when their phone's own settings hide the lock screen control, and never asks them to change those settings from inside the app.
- **Rules and edge cases:**
  - 1. A phone that hides the control shows the reason in one plain line, on the rule in AMB-27400.
  - 2. The app never asks the user to weaken their phone's own lock, on the rule in AMB-27404.
  - 3. A user who wants the control sees which phone setting holds it, on the rule in AMB-27403.
  - 4. The app never counts a hidden control as a broken session, on the rule in AMB-27403.
  - 5. A user who changes the phone's own setting sees the control appear, on the rule in AMB-27400.
  - 6. The app never shows the control on a phone that hides it, on the rule in AMB-27403.
  - 7. A user who starts a session by unlocking instead hears the scene as any other, on the rule in AMB-27400.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the lock screen; states: control hidden.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-27400.
- **Acceptance:**
  - [ ] Plain reason.
  - [ ] Nothing weakened.
  - [ ] Setting named.
  - [ ] Not counted as broken.
  - [ ] Control appears after the change.
- **Test plan:** unit (hidden path), manual script (hide lock screen controls on the phone and open the app).
- **Sources:** our design.
- **Baseline:** no rule covers a phone that needs a code for the lock screen control at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27404 What a locked screen never changes

- **Parent / sub-features:** child of AMB-27400, children AMB-27404.1 (the limits), AMB-27404.2 (the user), AMB-27404.3 (limits)
- **What it does:** Keeps a locked screen a place to start and glance at a session, and never a place where the user's own private things show.
- **Rules and edge cases:**
  - 1. A locked screen never shows the user's own record or notes, on the rule in AMB-27400.
  - 2. A locked screen never shows the scene's own name unless the user chose it, on the rule in AMB-27401.
  - 3. A locked screen never changes the session's own length or scene, on the rule in `packages/core/src/focus-timer.ts`.
  - 4. A locked screen never changes the phone's own lock or passcode settings, on the rule in AMB-27404.
  - 5. A locked screen never changes the user's own notifications, on the rule in AMB-27404.
  - 6. A locked screen never changes what another person's own session does on a shared phone, on the rule in AMB-26600.
  - 7. A locked screen never changes the user's own record beyond the stretch played, on the rule in AMB-15603.
- **Data:** none.
- **API and events:** none.
- **UI:** the lock screen; states: any locked session.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-27400.
- **Acceptance:**
  - [ ] Nothing private shown.
  - [ ] Name only if chosen.
  - [ ] Session kept.
  - [ ] Lock settings kept.
  - [ ] Record honest.
- **Test plan:** unit (no stored change), manual script (start and glance at a locked session and read the phone's settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a locked screen never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
