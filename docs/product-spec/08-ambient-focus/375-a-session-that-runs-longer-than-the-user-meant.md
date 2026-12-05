# 08.375 Ambient focus: a session that runs longer than the user meant

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session whose end notice is spoken is AMB-34200, a session set to start at a time is AMB-36400, and timer state lives in `packages/core/src/focus-timer.ts`.

### AMB-37500 A session that runs longer than the user meant

- **Parent / sub-features:** child of AMB-34200, children AMB-37500.1 (the overrun), AMB-37500.2 (the user), AMB-37500.3 (limits)
- **What it does:** Says plainly when a session has run past its own end, and never lets it run on in silence.
- **Rules and edge cases:**
  - 1. A session past its end says so plainly, on the rule in AMB-34200.
  - 2. The app never lets a session run on in silence, on the rule in AMB-37504.
  - 3. A user who looks sees how far past the end it is, on the rule in AMB-37500.
  - 4. The app never changes the session's own sound for the overrun, on the rule in AMB-37500.
  - 5. A user who listens hears the end notice again after a while, on the rule in AMB-37502.
  - 6. The app never counts the overrun as a new session, on the rule in AMB-37504.
  - 7. A user who ends it sees the whole time counted once, on the rule in AMB-37501.
- **Data:** the session's own end time.
- **API and events:** none.
- **UI:** the session screen; states: past its end.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-34200.
- **Acceptance:**
  - [ ] Overrun named.
  - [ ] Nothing silent.
  - [ ] Time past shown.
  - [ ] Sound kept.
  - [ ] Time counted once.
- **Test plan:** unit (overrun path), manual script (leave a session running past its end).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers a session running past its end.
- **Arabic and RTL:** The time reads in the user's own direction.

### AMB-37501 An end the user never heard

- **Parent / sub-features:** child of AMB-37500, children AMB-37501.1 (the miss), AMB-37501.2 (the user), AMB-37501.3 (limits)
- **What it does:** Says plainly when the end notice went by unheard, and never pretends the user chose to keep going.
- **Rules and edge cases:**
  - 1. An end notice nobody heard is named plainly, on the rule in AMB-34200.
  - 2. The app never pretends the user chose to keep going, on the rule in AMB-37504.
  - 3. A user who comes back sees the miss with its time, on the rule in AMB-37501.
  - 4. The app never changes the session's own history for the miss, on the rule in AMB-37501.
  - 5. A user who looks sees the session as ended at its own end, on the rule in AMB-37500.
  - 6. The app never counts the miss as a fault in the user, on the rule in AMB-37504.
  - 7. A user who sets a louder notice sees the next one heard, on the rule in AMB-37501.
- **Data:** the session's own end time.
- **API and events:** none.
- **UI:** the session screen; states: end unheard.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37500.
- **Acceptance:**
  - [ ] Miss named.
  - [ ] Nothing pretended.
  - [ ] Time shown.
  - [ ] History honest.
  - [ ] Louder notice works.
- **Test plan:** unit (miss path), manual script (leave the room at the end of a session).
- **Sources:** our design.
- **Baseline:** no rule covers an end notice nobody heard at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37502 A session the user leaves running all afternoon

- **Parent / sub-features:** child of AMB-37500, children AMB-37502.1 (the afternoon), AMB-37502.2 (the user), AMB-37502.3 (limits)
- **What it does:** Keeps a long overrun playing if the user wants it, and never counts the extra hours as focus time.
- **Rules and edge cases:**
  - 1. A long overrun keeps playing if the user wants it, on the rule in AMB-34200.
  - 2. The app never counts extra hours as focus time, on the rule in AMB-37504.
  - 3. A user who looks sees the extra hours counted apart, on the rule in AMB-37502.
  - 4. The app never changes the session's own sound for the hours, on the rule in AMB-37502.
  - 5. A user who listens hears the sound carry on, on the rule in AMB-37500.
  - 6. The app never counts the hours as a second session, on the rule in AMB-37504.
  - 7. A user who stops it sees the session's own end kept, on the rule in AMB-37502.
- **Data:** the session's own end time.
- **API and events:** none.
- **UI:** the session screen; states: long overrun.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37500.
- **Acceptance:**
  - [ ] Plays on.
  - [ ] Hours counted apart.
  - [ ] Sound kept.
  - [ ] End kept.
  - [ ] Stopping works.
- **Test plan:** unit (afternoon path), manual script (leave a session on for three hours).
- **Sources:** our design.
- **Baseline:** no rule covers a session left running all afternoon at commit 37105ab.
- **Arabic and RTL:** The hours read in the user's own number format.

### AMB-37503 An overrun on a phone that went to sleep

- **Parent / sub-features:** child of AMB-37500, children AMB-37503.1 (the sleep), AMB-37503.2 (the user), AMB-37503.3 (limits)
- **What it does:** Says plainly when the phone slept through the end, and never shows a clock that stopped at the sleep as if it ran on.
- **Rules and edge cases:**
  - 1. A phone that slept through the end says so plainly, on the rule in AMB-34200.
  - 2. The app never shows a stopped clock as if it ran on, on the rule in AMB-37504.
  - 3. A user who looks sees the last time the phone was awake, on the rule in AMB-37503.
  - 4. The app never changes the session's own end for the sleep, on the rule in AMB-37503.
  - 5. A user who unlocks sees the session ended at its own end, on the rule in AMB-37500.
  - 6. The app never counts the sleep as a pause the user chose, on the rule in AMB-37504.
  - 7. A user who sets the phone to stay awake sees the end notice play, on the rule in AMB-37503.
- **Data:** the session's own end time.
- **API and events:** none.
- **UI:** the session screen; states: phone slept.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37500.
- **Acceptance:**
  - [ ] Sleep named.
  - [ ] Nothing looks live.
  - [ ] Last awake time shown.
  - [ ] End kept.
  - [ ] Staying awake works.
- **Test plan:** unit (sleep path), manual script (let the phone sleep through an end).
- **Sources:** our design.
- **Baseline:** no rule covers an overrun on a phone that went to sleep at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37504 What an overrun never changes

- **Parent / sub-features:** child of AMB-37500, children AMB-37504.1 (the limits), AMB-37504.2 (the user), AMB-37504.3 (limits)
- **What it does:** Keeps an overrun extra time after the end, and never a change to the session's own length, sound or history.
- **Rules and edge cases:**
  - 1. An overrun never changes the session's own set length, on the rule in AMB-37504.
  - 2. An overrun never changes the session's own sound, on the rule in AMB-37504.
  - 3. An overrun never changes the next session's own settings, on the rule in AMB-37504.
  - 4. An overrun never changes the user's own history of focus time, on the rule in AMB-37504.
  - 5. An overrun never changes another device's own session, on the rule in AMB-37504.
  - 6. An overrun never changes the sound's own layers, on the rule in AMB-37504.
  - 7. An overrun never changes the user's own reminders, on the rule in AMB-37504.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any overrun.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-37500.
- **Acceptance:**
  - [ ] Length kept.
  - [ ] Sound kept.
  - [ ] Next settings kept.
  - [ ] Focus time kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (overrun a session and compare the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what an overrun never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
