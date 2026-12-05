# 08.317 Ambient focus: a session with the screen at its lowest brightness

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user starts with the screen locked is AMB-27400, a scene the user plays during a power cut is AMB-28400, and the timer lives in `packages/core/src/focus-timer.ts`.

### AMB-31700 A session with the screen at its lowest brightness

- **Parent / sub-features:** child of AMB-27400, children AMB-31700.1 (the dim screen), AMB-31700.2 (the listener), AMB-31700.3 (limits)
- **What it does:** Keeps a session running with the screen as dim as the user set, and never raises the brightness to show something.
- **Rules and edge cases:**
  - 1. A session runs with the screen at the brightness the user set, on the rule in AMB-27400.
  - 2. The app never raises the screen's own brightness on its own, on the rule in AMB-31704.
  - 3. A user who starts a session on a dim screen sees the timer in plain words, on the rule in AMB-31700.
  - 4. The app never changes the phone's own brightness setting, on the rule in AMB-31700.
  - 5. A user who cannot read the dim screen sees the end notice heard instead, on the rule in AMB-31702.
  - 6. The app never counts a dim screen as a locked one, on the rule in AMB-31704.
  - 7. A user who raises the brightness by hand sees the session unchanged, on the rule in AMB-31701.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: dim screen.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-27400.
- **Acceptance:**
  - [ ] Brightness untouched.
  - [ ] Timer readable.
  - [ ] No automatic raise.
  - [ ] End notice heard.
  - [ ] Hand change fine.
- **Test plan:** unit (dim path), manual script (start a session at the lowest brightness).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session's own end at commit 37105ab and no rule covers a session at the lowest brightness.
- **Arabic and RTL:** The timer's own words read in the user's direction.

### AMB-31701 A session the user runs with the screen off

- **Parent / sub-features:** child of AMB-31700, children AMB-31701.1 (the dark screen), AMB-31701.2 (the listener), AMB-31701.3 (limits)
- **What it does:** Keeps a session playing with the screen off, and never stops the sound to save power.
- **Rules and edge cases:**
  - 1. A session plays on with the screen off, on the rule in AMB-31700.
  - 2. The app never stops the sound to save power, on the rule in AMB-31704.
  - 3. A user who turns the screen off hears the scene as before, on the rule in AMB-31701.
  - 4. The app never shortens the timer for a dark screen, on the rule in AMB-31701.
  - 5. A user who turns the screen on later sees the time so far, on the rule in AMB-31700.
  - 6. The app never counts a dark screen as a backgrounded app, on the rule in AMB-31704.
  - 7. A user who ends the session with the screen off hears it stop, on the rule in AMB-26900.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: screen off.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-31700.
- **Acceptance:**
  - [ ] Sound keeps playing.
  - [ ] Timer not shortened.
  - [ ] Time shown later.
  - [ ] Voice end works.
  - [ ] Not counted as backgrounded.
- **Test plan:** unit (dark path), manual script (turn the screen off during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a session with the screen off at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-31702 A timer the user cannot read on a dim screen

- **Parent / sub-features:** child of AMB-31700, children AMB-31702.1 (the reading), AMB-31702.2 (the listener), AMB-31702.3 (limits)
- **What it does:** Says the time in sound when the screen is too dim to read, and never relies on the screen alone.
- **Rules and edge cases:**
  - 1. A user on a dim screen can hear the time left in one short sound, on the rule in AMB-31700.
  - 2. The app never relies on a dim screen alone for the time, on the rule in AMB-31704.
  - 3. A user who asks for the time hears it once, on the rule in AMB-31702.
  - 4. The app never speaks the time without the user's own ask, on the rule in AMB-31702.
  - 5. A user with the volume down hears nothing and sees the dim screen, on the rule in AMB-31700.
  - 6. The app never counts a heard time as a new session, on the rule in AMB-31704.
  - 7. A user who asks twice hears the time twice, on the rule in AMB-31702.
- **Data:** the session's own remaining time.
- **API and events:** none.
- **UI:** the player; states: time heard.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-31700.
- **Acceptance:**
  - [ ] Time heard on ask.
  - [ ] Nothing spoken unasked.
  - [ ] Once per ask.
  - [ ] Dim screen still works.
  - [ ] Not a new session.
- **Test plan:** unit (spoken path), manual script (ask for the time at the lowest brightness).
- **Sources:** our design.
- **Baseline:** no rule covers a timer the user cannot read on a dim screen at commit 37105ab.
- **Arabic and RTL:** The spoken time follows the user's own language.

### AMB-31703 A screen that dims on its own mid-session

- **Parent / sub-features:** child of AMB-31700, children AMB-31703.1 (the dimming), AMB-31703.2 (the listener), AMB-31703.3 (limits)
- **What it does:** Keeps a session steady when the phone dims its own screen, and never treats it as the user leaving.
- **Rules and edge cases:**
  - 1. A session plays on when the phone dims its own screen, on the rule in AMB-31700.
  - 2. The app never treats a dimmed screen as the user leaving, on the rule in AMB-31704.
  - 3. A user who touches the screen sees it brighten without the session changing, on the rule in AMB-31703.
  - 4. The app never pauses a session for a dimmed screen, on the rule in AMB-31703.
  - 5. A user who leaves the phone alone sees the session reach its own end, on the rule in AMB-31700.
  - 6. The app never counts a dimming as an interruption, on the rule in AMB-31704.
  - 7. A user who sets a longer dim time sees the session unaffected, on the rule in AMB-31703.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: screen dimmed.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-31700.
- **Acceptance:**
  - [ ] Session keeps playing.
  - [ ] No pause.
  - [ ] Reaches its end.
  - [ ] Nothing counted as an interruption.
  - [ ] Settings untouched.
- **Test plan:** unit (dimming path), manual script (leave a session until the screen dims).
- **Sources:** our design.
- **Baseline:** no rule covers a screen that dims on its own mid-session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-31704 What a dim screen never changes

- **Parent / sub-features:** child of AMB-31700, children AMB-31704.1 (the limits), AMB-31704.2 (the listener), AMB-31704.3 (limits)
- **What it does:** Keeps a screen's own brightness the phone's business, and never a change to the scene, the timer or the record.
- **Rules and edge cases:**
  - 1. A dim screen never changes the scene's own layers, on the rule in AMB-31704.
  - 2. A dim screen never changes the timer's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. A dim screen never changes the volume the user set, on the rule in AMB-30300.
  - 4. A dim screen never changes the session's own record, on the rule in AMB-31704.
  - 5. A dim screen never changes the phone's own brightness setting, on the rule in AMB-31704.
  - 6. A dim screen never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. A dim screen never changes what the app stores about the user, on the rule in AMB-31704.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any brightness.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-31700.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Record kept.
  - [ ] Brightness kept.
- **Test plan:** unit (no stored change), manual script (run at two brightnesses and compare the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a dim screen never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
