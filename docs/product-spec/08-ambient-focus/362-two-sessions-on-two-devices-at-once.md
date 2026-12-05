# 08.362 Ambient focus: two sessions on two devices at once

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session on a second device is AMB-32700, a session the user hears with someone else is AMB-34100, and timer state lives in `packages/core/src/focus-timer.ts`.

### AMB-36200 Two sessions on two devices at once

- **Parent / sub-features:** child of AMB-32700, children AMB-36200.1 (the second device), AMB-36200.2 (the user), AMB-36200.3 (limits)
- **What it does:** Lets a user run a session on a phone and another on a laptop, and never counts the two as one session's time.
- **Rules and edge cases:**
  - 1. A user runs a session on two devices at once, on the rule in AMB-32700.
  - 2. The app never counts two devices as one session's time, on the rule in AMB-36204.
  - 3. A user who looks sees each device named, on the rule in AMB-36200.
  - 4. The app never changes one device's own sound for the other, on the rule in AMB-36200.
  - 5. A user who listens hears each device's own sound, on the rule in AMB-36202.
  - 6. The app never counts the second device as a second user, on the rule in AMB-36204.
  - 7. A user who ends one sees the other keep running, on the rule in AMB-36201.
- **Data:** each session's own start time.
- **API and events:** none.
- **UI:** both session screens; states: two running.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-32700.
- **Acceptance:**
  - [ ] Both run.
  - [ ] Time counted apart.
  - [ ] Each named.
  - [ ] Sounds kept.
  - [ ] Ending one keeps the other.
- **Test plan:** unit (two device path), manual script (start a session on a phone and a laptop).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds session time at commit 37105ab and no rule covers two devices at once.
- **Arabic and RTL:** Direction independent.

### AMB-36201 A session ended on the other device

- **Parent / sub-features:** child of AMB-36200, children AMB-36201.1 (the end), AMB-36201.2 (the user), AMB-36201.3 (limits)
- **What it does:** Ends a session on one device without ending the other, and never leaves a sound playing on a device the user ended it on.
- **Rules and edge cases:**
  - 1. Ending on one device leaves the other running, on the rule in AMB-32700.
  - 2. The app never leaves a sound playing on a device the user ended, on the rule in AMB-36204.
  - 3. A user who ends one sees the other named as still running, on the rule in AMB-36201.
  - 4. The app never changes the other session's own clock for the end, on the rule in AMB-36201.
  - 5. A user who looks sees each device's own end time, on the rule in AMB-36200.
  - 6. The app never counts the end as ending both, on the rule in AMB-36204.
  - 7. A user who ends both sees one plain confirmation each, on the rule in AMB-36201.
- **Data:** each session's own end time.
- **API and events:** none.
- **UI:** both session screens; states: one ended.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36200.
- **Acceptance:**
  - [ ] Other keeps running.
  - [ ] No stray sound.
  - [ ] Other named.
  - [ ] Clock kept.
  - [ ] Both can end.
- **Test plan:** unit (end path), manual script (end a session on the phone and check the laptop).
- **Sources:** our design.
- **Baseline:** no rule covers a session ended on the other device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-36202 A user who hears both devices in one room

- **Parent / sub-features:** child of AMB-36200, children AMB-36202.1 (the echo), AMB-36202.2 (the user), AMB-36202.3 (limits)
- **What it does:** Says plainly when two devices in one room will echo, and never plays the same sound twice by surprise.
- **Rules and edge cases:**
  - 1. Two devices in one room echo, and the app says so plainly, on the rule in AMB-32700.
  - 2. The app never plays the same sound twice without saying so, on the rule in AMB-36204.
  - 3. A user who sees it can keep one device silent, on the rule in AMB-36202.
  - 4. The app never changes the silent device's own session, on the rule in AMB-36202.
  - 5. A user who listens hears one sound after the choice, on the rule in AMB-36200.
  - 6. The app never counts the silent device as ended, on the rule in AMB-36204.
  - 7. A user who moves a device to another room sees the line stop, on the rule in AMB-36202.
- **Data:** each session's own sound.
- **API and events:** none.
- **UI:** both session screens; states: echo likely.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36200.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing doubled.
  - [ ] One can go silent.
  - [ ] Session kept.
  - [ ] Line stops.
- **Test plan:** unit (echo path), manual script (start both devices on a desk).
- **Sources:** our design.
- **Baseline:** no rule covers two devices heard in one room at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-36203 A device that drops off mid session

- **Parent / sub-features:** child of AMB-36200, children AMB-36203.1 (the drop), AMB-36203.2 (the user), AMB-36203.3 (limits)
- **What it does:** Keeps a session running on the device that stays connected, and never ends it because the other went quiet.
- **Rules and edge cases:**
  - 1. A session keeps running on the device that stays connected, on the rule in AMB-32700.
  - 2. The app never ends a session because another device went quiet, on the rule in AMB-36204.
  - 3. A user who looks sees which device is quiet, on the rule in AMB-36203.
  - 4. The app never changes the running session's own clock for the drop, on the rule in AMB-36203.
  - 5. A user who listens still hears the sound, on the rule in AMB-36200.
  - 6. The app never counts the drop as a pause, on the rule in AMB-36204.
  - 7. A user whose device comes back sees it resume where it was, on the rule in AMB-36203.
- **Data:** each session's own connection.
- **API and events:** none.
- **UI:** both session screens; states: one quiet.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36200.
- **Acceptance:**
  - [ ] Other keeps running.
  - [ ] Nothing ended.
  - [ ] Quiet one named.
  - [ ] Sound kept.
  - [ ] Resume works.
- **Test plan:** unit (drop path), manual script (turn off one device's network mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a device that drops off mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-36204 What a second device never changes

- **Parent / sub-features:** child of AMB-36200, children AMB-36204.1 (the limits), AMB-36204.2 (the user), AMB-36204.3 (limits)
- **What it does:** Keeps a second device a second session, and never a change to the first one's settings, time or history.
- **Rules and edge cases:**
  - 1. A second device never changes the first session's own sound, on the rule in AMB-36204.
  - 2. A second device never changes the first session's own length, on the rule in AMB-36204.
  - 3. A second device never changes the first session's own history, on the rule in AMB-36204.
  - 4. A second device never changes the user's own account, on the rule in AMB-36204.
  - 5. A second device never changes the sound's own layers, on the rule in AMB-36204.
  - 6. A second device never changes a shared session's own sound, on the rule in AMB-34100.
  - 7. A second device never changes the user's own volume, on the rule in AMB-36204.
- **Data:** none.
- **API and events:** none.
- **UI:** both session screens; states: any second device.
- **Repo placement:** `packages/core/src/focus-timer.ts` for session time.
- **Dependencies:** AMB-36200.
- **Acceptance:**
  - [ ] Sound kept.
  - [ ] Length kept.
  - [ ] History kept.
  - [ ] Account kept.
  - [ ] Volume kept.
- **Test plan:** unit (no stored change), manual script (start a second device and compare the first).
- **Sources:** our design.
- **Baseline:** no rule covers what a second device never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
