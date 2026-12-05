# 08.251 Ambient focus: a session with the sound off and the timer on

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The timer is `packages/core/src/focus-timer.ts`, a session never needs the network is AMB-2300, and a scene the user mutes for a minute is AMB-22900.

### AMB-25100 A session with the sound off and the timer on

- **Parent / sub-features:** child of AMB-22900, children AMB-25100.1 (the silent session), AMB-25100.2 (the user), AMB-25100.3 (limits)
- **What it does:** Lets a user run a session's own timer with no sound at all, and never shows it as a session that played something.
- **Rules and edge cases:**
  - 1. A session runs with the sound off and its own timer counting, on the rule in `packages/core/src/focus-timer.ts`.
  - 2. The app never shows a silent session as playing a scene, on the rule in AMB-25104.
  - 3. A user who starts a silent session picks a length the same way as any other, on the rule in AMB-25100.
  - 4. The app never turns the sound on partway through a silent session, on the rule in AMB-25103.
  - 5. A silent session ends at its own time with no sound to fade, on the rule in AMB-25101.
  - 6. The app never counts a silent session as listening time, on the rule in AMB-15603.
  - 7. A user who starts a silent session on a plane finds it working, on the rule in AMB-2300.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: silent.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-22900.
- **Acceptance:**
  - [ ] Timer counts.
  - [ ] Not called playing.
  - [ ] Length chosen.
  - [ ] Sound stays off.
  - [ ] Works offline.
- **Test plan:** unit (silent state), manual script (start a session with the sound off).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session's own state at commit 37105ab and no rule covers a silent session.
- **Arabic and RTL:** Direction independent.

### AMB-25101 A silent session whose timer ends

- **Parent / sub-features:** child of AMB-25100, children AMB-25101.1 (the end), AMB-25101.2 (the user), AMB-25101.3 (limits)
- **What it does:** Ends a silent session with a quiet notice and never a sound the user turned off.
- **Rules and edge cases:**
  - 1. A silent session ends with a notice the user chose, on the rule in AMB-25100.
  - 2. The app never plays a sound at the end of a silent session, on the rule in AMB-25104.
  - 3. A user who set the phone to vibrate gets a vibration and no sound, on the rule in AMB-25101.
  - 4. The app never turns the sound on to announce the end, on the rule in AMB-25103.
  - 5. A silent session's own summary shows no scene, on the rule in AMB-15603.
  - 6. The app never counts a silent end as a fade out, on the rule in AMB-25101.
  - 7. A user who ends a silent session early sees the same summary, on the rule in AMB-25100.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: silent end.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-25100.
- **Acceptance:**
  - [ ] Quiet notice.
  - [ ] No sound.
  - [ ] Vibration respected.
  - [ ] No scene in summary.
  - [ ] Early end same.
- **Test plan:** unit (end path), manual script (run a silent session to its end).
- **Sources:** our design.
- **Baseline:** no rule covers a silent session whose timer ends at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25102 A silent session the user turns sound on in

- **Parent / sub-features:** child of AMB-25100, children AMB-25102.1 (the change), AMB-25102.2 (the user), AMB-25102.3 (limits)
- **What it does:** Lets a user turn the sound on partway through a silent session and never restarts the timer for it.
- **Rules and edge cases:**
  - 1. A user turns the sound on mid session and the timer keeps counting, on the rule in AMB-25100.
  - 2. The app never restarts the session to bring the sound in, on the rule in AMB-24900.
  - 3. A user who turns the sound on hears the scene from its own start, on the rule in AMB-200.
  - 4. The app never counts the silent stretch as listening time, on the rule in AMB-15603.
  - 5. A session whose sound comes in partway ends with the sound fading as any other, on the rule in AMB-25101.
  - 6. The app never asks the user to pick a scene again when they turn the sound on, on the rule in AMB-25102.
  - 7. A user who turns the sound on and off twice keeps one timer, on the rule in AMB-25100.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: sound on partway.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-25100.
- **Acceptance:**
  - [ ] Timer keeps counting.
  - [ ] No restart.
  - [ ] Scene from its start.
  - [ ] Silent stretch not counted.
  - [ ] One timer.
- **Test plan:** unit (sound on path), manual script (turn the sound on mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a silent session the user turns sound on in at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25103 A silent session and the phone's own volume

- **Parent / sub-features:** child of AMB-25100, children AMB-25103.1 (the volume), AMB-25103.2 (the user), AMB-25103.3 (limits)
- **What it does:** Leaves the phone's own volume alone through a silent session, and never raises it when the session ends.
- **Rules and edge cases:**
  - 1. A silent session leaves the phone's own volume where the user set it, on the rule in AMB-9600.
  - 2. The app never raises the phone's volume to play a notice, on the rule in AMB-25101.
  - 3. A user who turns the phone's volume down during a silent session keeps it down afterwards, on the rule in AMB-25103.
  - 4. The app never sets the phone to silent on the user's behalf, on the rule in AMB-9600.
  - 5. A silent session on a phone already at zero keeps working, on the rule in AMB-25100.
  - 6. The app never shows the phone's own volume as the session's own level, on the rule in AMB-25104.
  - 7. A user who starts a session with sound after a silent one hears it at the scene's own level, on the rule in AMB-25102.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: any volume.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-25100.
- **Acceptance:**
  - [ ] Volume untouched.
  - [ ] No raise.
  - [ ] Down stays down.
  - [ ] Works at zero.
  - [ ] Scene level respected.
- **Test plan:** unit (volume path), manual script (change the phone volume during a silent session).
- **Sources:** our design.
- **Baseline:** no rule covers a silent session and the phone's own volume at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25104 What a silent session never changes

- **Parent / sub-features:** child of AMB-25100, children AMB-25104.1 (the limits), AMB-25104.2 (the user), AMB-25104.3 (limits)
- **What it does:** Keeps a silent session a session without sound, and never a change to the user's own scene, their record, or the app's own settings.
- **Rules and edge cases:**
  - 1. A silent session never changes the user's own scene or its levels, on the rule in AMB-200.
  - 2. A silent session never changes the user's own record beyond its own stretch, on the rule in AMB-15603.
  - 3. A silent session never changes the app's own default length, on the rule in AMB-25100.
  - 4. A silent session never changes another session the user has running, on the rule in AMB-25102.
  - 5. A silent session never changes what the user hears in their next session, on the rule in AMB-25101.
  - 6. A silent session never changes the phone's own sound settings, on the rule in AMB-25103.
  - 7. A silent session never changes a scene the user shares, on the rule in AMB-22300.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any silent session.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-25100.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Record honest.
  - [ ] Default untouched.
  - [ ] Phone untouched.
  - [ ] Shared scene untouched.
- **Test plan:** unit (no stored change beyond the stretch), manual script (run a silent session and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a silent session never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
