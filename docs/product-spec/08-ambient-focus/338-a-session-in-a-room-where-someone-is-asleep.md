# 08.338 Ambient focus: a session in a room where someone is asleep

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session in a room with a loud fan is AMB-17600, a scene the user plays with the phone face down is AMB-21700, and the audio engine lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-33800 A session in a room where someone is asleep

- **Parent / sub-features:** child of AMB-17600, children AMB-33800.1 (the room), AMB-33800.2 (the user), AMB-33800.3 (limits)
- **What it does:** Runs a session at a level and with sounds that will not wake someone asleep in the room, and never decides that for the user alone.
- **Rules and edge cases:**
  - 1. A user picks a quiet scene for a room where someone sleeps, on the rule in AMB-17600.
  - 2. The app never decides on its own that a sound is quiet enough, on the rule in AMB-33804.
  - 3. A user who picks it sees the level they set in plain words, on the rule in AMB-33800.
  - 4. The app never raises the level on its own in that room, on the rule in AMB-33800.
  - 5. A user who hears it hears the scene at their own level, on the rule in `apps/web/src/lib/audio-engine.ts`.
  - 6. The app never counts a quiet session as a stopped one, on the rule in AMB-33804.
  - 7. A user who turns the level up sees it stay where they set it, on the rule in AMB-33802.
- **Data:** the user's own volume setting.
- **API and events:** none.
- **UI:** the session; states: quiet room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-17600.
- **Acceptance:**
  - [ ] Quiet scene works.
  - [ ] Nothing decided for them.
  - [ ] Level shown.
  - [ ] No rise on its own.
  - [ ] Turning up sticks.
- **Test plan:** unit (quiet path), manual script (run a session at the lowest level in a dark room).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` runs the sound's own output at commit 37105ab and no rule covers a room where someone is asleep.
- **Arabic and RTL:** Direction independent.

### AMB-33801 A chime that would wake someone

- **Parent / sub-features:** child of AMB-33800, children AMB-33801.1 (the chime), AMB-33801.2 (the user), AMB-33801.3 (limits)
- **What it does:** Ends a session in that room with a mark the user can see instead of a chime, and never chimes without their yes.
- **Rules and edge cases:**
  - 1. A session ends with a mark instead of a chime in that room, on the rule in AMB-17600.
  - 2. The app never chimes in that room without the user's yes, on the rule in AMB-33804.
  - 3. A user who sets it sees one plain line that the chime is off, on the rule in AMB-33801.
  - 4. The app never changes the user's own end sound setting for that room, on the rule in AMB-33801.
  - 5. A user who looks sees the session ended and its own time, on the rule in AMB-33800.
  - 6. The app never counts a quiet end as a missed one, on the rule in AMB-33804.
  - 7. A user who turns the chime back on hears it at their own level, on the rule in AMB-33801.
- **Data:** the session's own end sound.
- **API and events:** none.
- **UI:** the session; states: chime off.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-33800.
- **Acceptance:**
  - [ ] Mark not chime.
  - [ ] No chime unasked.
  - [ ] Line shown.
  - [ ] Setting kept.
  - [ ] Chime back on works.
- **Test plan:** unit (chime path), manual script (let a session end in a quiet room).
- **Sources:** our design.
- **Baseline:** no rule covers a chime that would wake someone at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33802 A scene with a voice in it

- **Parent / sub-features:** child of AMB-33800, children AMB-33802.1 (the voice), AMB-33802.2 (the user), AMB-33802.3 (limits)
- **What it does:** Says plainly when a scene holds a voice, and never plays it in a room where someone is asleep without the user's yes.
- **Rules and edge cases:**
  - 1. A scene with a voice says so in one plain line, on the rule in AMB-17600.
  - 2. The app never plays a voice in that room without the user's yes, on the rule in AMB-33804.
  - 3. A user who sees the line can pick a scene with no voice, on the rule in AMB-33802.
  - 4. The app never removes the voice from a scene, on the rule in AMB-33802.
  - 5. A user who plays it hears the scene as it is, on the rule in AMB-33800.
  - 6. The app never counts a voice as a broken scene, on the rule in AMB-33804.
  - 7. A user who picks one with no voice sees no line, on the rule in AMB-33802.
- **Data:** the scene's own sound.
- **API and events:** none.
- **UI:** the session; states: voice in the scene.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own sound.
- **Dependencies:** AMB-33800.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing played unasked.
  - [ ] Another scene pickable.
  - [ ] Scene kept.
  - [ ] No line without a voice.
- **Test plan:** unit (voice path), manual script (play a scene with a voice in a quiet room).
- **Sources:** our design.
- **Baseline:** no rule covers a scene with a voice in it at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-33803 A person who wakes up during a session

- **Parent / sub-features:** child of AMB-33800, children AMB-33803.1 (the wake), AMB-33803.2 (the user), AMB-33803.3 (limits)
- **What it does:** Lets the user stop the session at once when someone wakes, and never keeps the sound going to the end.
- **Rules and edge cases:**
  - 1. A user stops the session in one tap when someone wakes, on the rule in AMB-17600.
  - 2. The app never asks twice before stopping in that room, on the rule in AMB-33804.
  - 3. A user who stops sees the time they focused kept, on the rule in AMB-33803.
  - 4. The app never counts a stopped session as a finished one, on the rule in AMB-33803.
  - 5. A user who stops sees the sound fade in a moment, on the rule in AMB-33800.
  - 6. The app never counts a wake as a fault of the user's own, on the rule in AMB-33804.
  - 7. A user who starts again later sees a fresh timer, on the rule in AMB-33803.
- **Data:** the session's own time.
- **API and events:** none.
- **UI:** the session; states: stopped.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-33800.
- **Acceptance:**
  - [ ] One tap stops.
  - [ ] No second ask.
  - [ ] Time kept.
  - [ ] Short fade.
  - [ ] Fresh start later.
- **Test plan:** unit (stop path), manual script (stop a session in a quiet room).
- **Sources:** our design.
- **Baseline:** no rule covers a person who wakes up during a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-33804 What a quiet room never changes

- **Parent / sub-features:** child of AMB-33800, children AMB-33804.1 (the limits), AMB-33804.2 (the user), AMB-33804.3 (limits)
- **What it does:** Keeps a quiet room a choice about level and sound, and never a change to the user's settings, history or another person's rest.
- **Rules and edge cases:**
  - 1. A quiet room never changes the user's own last settings, on the rule in `packages/db/src/repos/focus-extras.ts`.
  - 2. A quiet room never changes a sound the user picked, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 3. A quiet room never changes the phone's own volume, on the rule in AMB-33804.
  - 4. A quiet room never changes the user's own session history, on the rule in AMB-33804.
  - 5. A quiet room never changes another person's own session, on the rule in AMB-33804.
  - 6. A quiet room never changes what the app stores about the user's own time, on the rule in AMB-33804.
  - 7. A quiet room never changes another app's own sounds on the phone, on the rule in AMB-33804.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any quiet room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the sound's own output.
- **Dependencies:** AMB-33800.
- **Acceptance:**
  - [ ] Settings kept.
  - [ ] Sound kept.
  - [ ] Phone volume kept.
  - [ ] History kept.
  - [ ] Other apps kept.
- **Test plan:** unit (no stored change), manual script (run a quiet session and compare settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a quiet room never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
