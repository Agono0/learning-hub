# 08.364 Ambient focus: a session set to start at a time

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session paused overnight is AMB-34900, a session that ends with a spoken notice is AMB-34200, and timer state lives in `packages/core/src/focus-timer.ts`.

### AMB-36400 A session set to start at a time

- **Parent / sub-features:** child of AMB-32600, children AMB-36400.1 (the time), AMB-36400.2 (the user), AMB-36400.3 (limits)
- **What it does:** Starts a session at the time the user picked, and never starts it early or without the sound they chose.
- **Rules and edge cases:**
  - 1. A session starts at the time the user picked, on the rule in AMB-32600.
  - 2. The app never starts a session early, on the rule in AMB-36404.
  - 3. A user who sets a time sees it written out in plain words, on the rule in AMB-36400.
  - 4. The app never changes the session's own sound for the time, on the rule in AMB-36400.
  - 5. A user who listens at that time hears the sound, on the rule in AMB-36402.
  - 6. The app never counts the set time as a reminder, on the rule in AMB-36404.
  - 7. A user who changes the time sees the new one used, on the rule in AMB-36401.
- **Data:** the session's own start time.
- **API and events:** none.
- **UI:** the session screen; states: start time set.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-32600.
- **Acceptance:**
  - [ ] Starts on time.
  - [ ] Nothing early.
  - [ ] Time shown.
  - [ ] Sound kept.
  - [ ] Changing it works.
- **Test plan:** unit (start time path), manual script (set a start two minutes ahead).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers a session set to start at a time.
- **Arabic and RTL:** The time reads in the user's own direction.

### AMB-36401 A time the phone cannot start a session at

- **Parent / sub-features:** child of AMB-36400, children AMB-36401.1 (the miss), AMB-36401.2 (the user), AMB-36401.3 (limits)
- **What it does:** Says plainly when the phone could not start a session at the set time, and never pretends the session ran.
- **Rules and edge cases:**
  - 1. A missed start says so in plain words, on the rule in AMB-32600.
  - 2. The app never pretends a session ran when it did not, on the rule in AMB-36404.
  - 3. A user who opens the app sees the miss named with its time, on the rule in AMB-36401.
  - 4. The app never changes the user's own history with a session that did not run, on the rule in AMB-36401.
  - 5. A user who looks sees a plain way to start it now, on the rule in AMB-36400.
  - 6. The app never counts the miss as a pause, on the rule in AMB-34900.
  - 7. A user who starts it now sees the session run its full length, on the rule in AMB-36401.
- **Data:** the session's own start time.
- **API and events:** none.
- **UI:** the session screen; states: start missed.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36400.
- **Acceptance:**
  - [ ] Miss named.
  - [ ] Nothing pretended.
  - [ ] Time shown.
  - [ ] History honest.
  - [ ] Starting now works.
- **Test plan:** unit (miss path), manual script (set a start time with the phone off).
- **Sources:** our design.
- **Baseline:** no rule covers a time the phone cannot start a session at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-36402 A set time that falls while another session runs

- **Parent / sub-features:** child of AMB-36400, children AMB-36402.1 (the overlap), AMB-36402.2 (the user), AMB-36402.3 (limits)
- **What it does:** Skips a set start while another session runs, and never plays two sounds at once.
- **Rules and edge cases:**
  - 1. A set start while another session runs is skipped, on the rule in AMB-32600.
  - 2. The app never plays two sounds at once, on the rule in AMB-36404.
  - 3. A user who looks sees the skip named with its time, on the rule in AMB-36402.
  - 4. The app never changes the running session's own sound for the skip, on the rule in AMB-36402.
  - 5. A user who listens hears only the running session, on the rule in AMB-36400.
  - 6. The app never counts the skip as a failed start, on the rule in AMB-36404.
  - 7. A user who ends the running one sees the set start offered again, on the rule in AMB-36402.
- **Data:** the session's own start time.
- **API and events:** none.
- **UI:** the session screen; states: start skipped.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36400.
- **Acceptance:**
  - [ ] Skipped.
  - [ ] One sound.
  - [ ] Skip named.
  - [ ] Running session kept.
  - [ ] Offered again.
- **Test plan:** unit (overlap path), manual script (set a start during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a set time that falls while another session runs at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-36403 A set time the user moves to another day

- **Parent / sub-features:** child of AMB-36400, children AMB-36403.1 (the move), AMB-36403.2 (the user), AMB-36403.3 (limits)
- **What it does:** Moves a set start to another day, and never leaves the old one waiting to fire.
- **Rules and edge cases:**
  - 1. A user moves a set start to another day, on the rule in AMB-32600.
  - 2. The app never leaves the old time waiting to fire, on the rule in AMB-36404.
  - 3. A user who moves it sees the new day written out, on the rule in AMB-36403.
  - 4. The app never changes the session's own sound for the move, on the rule in AMB-36403.
  - 5. A user who listens on the old day hears nothing, on the rule in AMB-36400.
  - 6. The app never counts the move as a second start, on the rule in AMB-36404.
  - 7. A user who moves it back sees the first day used, on the rule in AMB-36403.
- **Data:** the session's own start time.
- **API and events:** none.
- **UI:** the session screen; states: start moved.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36400.
- **Acceptance:**
  - [ ] Moved.
  - [ ] Old time dead.
  - [ ] New day shown.
  - [ ] Sound kept.
  - [ ] Moving back works.
- **Test plan:** unit (move path), manual script (move a start a day later and wait for the old one).
- **Sources:** our design.
- **Baseline:** no rule covers a set time moved to another day at commit 37105ab.
- **Arabic and RTL:** The day reads in the user's own direction.

### AMB-36404 What a set start never changes

- **Parent / sub-features:** child of AMB-36400, children AMB-36404.1 (the limits), AMB-36404.2 (the user), AMB-36404.3 (limits)
- **What it does:** Keeps a set start a way to begin a session, and never a change to the session's own settings or the user's history.
- **Rules and edge cases:**
  - 1. A set start never changes the session's own sound, on the rule in AMB-36404.
  - 2. A set start never changes the session's own length, on the rule in AMB-36404.
  - 3. A set start never changes the user's own history, on the rule in AMB-36404.
  - 4. A set start never changes another set start's own time, on the rule in AMB-36404.
  - 5. A set start never changes the user's own volume, on the rule in AMB-36404.
  - 6. A set start never changes the sound's own layers, on the rule in AMB-36404.
  - 7. A set start never changes the user's own reminders, on the rule in AMB-36404.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any set start.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36400.
- **Acceptance:**
  - [ ] Sound kept.
  - [ ] Length kept.
  - [ ] History kept.
  - [ ] Other times kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (set a start and compare the session's settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a set start never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
