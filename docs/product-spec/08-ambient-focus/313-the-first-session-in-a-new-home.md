# 08.313 Ambient focus: the first session in a new home

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's own first session on a new phone is AMB-28100, testing a scene's own sound is AMB-9200, and the record lives in `packages/db/src/repos/focus-extras.ts`.

### AMB-31300 The first session in a new home

- **Parent / sub-features:** child of AMB-28100, children AMB-31300.1 (the new room), AMB-31300.2 (the listener), AMB-31300.3 (limits)
- **What it does:** Plays the user's own scene in a new room at the volume they set, and never assumes the new room sounds like the last one.
- **Rules and edge cases:**
  - 1. A first session in a new home plays the user's own scene at their own volume, on the rule in AMB-28100.
  - 2. The app never assumes a new room sounds like the last one, on the rule in AMB-31304.
  - 3. A user who starts a session after moving sees one plain line about testing the sound, on the rule in AMB-31300.
  - 4. The app never changes the scene for a new room on its own, on the rule in AMB-31300.
  - 5. A user who tests the sound sees it play as it will in the session, on the rule in AMB-9200.
  - 6. The app never counts a new home as a new account, on the rule in AMB-31304.
  - 7. A user who moves again sees the same plain line, on the rule in AMB-31301.
- **Data:** the session's own scene and volume.
- **API and events:** none.
- **UI:** the player; states: first session here.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-28100.
- **Acceptance:**
  - [ ] Own scene plays.
  - [ ] Nothing assumed about the room.
  - [ ] Line shown.
  - [ ] Test available.
  - [ ] Line on the next move.
- **Test plan:** unit (new-room path), manual script (play a session after changing the phone's own location).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/focus-extras.ts` holds the record at commit 37105ab and no rule covers a first session in a new home.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-31301 A room the user's own scene does not fit

- **Parent / sub-features:** child of AMB-31300, children AMB-31301.1 (the mismatch), AMB-31301.2 (the listener), AMB-31301.3 (limits)
- **What it does:** Says plainly when a scene's own bed is too much for a small room, and never swaps the scene.
- **Rules and edge cases:**
  - 1. A scene too big for a small room says so in one plain line, on the rule in AMB-31300.
  - 2. The app never swaps the user's own scene for a smaller one, on the rule in AMB-31304.
  - 3. A user who sees the line can lower the volume or pick another scene, on the rule in AMB-31301.
  - 4. The app never labels a room by its own size on its own, on the rule in AMB-31301.
  - 5. A user in a large room sees no line, on the rule in AMB-31300.
  - 6. The app never counts a mismatch as a broken scene, on the rule in AMB-31304.
  - 7. A user who picks another scene sees the line go, on the rule in AMB-31301.
- **Data:** the session's own scene.
- **API and events:** none.
- **UI:** the player; states: scene too big.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-31300.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Scene kept.
  - [ ] Ways to adjust offered.
  - [ ] No room labelled.
  - [ ] Line gone with another scene.
- **Test plan:** unit (mismatch path), manual script (play a large scene in a small room).
- **Sources:** our design.
- **Baseline:** no rule covers a room the user's own scene does not fit at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-31302 A session the user runs before the furniture arrives

- **Parent / sub-features:** child of AMB-31300, children AMB-31302.1 (the empty room), AMB-31302.2 (the listener), AMB-31302.3 (limits)
- **What it does:** Plays a scene in an empty room with a long echo, and never adds a sound to soak it up.
- **Rules and edge cases:**
  - 1. A scene plays in an empty room as any other, on the rule in AMB-31300.
  - 2. The app never adds a sound to soak up an echo, on the rule in AMB-31304.
  - 3. A user who hears an echo sees one plain line about the room, on the rule in AMB-31302.
  - 4. The app never changes the scene's own mix for an echo, on the rule in AMB-31302.
  - 5. A user who moves a sofa in later hears the same scene, on the rule in AMB-31300.
  - 6. The app never counts an echo as a broken speaker, on the rule in AMB-31304.
  - 7. A user who turns the volume down hears the echo less, on the rule in AMB-31302.
- **Data:** the session's own scene.
- **API and events:** none.
- **UI:** the player; states: empty room.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-31300.
- **Acceptance:**
  - [ ] Scene plays.
  - [ ] Nothing added.
  - [ ] Line shown.
  - [ ] Mix unchanged.
  - [ ] Same after furnishing.
- **Test plan:** unit (empty-room path), manual script (play a scene in an unfurnished room).
- **Sources:** our design.
- **Baseline:** no rule covers a session run before the furniture arrives at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-31303 A session in a new home with a new neighbour

- **Parent / sub-features:** child of AMB-31300, children AMB-31303.1 (the neighbour), AMB-31303.2 (the listener), AMB-31303.3 (limits)
- **What it does:** Keeps a scene steady when a new neighbour's noise starts, and never reacts to it.
- **Rules and edge cases:**
  - 1. A scene plays at the user's own volume through a new neighbour's noise, on the rule in AMB-31300.
  - 2. The app never reacts to a sound outside the app, on the rule in AMB-31304.
  - 3. A user who hears the neighbour sees one plain line about a steadier scene, on the rule in AMB-31303.
  - 4. The app never turns the app's own microphone on to listen, on the rule in AMB-31303.
  - 5. A user who picks a steadier scene sees it start without a gap, on the rule in AMB-31300.
  - 6. The app never counts the neighbour as part of the scene, on the rule in AMB-31304.
  - 7. A user who moves rooms sees the same scene at the same volume, on the rule in AMB-31303.
- **Data:** the session's own scene and volume.
- **API and events:** none.
- **UI:** the player; states: neighbour noise.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-31300.
- **Acceptance:**
  - [ ] Volume held.
  - [ ] No reaction.
  - [ ] Line shown.
  - [ ] Microphone never on.
  - [ ] Same in another room.
- **Test plan:** unit (neighbour path), manual script (play a session while a new neighbour's music starts).
- **Sources:** our design.
- **Baseline:** no rule covers a session in a new home with a new neighbour at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-31304 What a new home never changes

- **Parent / sub-features:** child of AMB-31300, children AMB-31304.1 (the limits), AMB-31304.2 (the listener), AMB-31304.3 (limits)
- **What it does:** Keeps a new home a place the user plays a scene, and never a change to their scenes, their settings or their record.
- **Rules and edge cases:**
  - 1. A new home never changes the user's own scene list, on the rule in AMB-31304.
  - 2. A new home never changes the timer's own settings, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. A new home never changes the volume the user set, on the rule in AMB-30303.
  - 4. A new home never changes the user's own record, on the rule in AMB-31304.
  - 5. A new home never changes what the app stores about where the user lives, on the rule in AMB-31304.
  - 6. A new home never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. A new home never changes another person's own record, on the rule in AMB-26600.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any home.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-31300.
- **Acceptance:**
  - [ ] Scene list kept.
  - [ ] Timer settings kept.
  - [ ] Volume kept.
  - [ ] Record kept.
  - [ ] Nothing stored about the home.
- **Test plan:** unit (no stored change), manual script (play in two different rooms and compare the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a new home never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
