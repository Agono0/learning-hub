# 08.302 Ambient focus: noise that comes through the wall

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session in a hotel room is AMB-28600, a scene the user plays during a power cut is AMB-28400, and soundscape data lives in `packages/core/src/focus-soundscape.ts`.

### AMB-30200 Noise that comes through the wall

- **Parent / sub-features:** child of AMB-28600, children AMB-30200.1 (the neighbour's noise), AMB-30200.2 (the listener), AMB-30200.3 (limits)
- **What it does:** Keeps a scene steady when a neighbour's noise comes and goes, and never reacts to a sound it cannot know about.
- **Rules and edge cases:**
  - 1. A scene plays at the volume the user set while a neighbour's noise comes and goes, on the rule in AMB-28600.
  - 2. The app never changes the scene in reaction to a sound outside the app, on the rule in AMB-30204.
  - 3. A user who hears the noise over the scene sees one plain line about a steadier scene, on the rule in AMB-30200.
  - 4. The app never turns the app's own microphone on to listen for the noise, on the rule in AMB-30200.
  - 5. A user who picks a steadier scene sees it start without a gap, on the rule in AMB-30202.
  - 6. The app never counts the neighbour's noise as part of the scene, on the rule in AMB-30204.
  - 7. A user who moves to another room sees the same scene at the same volume, on the rule in AMB-30200.
- **Data:** the scene's own layers and volume.
- **API and events:** none.
- **UI:** the player; states: playing through noise.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-28600.
- **Acceptance:**
  - [ ] Volume held.
  - [ ] No reaction to outside sound.
  - [ ] Line shown once.
  - [ ] Microphone never on.
  - [ ] Steadier scene starts cleanly.
- **Test plan:** unit (volume path), manual script (play a scene while a neighbour's music starts and stops).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds the scene's own layers at commit 37105ab and no rule covers noise through a wall.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-30201 A scene the user picks to cover a neighbour

- **Parent / sub-features:** child of AMB-30200, children AMB-30201.1 (the choice), AMB-30201.2 (the listener), AMB-30201.3 (limits)
- **What it does:** Offers a scene with a steady bed when the user wants to cover a neighbour's noise, and never picks one for them.
- **Rules and edge cases:**
  - 1. A user can pick a scene with a steady bed to cover a neighbour, on the rule in AMB-30200.
  - 2. The app never picks that scene for the user, on the rule in AMB-30204.
  - 3. A user who picks one sees its own layers listed in plain words, on the rule in AMB-30201.
  - 4. The app never labels a scene as good for a noisy building, on the rule in AMB-30201.
  - 5. A user who changes a layer sees the scene keep its steady bed, on the rule in AMB-30200.
  - 6. The app never counts a cover scene as a new scene in the user's own list, on the rule in AMB-30204.
  - 7. A user who goes back to their own scene sees it as they left it, on the rule in AMB-30201.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the scene list; states: cover scene picked.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-30200.
- **Acceptance:**
  - [ ] Choice left to the user.
  - [ ] No pick made for them.
  - [ ] Layers in plain words.
  - [ ] No building labels.
  - [ ] Own scene unchanged.
- **Test plan:** unit (choice path), manual script (pick a cover scene and return to the user's own).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the user picks to cover a neighbour at commit 37105ab.
- **Arabic and RTL:** The layer names read in the user's own direction.

### AMB-30202 A scene change while the noise is loud

- **Parent / sub-features:** child of AMB-30200, children AMB-30202.1 (the change), AMB-30202.2 (the listener), AMB-30202.3 (limits)
- **What it does:** Changes a scene during a noisy stretch without a silence or a jump, and never restarts the timer.
- **Rules and edge cases:**
  - 1. A scene change during noise crosses over without a silence, on the rule in AMB-30200.
  - 2. The app never restarts the timer for a scene change, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. A user who changes a scene sees the new one at the same volume, on the rule in AMB-30202.
  - 4. The app never plays two scenes at once during the change, on the rule in AMB-30202.
  - 5. A user who changes back sees the first scene at the same volume, on the rule in AMB-30200.
  - 6. The app never counts a scene change as a new session, on the rule in AMB-30204.
  - 7. A user who changes scenes twice sees one record for the session, on the rule in AMB-30202.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the player; states: scene changed.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-30200.
- **Acceptance:**
  - [ ] No silence.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] One scene at a time.
  - [ ] One record.
- **Test plan:** unit (change path), manual script (change scenes twice during one session).
- **Sources:** our design.
- **Baseline:** no rule covers a scene change while the noise is loud at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-30203 A neighbour's noise that stops the user hearing the timer

- **Parent / sub-features:** child of AMB-30200, children AMB-30203.1 (the end notice), AMB-30203.2 (the listener), AMB-30203.3 (limits)
- **What it does:** Keeps the session's own end notice audible over noise, and never raises the app's own volume to make it heard.
- **Rules and edge cases:**
  - 1. A session's own end notice plays over the scene at the volume the user set, on the rule in AMB-30200.
  - 2. The app never raises the volume to make the end notice heard, on the rule in AMB-30204.
  - 3. A user who cannot hear the notice sees the session's own end on screen, on the rule in AMB-30203.
  - 4. The app never repeats the end notice more than once, on the rule in AMB-30203.
  - 5. A user who set a spoken notice hears it at their own volume, on the rule in AMB-9500.
  - 6. The app never counts a missed notice as a missed session, on the rule in AMB-30204.
  - 7. A user who sees the end on screen sees the same time the timer had, on the rule in AMB-30203.
- **Data:** the session's own end notice.
- **API and events:** none.
- **UI:** the player; states: ending.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-30200.
- **Acceptance:**
  - [ ] Notice at the user's volume.
  - [ ] No volume raise.
  - [ ] End shown on screen.
  - [ ] Notice once.
  - [ ] Same time shown.
- **Test plan:** unit (notice path), manual script (end a session during loud noise and check the screen).
- **Sources:** our design.
- **Baseline:** no rule covers a neighbour's noise that hides the timer's end at commit 37105ab.
- **Arabic and RTL:** The screen's own words read in the user's direction.

### AMB-30204 What outside noise never changes

- **Parent / sub-features:** child of AMB-30200, children AMB-30204.1 (the limits), AMB-30204.2 (the listener), AMB-30204.3 (limits)
- **What it does:** Keeps sounds outside the app outside its decisions, and never a reason to change the scene, the timer or the record.
- **Rules and edge cases:**
  - 1. Outside noise never changes the scene's own layers, on the rule in AMB-30204.
  - 2. Outside noise never changes the timer's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. Outside noise never changes the volume the user set, on the rule in AMB-30002.
  - 4. Outside noise never changes the session's own record, on the rule in AMB-30204.
  - 5. Outside noise never turns the app's own microphone on, on the rule in AMB-30204.
  - 6. Outside noise never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. Outside noise never changes what the app stores about the user, on the rule in AMB-30204.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any room.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-30200.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Record kept.
  - [ ] Microphone never on.
- **Test plan:** unit (no stored change), manual script (play through a noisy hour and compare the record).
- **Sources:** our design.
- **Baseline:** no rule covers what outside noise never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
