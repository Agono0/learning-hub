# 08.368 Ambient focus: a scene that masks noise from outside

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene built from a recording of the user's own room is AMB-34300, a session the user runs in a library is AMB-35500, and the sound engine lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-36800 A scene that masks noise from outside

- **Parent / sub-features:** child of AMB-34300, children AMB-36800.1 (the masking), AMB-36800.2 (the user), AMB-36800.3 (limits)
- **What it does:** Plays a scene that covers street noise, and never claims to silence it.
- **Rules and edge cases:**
  - 1. A scene covers noise from outside, on the rule in AMB-34300.
  - 2. The app never claims a scene silences a noise, on the rule in AMB-36804.
  - 3. A user who picks one sees it named as covering noise, on the rule in AMB-36800.
  - 4. The app never changes the scene's own layers for the masking, on the rule in AMB-36800.
  - 5. A user who listens hears the noise less, on the rule in AMB-36802.
  - 6. The app never counts the noise as part of the scene, on the rule in AMB-36804.
  - 7. A user who closes the window hears the scene as it was, on the rule in AMB-36801.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the session screen; states: masking a noise.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-34300.
- **Acceptance:**
  - [ ] Noise covered.
  - [ ] Nothing claimed silenced.
  - [ ] Named as covering.
  - [ ] Layers kept.
  - [ ] Window shut same.
- **Test plan:** unit (masking path), manual script (play a scene beside traffic noise).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` handles sound output at commit 37105ab and no rule covers masking noise from outside.
- **Arabic and RTL:** Direction independent.

### AMB-36801 A noise that changes while the scene plays

- **Parent / sub-features:** child of AMB-36800, children AMB-36801.1 (the change), AMB-36801.2 (the user), AMB-36801.3 (limits)
- **What it does:** Keeps the scene steady when the noise outside changes, and never turns the scene up to chase it.
- **Rules and edge cases:**
  - 1. A scene stays steady when the noise outside changes, on the rule in AMB-34300.
  - 2. The app never turns a scene up to chase a noise, on the rule in AMB-36804.
  - 3. A user who notices sees the scene's own level named, on the rule in AMB-36801.
  - 4. The app never changes the scene's own layers for the change, on the rule in AMB-36801.
  - 5. A user who listens hears the same level, on the rule in AMB-36800.
  - 6. The app never counts the change as a fault, on the rule in AMB-36804.
  - 7. A user who wants it louder turns it up by hand, on the rule in AMB-36801.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the session screen; states: noise changed.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-36800.
- **Acceptance:**
  - [ ] Level steady.
  - [ ] Nothing chasing.
  - [ ] Level named.
  - [ ] Layers kept.
  - [ ] Manual raise works.
- **Test plan:** unit (change path), manual script (open a window mid scene).
- **Sources:** our design.
- **Baseline:** no rule covers a noise that changes during a scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-36802 A scene the user builds for one noise only

- **Parent / sub-features:** child of AMB-36800, children AMB-36802.1 (the one noise), AMB-36802.2 (the user), AMB-36802.3 (limits)
- **What it does:** Saves a scene a user built for one noise, and never plays it as a general scene for everyone.
- **Rules and edge cases:**
  - 1. A user saves a scene built for one noise, on the rule in AMB-34300.
  - 2. The app never plays a user's own scene for anyone else, on the rule in AMB-36804.
  - 3. A user who saves one sees it named for that noise, on the rule in AMB-36802.
  - 4. The app never changes the scene's own layers for the name, on the rule in AMB-36802.
  - 5. A user who plays it hears the same layers, on the rule in AMB-36800.
  - 6. The app never counts the saved scene as a public one, on the rule in AMB-36804.
  - 7. A user who deletes it sees it gone from their list, on the rule in AMB-36802.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the scene list; states: saved for one noise.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for scenes.
- **Dependencies:** AMB-36800.
- **Acceptance:**
  - [ ] Saved.
  - [ ] Private.
  - [ ] Named for the noise.
  - [ ] Layers kept.
  - [ ] Delete works.
- **Test plan:** unit (save path), manual script (save a scene for road noise and reopen it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scenes at commit 37105ab and no rule covers a scene built for one noise.
- **Arabic and RTL:** The name reads in the user's own direction.

### AMB-36803 A scene that makes the noise seem louder

- **Parent / sub-features:** child of AMB-36800, children AMB-36803.1 (the mismatch), AMB-36803.2 (the user), AMB-36803.3 (limits)
- **What it does:** Says plainly when a scene and a noise do not fit, and never leaves a user turning the volume up all the way.
- **Rules and edge cases:**
  - 1. A scene that does not fit a noise says so plainly, on the rule in AMB-34300.
  - 2. The app never leaves a user turning the volume up to the top, on the rule in AMB-36804.
  - 3. A user who sees it gets another scene offered, on the rule in AMB-36803.
  - 4. The app never changes the scene's own layers for the offer, on the rule in AMB-36803.
  - 5. A user who takes another hears a better fit, on the rule in AMB-36800.
  - 6. The app never counts the mismatch as a fault, on the rule in AMB-36804.
  - 7. A user who keeps the first still hears it, on the rule in AMB-36803.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the session screen; states: poor fit.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-36800.
- **Acceptance:**
  - [ ] Mismatch named.
  - [ ] Nothing forced loud.
  - [ ] Another offered.
  - [ ] Layers kept.
  - [ ] Keeping it works.
- **Test plan:** unit (mismatch path), manual script (play a quiet scene beside a loud noise).
- **Sources:** our design.
- **Baseline:** no rule covers a scene that makes a noise seem louder at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-36804 What masking never changes

- **Parent / sub-features:** child of AMB-36800, children AMB-36804.1 (the limits), AMB-36804.2 (the user), AMB-36804.3 (limits)
- **What it does:** Keeps masking a sound the user hears, and never a change to the noise, the user's volume or their own room.
- **Rules and edge cases:**
  - 1. Masking never changes the noise outside, on the rule in AMB-36804.
  - 2. Masking never changes the user's own volume, on the rule in AMB-36804.
  - 3. Masking never changes the scene's own layers, on the rule in AMB-36804.
  - 4. Masking never changes a scene the user recorded from their own room, on the rule in AMB-34300.
  - 5. Masking never changes the user's own history of sessions, on the rule in AMB-36804.
  - 6. Masking never changes the phone's own sound settings, on the rule in AMB-36804.
  - 7. Masking never changes another user's own scene, on the rule in AMB-36804.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any masking.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-36800.
- **Acceptance:**
  - [ ] Noise untouched.
  - [ ] Volume kept.
  - [ ] Layers kept.
  - [ ] Room scene kept.
  - [ ] History kept.
- **Test plan:** unit (no stored change), manual script (play a masking scene and compare the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what masking never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
