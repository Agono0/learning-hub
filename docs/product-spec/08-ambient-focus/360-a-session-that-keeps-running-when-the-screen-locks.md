# 08.360 Ambient focus: a session that keeps running when the screen locks

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session paused overnight is AMB-34900, a session that survives a dropped connection is AMB-35000, and timer state lives in `packages/core/src/focus-timer.ts`.

### AMB-36000 A session that keeps running when the screen locks

- **Parent / sub-features:** child of AMB-34900, children AMB-36000.1 (the lock), AMB-36000.2 (the user), AMB-36000.3 (limits)
- **What it does:** Keeps a session's own clock running while the phone screen is off, and never counts locked time as a pause.
- **Rules and edge cases:**
  - 1. A session's clock keeps running while the screen is off, on the rule in AMB-34900.
  - 2. The app never counts locked time as a pause, on the rule in AMB-36004.
  - 3. A user who unlocks sees the time that passed, on the rule in AMB-36000.
  - 4. The app never changes the sound's own place for the lock, on the rule in AMB-36000.
  - 5. A user who looks sees one session, not two, on the rule in AMB-36002.
  - 6. The app never counts the lock as a new session, on the rule in AMB-36004.
  - 7. A user who locks for an hour sees the hour counted once, on the rule in AMB-36001.
- **Data:** the session's own start time.
- **API and events:** none.
- **UI:** the session screen; states: screen locked.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-34900.
- **Acceptance:**
  - [ ] Clock keeps running.
  - [ ] No pause counted.
  - [ ] Time shown on unlock.
  - [ ] Sound place kept.
  - [ ] One session.
- **Test plan:** unit (clock path), manual script (lock the phone for ten minutes mid session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers a locked screen.
- **Arabic and RTL:** The time reads in the user's own direction.

### AMB-36001 A lock that outlasts the session's own end

- **Parent / sub-features:** child of AMB-36000, children AMB-36001.1 (the end), AMB-36001.2 (the user), AMB-36001.3 (limits)
- **What it does:** Ends a session on time even while the screen is off, and never waits for the user to unlock to end it.
- **Rules and edge cases:**
  - 1. A session ends on time with the screen off, on the rule in AMB-34900.
  - 2. The app never waits for an unlock to end a session, on the rule in AMB-36004.
  - 3. A user who unlocks later sees when it ended, on the rule in AMB-36001.
  - 4. The app never changes the end's own sound for the lock, on the rule in AMB-36001.
  - 5. A user who looks sees the session finished, not running, on the rule in AMB-36002.
  - 6. The app never counts the late unlock as overtime, on the rule in AMB-36004.
  - 7. A user who starts another sees it start from the unlock, on the rule in AMB-36001.
- **Data:** the session's own end time.
- **API and events:** none.
- **UI:** the session screen; states: ended while locked.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36000.
- **Acceptance:**
  - [ ] Ends on time.
  - [ ] No unlock needed.
  - [ ] End time shown.
  - [ ] End sound kept.
  - [ ] Finished state shown.
- **Test plan:** unit (end path), manual script (lock the phone before a session's end and unlock after).
- **Sources:** our design.
- **Baseline:** no rule covers a lock that outlasts a session's end at commit 37105ab.
- **Arabic and RTL:** The end time reads in the user's own direction.

### AMB-36002 A session the user opens twice from the lock screen

- **Parent / sub-features:** child of AMB-36000, children AMB-36002.1 (the second open), AMB-36002.2 (the user), AMB-36002.3 (limits)
- **What it does:** Shows the session already running when the user opens it again, and never starts a second one beside it.
- **Rules and edge cases:**
  - 1. A session already running shows itself, on the rule in AMB-34900.
  - 2. The app never starts a second session beside a running one, on the rule in AMB-36004.
  - 3. A user who opens it sees the running one in plain words, on the rule in AMB-36002.
  - 4. The app never changes the running session's own clock for the open, on the rule in AMB-36002.
  - 5. A user who looks sees one sound, not two, on the rule in AMB-36000.
  - 6. The app never counts the second open as a restart, on the rule in AMB-36004.
  - 7. A user who wants a new one sees a plain way to end the old first, on the rule in AMB-36002.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session screen; states: already running.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36000.
- **Acceptance:**
  - [ ] Running one shown.
  - [ ] No second session.
  - [ ] Stated plainly.
  - [ ] Clock kept.
  - [ ] One sound.
- **Test plan:** unit (double open path), manual script (open the app twice with a session running).
- **Sources:** our design.
- **Baseline:** no rule covers a session opened twice from the lock screen at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-36003 A lock screen that shows the time left

- **Parent / sub-features:** child of AMB-36000, children AMB-36003.1 (the display), AMB-36003.2 (the user), AMB-36003.3 (limits)
- **What it does:** Shows the time left on the lock screen, and never shows the session's own name to someone else holding the phone.
- **Rules and edge cases:**
  - 1. The lock screen shows the time left, on the rule in AMB-34900.
  - 2. The app never shows a session's own name on a lock screen others can see, on the rule in AMB-36004.
  - 3. A user who looks sees only the minutes, on the rule in AMB-36003.
  - 4. The app never changes the session's own clock for the display, on the rule in AMB-36003.
  - 5. A user who unlocks sees the full session as before, on the rule in AMB-36000.
  - 6. The app never counts the display as a running sound, on the rule in AMB-36004.
  - 7. A user who turns the display off sees the lock screen plain, on the rule in AMB-36003.
- **Data:** the session's own remaining time.
- **API and events:** none.
- **UI:** the lock screen; states: time left.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36000.
- **Acceptance:**
  - [ ] Time shown.
  - [ ] Name hidden.
  - [ ] Minutes only.
  - [ ] Clock kept.
  - [ ] Display removable.
- **Test plan:** unit (display path), manual script (lock the phone with a session running).
- **Sources:** our design.
- **Baseline:** no rule covers a lock screen showing the time left at commit 37105ab.
- **Arabic and RTL:** The minutes read in the user's own direction.

### AMB-36004 What a locked screen never changes

- **Parent / sub-features:** child of AMB-36000, children AMB-36004.1 (the limits), AMB-36004.2 (the user), AMB-36004.3 (limits)
- **What it does:** Keeps a lock a state of the phone, and never a change to the session, the sound or the user's own history.
- **Rules and edge cases:**
  - 1. A lock never changes the session's own start time, on the rule in AMB-36004.
  - 2. A lock never changes the sound's own volume, on the rule in AMB-36004.
  - 3. A lock never changes the user's own history of sessions, on the rule in AMB-36004.
  - 4. A lock never changes the next session's own settings, on the rule in AMB-36004.
  - 5. A lock never changes another device's own session, on the rule in AMB-36004.
  - 6. A lock never changes the sound's own layers, on the rule in AMB-36004.
  - 7. A lock never changes the user's own reminders, on the rule in AMB-36004.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any lock.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36000.
- **Acceptance:**
  - [ ] Start time kept.
  - [ ] Volume kept.
  - [ ] History kept.
  - [ ] Next settings kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (lock and unlock and compare the session).
- **Sources:** our design.
- **Baseline:** no rule covers what a locked screen never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
