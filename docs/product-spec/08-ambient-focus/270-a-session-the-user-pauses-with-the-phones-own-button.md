# 08.270 Ambient focus: a session the user pauses with the phone's own button

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What a headphone button does is AMB-5500, a call takes the audio is AMB-8200, and the session state lives in `packages/core/src/focus-timer.ts`.

### AMB-27000 A session the user pauses with the phone's own button

- **Parent / sub-features:** child of AMB-5500, children AMB-27000.1 (the button), AMB-27000.2 (the user), AMB-27000.3 (limits)
- **What it does:** Pauses a session when the user presses the phone's own side button the way they set, and never pauses it from a press meant for something else.
- **Rules and edge cases:**
  - 1. A press of the side button pauses the session when the user set it to, on the rule in AMB-5500.
  - 2. The app never pauses a session from a press that turns the screen off, on the rule in AMB-27004.
  - 3. A user who pauses with the button sees the session paused on the screen, on the rule in AMB-27000.
  - 4. The app never keeps the sound playing after a pause, on the rule in AMB-27004.
  - 5. A user who presses the button again hears the scene from where it paused, on the rule in AMB-27000.
  - 6. The app never counts a pause as the end of a session, on the rule in AMB-15603.
  - 7. A user who pauses with the button during a call hears nothing change until the call ends, on the rule in AMB-8200.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: paused by a button.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-5500.
- **Acceptance:**
  - [ ] Pause on the set press.
  - [ ] Screen press ignored.
  - [ ] Pause shown.
  - [ ] Sound stops.
  - [ ] Resume from the same place.
- **Test plan:** unit (button path), manual script (set the side button to pause and press it during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session's own state at commit 37105ab and no rule covers the phone's own button.
- **Arabic and RTL:** Direction independent.

### AMB-27001 A button held down

- **Parent / sub-features:** child of AMB-27000, children AMB-27001.1 (the hold), AMB-27001.2 (the user), AMB-27001.3 (limits)
- **What it does:** Ignores a button held down longer than a press, and never treats a hold as a pause.
- **Rules and edge cases:**
  - 1. A hold longer than a press does nothing to the session, on the rule in AMB-27000.
  - 2. The app never pauses a session from a held button, on the rule in AMB-27004.
  - 3. A user who holds the button sees the phone's own assistant or power menu, not a paused session, on the rule in AMB-27001.
  - 4. The app never starts a session from a held button, on the rule in AMB-27001.
  - 5. A user who holds the button by accident finds the session running, on the rule in AMB-27000.
  - 6. The app never counts a hold as two presses, on the rule in AMB-27001.
  - 7. A user who holds the button while the phone is locked sees nothing happen in the app, on the rule in AMB-27400.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: button held.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-27000.
- **Acceptance:**
  - [ ] Hold ignored.
  - [ ] No pause from a hold.
  - [ ] Session still running.
  - [ ] Not two presses.
  - [ ] Nothing from a locked phone.
- **Test plan:** unit (hold path), manual script (hold the side button during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a button held down at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27002 A button press while the screen is off

- **Parent / sub-features:** child of AMB-27000, children AMB-27002.1 (the dark press), AMB-27002.2 (the user), AMB-27002.3 (limits)
- **What it does:** Pauses a session from a button press with the screen off, and never turns the screen on to do it.
- **Rules and edge cases:**
  - 1. A press with the screen off pauses the session, on the rule in AMB-27000.
  - 2. The app never turns the screen on because of a pause, on the rule in AMB-27004.
  - 3. A user who pauses with the screen off hears the sound stop, on the rule in AMB-27002.
  - 4. The app never plays a confirmation sound for a pause with the screen off, on the rule in AMB-27002.
  - 5. A user who presses again with the screen off hears the scene resume, on the rule in AMB-27000.
  - 6. The app never counts a dark press as a screen unlock, on the rule in AMB-27002.
  - 7. A user who pauses with the screen off and then unlocks the phone sees the session paused, on the rule in AMB-27000.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: paused with the screen off.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-27000.
- **Acceptance:**
  - [ ] Pause works in the dark.
  - [ ] Screen stays off.
  - [ ] No confirmation sound.
  - [ ] Resume works in the dark.
  - [ ] Paused state after unlocking.
- **Test plan:** unit (dark press path), manual script (press the side button with the screen off).
- **Sources:** our design.
- **Baseline:** no rule covers a button press while the screen is off at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27003 A button that also locks the phone

- **Parent / sub-features:** child of AMB-27000, children AMB-27003.1 (the lock), AMB-27003.2 (the user), AMB-27003.3 (limits)
- **What it does:** Keeps a session paused when the same press also locks the phone, and never loses the session behind the lock.
- **Rules and edge cases:**
  - 1. A press that pauses and locks leaves the session paused, on the rule in AMB-27000.
  - 2. The app never loses a paused session when the phone locks, on the rule in AMB-27004.
  - 3. A user who unlocks the phone finds the session paused where they left it, on the rule in AMB-27003.
  - 4. The app never resumes a session because the phone was unlocked, on the rule in AMB-27004.
  - 5. A user who pauses and locks and then presses again sees the screen wake rather than a resume, on the rule in AMB-27003.
  - 6. The app never counts the lock as a pause of its own, on the rule in AMB-27003.
  - 7. A user who leaves the phone locked for an hour finds the session as they left it, on the rule in AMB-27000.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: paused and locked.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-27000.
- **Acceptance:**
  - [ ] Paused after the lock.
  - [ ] Nothing lost.
  - [ ] Paused on unlock.
  - [ ] No resume on unlock.
  - [ ] State kept an hour later.
- **Test plan:** unit (lock path), manual script (pause with the side button that also locks).
- **Sources:** our design.
- **Baseline:** no rule covers a button that also locks the phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-27004 What a pause never changes

- **Parent / sub-features:** child of AMB-27000, children AMB-27004.1 (the limits), AMB-27004.2 (the user), AMB-27004.3 (limits)
- **What it does:** Keeps a pause a break in a session, and never a change to its own length, the scene, or the phone's own settings.
- **Rules and edge cases:**
  - 1. A pause never changes the session's own length or its remaining time, on the rule in `packages/core/src/focus-timer.ts`.
  - 2. A pause never changes the scene or its layers, on the rule in AMB-200.
  - 3. A pause never changes the phone's own button settings, on the rule in AMB-27004.
  - 4. A pause never changes the user's own record beyond the stretch listened to, on the rule in AMB-15603.
  - 5. A pause never changes the phone's own volume, on the rule in AMB-9600.
  - 6. A pause never changes another person's own session in the room, on the rule in AMB-22300.
  - 7. A pause never changes the app's own default scene, on the rule in AMB-21000.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any pause.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-27000.
- **Acceptance:**
  - [ ] Length kept.
  - [ ] Scene kept.
  - [ ] Button settings kept.
  - [ ] Record honest.
  - [ ] Volume kept.
- **Test plan:** unit (no stored change), manual script (pause and resume and read the session's own timer).
- **Sources:** our design.
- **Baseline:** no rule covers what a pause never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
