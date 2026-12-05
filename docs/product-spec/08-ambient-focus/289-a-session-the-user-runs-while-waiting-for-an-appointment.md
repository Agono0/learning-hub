# 08.289 Ambient focus: a session the user runs while waiting for an appointment

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user ends with a spoken word is AMB-26900, a session the user pauses with the phone's own button is AMB-27000, and the timer is `packages/core/src/focus-timer.ts`.

### AMB-28900 A session the user runs while waiting for an appointment

- **Parent / sub-features:** child of AMB-26900, children AMB-28900.1 (the wait), AMB-28900.2 (the user), AMB-28900.3 (limits)
- **What it does:** Runs a short session in a waiting room with earphones in, and never plays sound out of the phone where others sit.
- **Rules and edge cases:**
  - 1. A session in a waiting room plays through the user's own earphones, on the rule in AMB-26900.
  - 2. The app never plays a scene out of the phone's own speaker where others sit, on the rule in AMB-28904.
  - 3. A user who starts a session while waiting hears it at the level they set, on the rule in AMB-28900.
  - 4. The app never asks the user to confirm the room, on the rule in AMB-28904.
  - 5. A user who is called in mid session can stop it with one tap, on the rule in AMB-27000.
  - 6. The app never counts a stopped wait session as one that did not happen, on the rule in AMB-15603.
  - 7. A user whose earphones are not connected sees a plain line before the scene starts, on the rule in AMB-28901.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: waiting room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-26900.
- **Acceptance:**
  - [ ] Plays through earphones.
  - [ ] Nothing from the phone speaker.
  - [ ] Level as set.
  - [ ] One tap to stop.
  - [ ] Line when earphones are out.
- **Test plan:** unit (waiting room path), manual script (start a session with no earphones connected in a quiet room).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a session in a waiting room.
- **Arabic and RTL:** The plain line reads in the user's own direction.

### AMB-28901 A session the user starts with no earphones

- **Parent / sub-features:** child of AMB-28900, children AMB-28901.1 (no earphones), AMB-28901.2 (the user), AMB-28901.3 (limits)
- **What it does:** Says a scene will play from the phone's own speaker before it starts, and never starts it silently or loudly by surprise.
- **Rules and edge cases:**
  - 1. A start with no earphones says the phone will play the scene, on the rule in AMB-28900.
  - 2. The app never starts a scene at full level with no earphones without that line, on the rule in AMB-28904.
  - 3. A user who sees the line can plug earphones in first, on the rule in AMB-28901.
  - 4. The app never turns the phone's own volume down for the user, on the rule in AMB-28901.
  - 5. A user who goes ahead hears the scene at the level they set, on the rule in AMB-28900.
  - 6. The app never counts the line as a warning about the scene, on the rule in AMB-28904.
  - 7. A user who plugs earphones in later hears the scene move without a jump, on the rule in AMB-28903.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: no earphones.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28900.
- **Acceptance:**
  - [ ] Line before starting.
  - [ ] Nothing surprising.
  - [ ] Earphones offered first.
  - [ ] Volume untouched.
  - [ ] No jump on plugging in.
- **Test plan:** unit (no earphones path), manual script (start a session with nothing plugged in).
- **Sources:** our design.
- **Baseline:** no rule covers a session the user starts with no earphones at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-28902 A session that runs past the user's appointment

- **Parent / sub-features:** child of AMB-28900, children AMB-28902.1 (the overrun), AMB-28902.2 (the user), AMB-28902.3 (limits)
- **What it does:** Keeps a session running past the time the user was called in, and never decides for them that it should stop.
- **Rules and edge cases:**
  - 1. A session keeps running when the user is called in, on the rule in AMB-28900.
  - 2. The app never stops a session because the user walked away from the phone, on the rule in AMB-28904.
  - 3. A user who comes back to the phone sees the session still running, on the rule in AMB-26301.
  - 4. The app never counts the time away as a pause, on the rule in AMB-28902.
  - 5. A user who wants it stopped stops it with one tap, on the rule in AMB-27000.
  - 6. The app never tells the user the session went on too long, on the rule in AMB-28904.
  - 7. A user whose session ends while they are away sees the stretch it ran kept, on the rule in AMB-15603.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: user away.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28900.
- **Acceptance:**
  - [ ] Keeps running.
  - [ ] Not stopped by walking away.
  - [ ] Still running on return.
  - [ ] Not a pause.
  - [ ] Stretch kept.
- **Test plan:** unit (overrun path), manual script (leave the phone during a session and come back).
- **Sources:** our design.
- **Baseline:** no rule covers a session that runs past the user's appointment at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28903 A session the user pauses for the appointment

- **Parent / sub-features:** child of AMB-28900, children AMB-28903.1 (the pause), AMB-28903.2 (the user), AMB-28903.3 (limits)
- **What it does:** Lets a user pause a scene with one tap and pick it up after, and never loses the stretch they had.
- **Rules and edge cases:**
  - 1. A pause holds the session where it was, on the rule in AMB-27000.
  - 2. The app never counts paused time as heard, on the rule in AMB-28904.
  - 3. A user who comes back sees the session where they left it, on the rule in AMB-28903.
  - 4. The app never ends a paused session on its own after a while, on the rule in AMB-28903.
  - 5. A user who resumes hears the scene from the same place, on the rule in AMB-28900.
  - 6. The app never counts a resume as a new session, on the rule in AMB-15603.
  - 7. A user who stops instead of resuming sees the stretch they heard kept, on the rule in AMB-28903.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: paused.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-28900.
- **Acceptance:**
  - [ ] Holds in place.
  - [ ] Paused time not counted.
  - [ ] Same place on return.
  - [ ] Not ended on its own.
  - [ ] Resume not a new session.
- **Test plan:** unit (pause path), manual script (pause a session, wait ten minutes, resume).
- **Sources:** our design.
- **Baseline:** no rule covers a session the user pauses for an appointment at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28904 What a waiting room never changes

- **Parent / sub-features:** child of AMB-28900, children AMB-28904.1 (the limits), AMB-28904.2 (the user), AMB-28904.3 (limits)
- **What it does:** Keeps a waiting room a place the user listens in, and never a change to their scenes, their record, or the phone's own settings.
- **Rules and edge cases:**
  - 1. A waiting room never changes the user's own scenes or their layers, on the rule in AMB-200.
  - 2. A waiting room never changes the user's own record beyond the stretch heard, on the rule in AMB-15603.
  - 3. A waiting room never changes the phone's own volume, on the rule in AMB-9600.
  - 4. A waiting room never changes the app's own default scene, on the rule in AMB-21000.
  - 5. A waiting room never changes another person's own session, on the rule in AMB-23600.
  - 6. A waiting room never changes what the app stores about the user, on the rule in AMB-28904.
  - 7. A waiting room never changes the user's own settings for a room at home, on the rule in AMB-25300.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any waiting room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28900.
- **Acceptance:**
  - [ ] Scenes kept.
  - [ ] Record honest.
  - [ ] Volume kept.
  - [ ] Default kept.
  - [ ] Home settings kept.
- **Test plan:** unit (no stored change), manual script (run a session while waiting and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a waiting room never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
