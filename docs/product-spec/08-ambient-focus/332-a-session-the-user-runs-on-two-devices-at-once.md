# 08.332 Ambient focus: a session the user runs on two devices at once

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user starts from the menu bar is AMB-23200, a session the user hears with the screen off is AMB-32100, and the focus timer lives in `packages/core/src/focus-timer.ts`.

### AMB-33200 A session the user runs on two devices at once

- **Parent / sub-features:** child of AMB-23200, children AMB-33200.1 (the pair), AMB-33200.2 (the user), AMB-33200.3 (limits)
- **What it does:** Runs one session on two of the user's own devices with one timer, and never counts the time twice.
- **Rules and edge cases:**
  - 1. A user runs one session on two of their own devices, on the rule in AMB-23200.
  - 2. The app never counts the same time twice, on the rule in AMB-33204.
  - 3. A user who looks on either device sees the same time left, on the rule in AMB-33200.
  - 4. The app never changes the session's own length for a second device, on the rule in AMB-33200.
  - 5. A user who ends it on one device sees it end on the other, on the rule in AMB-33202.
  - 6. The app never counts two devices as two sessions, on the rule in AMB-33204.
  - 7. A user who starts on a third device sees the same session again, on the rule in AMB-33201.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: two devices.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-23200.
- **Acceptance:**
  - [ ] One timer on both.
  - [ ] Time counted once.
  - [ ] Same time left.
  - [ ] Ends on both.
  - [ ] Third device joins.
- **Test plan:** unit (two device path), manual script (start a session on a phone and a laptop).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` runs a session's own timer at commit 37105ab and no rule covers one session on two devices.
- **Arabic and RTL:** Direction independent.

### AMB-33201 A device that was offline when the session ended

- **Parent / sub-features:** child of AMB-33200, children AMB-33201.1 (the offline device), AMB-33201.2 (the user), AMB-33201.3 (limits)
- **What it does:** Tells an offline device that the session ended when it comes back, and never starts a session on its own.
- **Rules and edge cases:**
  - 1. A device that was offline learns the session ended when it returns, on the rule in AMB-23200.
  - 2. The app never starts a session on a device that comes back, on the rule in AMB-33204.
  - 3. A user who opens the offline device sees the session ended and its time, on the rule in AMB-33201.
  - 4. The app never counts offline time as focus, on the rule in AMB-33201.
  - 5. A user who starts a new session sees it on both devices, on the rule in AMB-33200.
  - 6. The app never counts a return as a second session, on the rule in AMB-33204.
  - 7. A user who ends a session while one device is offline sees that device agree later, on the rule in AMB-33201.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: device back online.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the session's own record.
- **Dependencies:** AMB-33200.
- **Acceptance:**
  - [ ] Ended state reaches it.
  - [ ] Nothing starts.
  - [ ] Time shown.
  - [ ] Offline time not counted.
  - [ ] Both devices agree.
- **Test plan:** unit (offline path), manual script (end a session with one device in flight mode).
- **Sources:** our design.
- **Baseline:** no rule covers a device that was offline when the session ended at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33202 A session the user ends on one device

- **Parent / sub-features:** child of AMB-33200, children AMB-33202.1 (the end), AMB-33202.2 (the user), AMB-33202.3 (limits)
- **What it does:** Ends a session on both devices from one, and never keeps the sound playing on the other.
- **Rules and edge cases:**
  - 1. A user ends a session on one device and it ends on the other, on the rule in AMB-23200.
  - 2. The app never keeps a sound playing on the other device, on the rule in AMB-33204.
  - 3. A user who ends it sees the time kept once, on the rule in AMB-33202.
  - 4. The app never changes the other device's own volume for the end, on the rule in AMB-33202.
  - 5. A user who looks at the other device sees the session ended, on the rule in AMB-33200.
  - 6. The app never counts one end as two, on the rule in AMB-33204.
  - 7. A user who starts again sees a fresh session on both, on the rule in AMB-33202.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: ended from one device.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-33200.
- **Acceptance:**
  - [ ] Both end.
  - [ ] No sound left.
  - [ ] Time counted once.
  - [ ] Volume kept.
  - [ ] Fresh start on both.
- **Test plan:** unit (end path), manual script (end a session on one of two devices).
- **Sources:** our design.
- **Baseline:** no rule covers ending a session on one of two devices at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33203 Two devices with different sounds

- **Parent / sub-features:** child of AMB-33200, children AMB-33203.1 (the sounds), AMB-33203.2 (the user), AMB-33203.3 (limits)
- **What it does:** Lets each of the user's own devices play a different sound in one session, and never forces one device's sound onto the other.
- **Rules and edge cases:**
  - 1. Each of the user's own devices plays its own sound in one session, on the rule in AMB-23200.
  - 2. The app never forces one device's own sound onto another, on the rule in AMB-33204.
  - 3. A user who picks a sound on one device sees the other keep its own, on the rule in AMB-33203.
  - 4. The app never changes the other device's own volume, on the rule in AMB-33203.
  - 5. A user who looks sees one timer and two sounds, on the rule in AMB-33200.
  - 6. The app never counts two sounds as two sessions, on the rule in AMB-33204.
  - 7. A user who picks the same sound on both hears it on both, on the rule in AMB-33203.
- **Data:** each device's own sound.
- **API and events:** none.
- **UI:** the session; states: two sounds.
- **Repo placement:** `packages/db/src/repos/audio.ts` for each sound's own setting.
- **Dependencies:** AMB-33200.
- **Acceptance:**
  - [ ] Sound per device.
  - [ ] Nothing forced.
  - [ ] Other device keeps its own.
  - [ ] One timer, two sounds.
  - [ ] Same sound on both works.
- **Test plan:** unit (sound path), manual script (pick different sounds on two devices).
- **Sources:** our design.
- **Baseline:** no rule covers two devices with different sounds at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33204 What a two device session never changes

- **Parent / sub-features:** child of AMB-33200, children AMB-33204.1 (the limits), AMB-33204.2 (the user), AMB-33204.3 (limits)
- **What it does:** Keeps two devices one session, and never a change to the user's own settings, sounds or history.
- **Rules and edge cases:**
  - 1. A two device session never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 2. A two device session never changes a sound the user picked, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 3. A two device session never changes either device's own volume, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 4. A two device session never changes the user's own session history, on the rule in AMB-33204.
  - 5. A two device session never changes another person's own session, on the rule in AMB-33204.
  - 6. A two device session never changes what the app stores about the user's own time, on the rule in AMB-33204.
  - 7. A two device session never changes a device's own power settings, on the rule in AMB-33204.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any two device session.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-33200.
- **Acceptance:**
  - [ ] Settings kept.
  - [ ] Sound kept.
  - [ ] Volumes kept.
  - [ ] History kept.
  - [ ] Device settings kept.
- **Test plan:** unit (no stored change), manual script (run a session on two devices and compare both).
- **Sources:** our design.
- **Baseline:** no rule covers what a two device session never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
