# 08.306 Ambient focus: a session with the phone on a stand

**Status:** reachable - `apps/web/src/lib/audio-graph.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene the user plays on a phone across the room is AMB-28300, a volume the phone buttons change is AMB-30300, and the audio graph lives in `apps/web/src/lib/audio-graph.ts`.

### AMB-30600 A session with the phone on a stand

- **Parent / sub-features:** child of AMB-28300, children AMB-30600.1 (the stand), AMB-30600.2 (the listener), AMB-30600.3 (limits)
- **What it does:** Plays a scene from a phone on a stand at the volume the user set, and never guesses a louder one for the distance.
- **Rules and edge cases:**
  - 1. A session plays at the volume the user set with the phone on a stand, on the rule in AMB-28300.
  - 2. The app never raises the volume because the phone is further away, on the rule in AMB-30604.
  - 3. A user who puts the phone on a stand sees one plain line about the volume, on the rule in AMB-30600.
  - 4. The app never turns the phone's own speaker louder than the user's level, on the rule in AMB-30600.
  - 5. A user who presses the phone's own buttons sees the level change at once, on the rule in AMB-30300.
  - 6. The app never counts the stand as a new output, on the rule in AMB-30604.
  - 7. A user who picks the phone up sees the session carry on unchanged, on the rule in AMB-30602.
- **Data:** the session's own volume.
- **API and events:** none.
- **UI:** the player; states: on a stand.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-28300.
- **Acceptance:**
  - [ ] Volume as set.
  - [ ] No automatic raise.
  - [ ] Line shown.
  - [ ] Buttons followed.
  - [ ] Picking up changes nothing.
- **Test plan:** unit (stand path), manual script (play a session with the phone on a stand across a desk).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` holds the session's own output at commit 37105ab and no rule covers a phone on a stand.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-30601 A scene the user picks for a stand

- **Parent / sub-features:** child of AMB-30600, children AMB-30601.1 (the choice), AMB-30601.2 (the listener), AMB-30601.3 (limits)
- **What it does:** Lets the user pick a scene with a wide bed for a stand, and never labels a scene as best for one.
- **Rules and edge cases:**
  - 1. A user can pick any scene for a phone on a stand, on the rule in AMB-30600.
  - 2. The app never labels a scene as best for a stand, on the rule in AMB-30604.
  - 3. A user who picks a scene sees its own layers in plain words, on the rule in AMB-30601.
  - 4. The app never adds a layer to fill a room on its own, on the rule in AMB-30601.
  - 5. A user who changes a layer sees the scene keep its own volume, on the rule in AMB-30600.
  - 6. The app never counts a stand scene as a new scene, on the rule in AMB-30604.
  - 7. A user who goes back to their own scene sees it as they left it, on the rule in AMB-30601.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the scene list; states: scene picked.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-30600.
- **Acceptance:**
  - [ ] Any scene allowed.
  - [ ] No labels.
  - [ ] Layers in words.
  - [ ] Nothing added.
  - [ ] Own scene unchanged.
- **Test plan:** unit (choice path), manual script (play two scenes on a stand and compare).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the user picks for a stand at commit 37105ab.
- **Arabic and RTL:** The layer names read in the user's own direction.

### AMB-30602 A phone the user takes off the stand

- **Parent / sub-features:** child of AMB-30600, children AMB-30602.1 (the move), AMB-30602.2 (the listener), AMB-30602.3 (limits)
- **What it does:** Keeps a session going when the phone leaves the stand, and never changes the volume for the move.
- **Rules and edge cases:**
  - 1. A session carries on when the phone leaves the stand, on the rule in AMB-30600.
  - 2. The app never changes the volume for the move, on the rule in AMB-30604.
  - 3. A user who picks the phone up sees the same scene at the same level, on the rule in AMB-30602.
  - 4. The app never pauses for a move across a room, on the rule in AMB-30602.
  - 5. A user who walks with the phone sees the timer untouched, on the rule in AMB-30600.
  - 6. The app never counts a move as a new session, on the rule in AMB-30604.
  - 7. A user who puts the phone back sees the session as it was, on the rule in AMB-30602.
- **Data:** the session's own volume.
- **API and events:** none.
- **UI:** the player; states: off the stand.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-30600.
- **Acceptance:**
  - [ ] Session continues.
  - [ ] Volume kept.
  - [ ] No pause.
  - [ ] Timer kept.
  - [ ] Same on return.
- **Test plan:** unit (move path), manual script (take the phone off a stand mid-session).
- **Sources:** our design.
- **Baseline:** no rule covers a phone the user takes off the stand at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-30603 The end notice heard from a stand

- **Parent / sub-features:** child of AMB-30600, children AMB-30603.1 (the notice), AMB-30603.2 (the listener), AMB-30603.3 (limits)
- **What it does:** Plays the session's own end notice at the user's level from a stand, and never repeats it louder.
- **Rules and edge cases:**
  - 1. An end notice plays at the user's own level from a stand, on the rule in AMB-30600.
  - 2. The app never repeats the notice louder to reach across a room, on the rule in AMB-30604.
  - 3. A user who cannot hear it sees the end on the phone's own screen, on the rule in AMB-30603.
  - 4. The app never plays the notice more than once, on the rule in AMB-30603.
  - 5. A user who set a spoken notice hears it at their own level, on the rule in AMB-9500.
  - 6. The app never counts a missed notice as a missed session, on the rule in AMB-30604.
  - 7. A user who walks over sees the same time the timer had, on the rule in AMB-30603.
- **Data:** the session's own end notice.
- **API and events:** none.
- **UI:** the player; states: ending.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-30600.
- **Acceptance:**
  - [ ] Notice at the user's level.
  - [ ] Nothing louder.
  - [ ] End on screen.
  - [ ] Notice once.
  - [ ] Same time shown.
- **Test plan:** unit (notice path), manual script (end a session with the phone on a stand across a room).
- **Sources:** our design.
- **Baseline:** no rule covers an end notice heard from a stand at commit 37105ab.
- **Arabic and RTL:** The screen's own words read in the user's direction.

### AMB-30604 What a stand never changes

- **Parent / sub-features:** child of AMB-30600, children AMB-30604.1 (the limits), AMB-30604.2 (the listener), AMB-30604.3 (limits)
- **What it does:** Keeps a stand a place the phone sits, and never a reason to change the scene, the timer or the record.
- **Rules and edge cases:**
  - 1. A stand never changes the scene's own layers, on the rule in AMB-30604.
  - 2. A stand never changes the timer's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. A stand never changes the volume the user set, on the rule in AMB-30300.
  - 4. A stand never changes the session's own record, on the rule in AMB-30604.
  - 5. A stand never turns the app's own microphone on, on the rule in AMB-30604.
  - 6. A stand never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. A stand never changes what the app stores about the user, on the rule in AMB-30604.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any stand.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-30600.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Record kept.
  - [ ] Microphone never on.
- **Test plan:** unit (no stored change), manual script (play with and without a stand and compare the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a stand never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
