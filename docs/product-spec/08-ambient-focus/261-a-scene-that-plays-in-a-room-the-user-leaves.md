# 08.261 Ambient focus: a scene that plays in a room the user leaves

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session heard through the home's own speakers is AMB-25300, a session in a shared office is AMB-25600, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-26100 A scene that plays in a room the user leaves

- **Parent / sub-features:** child of AMB-25300, children AMB-26100.1 (the leave), AMB-26100.2 (the user), AMB-26100.3 (limits)
- **What it does:** Keeps a scene playing in the room the user left and never follows them into the next room on its own.
- **Rules and edge cases:**
  - 1. A scene keeps playing in the room where the user started it, on the rule in AMB-25300.
  - 2. The app never moves the sound to another room's speakers by itself, on the rule in AMB-26104.
  - 3. A user who leaves a room finds the session running where they left it, on the rule in AMB-26100.
  - 4. The app never stops a scene because the user walked away with the phone, on the rule in AMB-24500.
  - 5. A session in a room the user left keeps its own timer counting, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never shows the user which room the sound is in, on the rule in AMB-26100.
  - 7. A user who ends the session from another room ends it in the room, on the rule in AMB-25302.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: room left.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-25300.
- **Acceptance:**
  - [ ] Sound stays in the room.
  - [ ] Nothing moves alone.
  - [ ] Session keeps running.
  - [ ] Timer counts.
  - [ ] End from anywhere works.
- **Test plan:** unit (room path), manual script (leave a room with a session playing there).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a room the user leaves.
- **Arabic and RTL:** Direction independent.

### AMB-26101 A room the user comes back to

- **Parent / sub-features:** child of AMB-26100, children AMB-26101.1 (the return), AMB-26101.2 (the user), AMB-26101.3 (limits)
- **What it does:** Picks a session up where it is when the user comes back to the room, and never restarts it.
- **Rules and edge cases:**
  - 1. A user who comes back finds the session where it should be, on the rule in AMB-26100.
  - 2. The app never restarts a session because the user left the room, on the rule in AMB-26104.
  - 3. A user who comes back after the session ended sees its own summary, on the rule in AMB-15603.
  - 4. The app never counts the time in another room as a new session, on the rule in AMB-26101.
  - 5. A user who comes back to a room whose own speakers went quiet sees that plainly, on the rule in AMB-25303.
  - 6. The app never changes the scene's own level when the user comes back, on the rule in AMB-9600.
  - 7. A user who comes back and ends the session sees the stretch it ran, on the rule in AMB-15603.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: room returned to.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-26100.
- **Acceptance:**
  - [ ] Session where it should be.
  - [ ] Nothing restarted.
  - [ ] Summary after an end.
  - [ ] Quiet shown.
  - [ ] Stretch honest.
- **Test plan:** unit (return path), manual script (leave a room and come back).
- **Sources:** our design.
- **Baseline:** no rule covers a room the user comes back to at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26102 A scene that plays to an empty room

- **Parent / sub-features:** child of AMB-26100, children AMB-26102.1 (the empty), AMB-26102.2 (the user), AMB-26102.3 (limits)
- **What it does:** Ends a scene in a room nobody is in, and never counts the empty time as listening.
- **Rules and edge cases:**
  - 1. A session that runs to its own end in an empty room ends, on the rule in `packages/core/src/focus-timer.ts`.
  - 2. The app never keeps a scene playing past its own end in an empty room, on the rule in AMB-26104.
  - 3. A user who comes back to an ended session sees the stretch they were in the room for, on the rule in AMB-15603.
  - 4. The app never counts the empty room's own time as listening, on the rule in AMB-26102.
  - 5. A user who starts a session and leaves at once sees no listening time, on the rule in AMB-15603.
  - 6. The app never tells the user the room was empty.
  - 7. A session in an empty room that the user ends from elsewhere ends as any other, on the rule in AMB-26100.
- **Data:** the session's own output and record.
- **API and events:** none.
- **UI:** the session; states: empty room.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-26100.
- **Acceptance:**
  - [ ] Ends on time.
  - [ ] Nothing plays past the end.
  - [ ] Empty time not counted.
  - [ ] Nothing said.
  - [ ] End from elsewhere works.
- **Test plan:** unit (empty path), manual script (leave a session running in a room to its end).
- **Sources:** our design.
- **Baseline:** no rule covers a scene that plays to an empty room at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26103 A room whose own speakers keep the sound

- **Parent / sub-features:** child of AMB-26100, children AMB-26103.1 (the speakers), AMB-26103.2 (the user), AMB-26103.3 (limits)
- **What it does:** Keeps the room's own speakers playing while the user's phone leaves and never brings the sound to the phone unasked.
- **Rules and edge cases:**
  - 1. A room's own speakers keep the scene when the phone leaves the room, on the rule in AMB-25300.
  - 2. The app never starts the phone's own speaker as the phone leaves, on the rule in AMB-26104.
  - 3. A user who comes back with the phone finds the room's speakers still playing, on the rule in AMB-26101.
  - 4. The app never counts the phone's own silence as a stopped session, on the rule in AMB-26103.
  - 5. A user who ends the session from the phone stops the room's speakers, on the rule in AMB-25302.
  - 6. The app never moves the sound to the phone when the room's speakers drop, on the rule in AMB-25303.
  - 7. A room whose own speakers stop leaves the session ended or paused as the user set it, on the rule in AMB-26100.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: phone away, room playing.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-26100.
- **Acceptance:**
  - [ ] Room keeps playing.
  - [ ] Phone stays quiet.
  - [ ] End stops the room.
  - [ ] Nothing moved.
  - [ ] User's own setting kept.
- **Test plan:** unit (speakers path), manual script (leave the room with the phone while the room plays).
- **Sources:** our design.
- **Baseline:** no rule covers a room whose own speakers keep the sound at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26104 What leaving a room never changes

- **Parent / sub-features:** child of AMB-26100, children AMB-26104.1 (the limits), AMB-26104.2 (the user), AMB-26104.3 (limits)
- **What it does:** Keeps leaving a room a move by the user, and never a change to the scene, the room's own speakers, or the user's own record beyond its stretch.
- **Rules and edge cases:**
  - 1. Leaving a room never changes the scene or its layers, on the rule in AMB-200.
  - 2. Leaving a room never changes the room's own speaker settings, on the rule in AMB-25301.
  - 3. Leaving a room never changes the user's own record beyond its stretch, on the rule in AMB-15603.
  - 4. Leaving a room never changes the phone's own volume, on the rule in AMB-9600.
  - 5. Leaving a room never changes another person's own session in the home, on the rule in AMB-26100.
  - 6. Leaving a room never changes what the user hears in their next session, on the rule in AMB-26102.
  - 7. Leaving a room never changes the app's own output choice for later, on the rule in AMB-26103.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any leave.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-26100.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Room settings untouched.
  - [ ] Record honest.
  - [ ] Volume untouched.
  - [ ] Next session normal.
- **Test plan:** unit (no stored change), manual script (leave a room and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what leaving a room never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
