# 08.312 Ambient focus: a session with the phone in a pouch

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session the user runs on a train is AMB-29200, a session with the phone in a bag is AMB-29100, and the audio engine lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-31200 A session with the phone in a pouch

- **Parent / sub-features:** child of AMB-29100, children AMB-31200.1 (the pouch), AMB-31200.2 (the listener), AMB-31200.3 (limits)
- **What it does:** Keeps a session playing with the phone sealed in a pouch, and never asks the user to take it out to keep going.
- **Rules and edge cases:**
  - 1. A session plays on with the phone in a pouch, on the rule in AMB-29100.
  - 2. The app never asks the user to take the phone out to keep playing, on the rule in AMB-31204.
  - 3. A user who starts a session in a pouch sees one plain line about the volume, on the rule in AMB-31200.
  - 4. The app never raises the volume for a pouch on its own, on the rule in AMB-31200.
  - 5. A user who sets a higher level before sealing sees it kept, on the rule in AMB-31202.
  - 6. The app never counts a pouch as a new output, on the rule in AMB-31204.
  - 7. A user who takes the phone out sees the session carry on, on the rule in AMB-31201.
- **Data:** the session's own volume.
- **API and events:** none.
- **UI:** the player; states: in a pouch.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-29100.
- **Acceptance:**
  - [ ] Session plays.
  - [ ] Nothing asked of the user.
  - [ ] Line shown.
  - [ ] No automatic raise.
  - [ ] Carries on when taken out.
- **Test plan:** unit (pouch path), manual script (play a session with the phone sealed in a pouch).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` sets the session's own volume at commit 37105ab and no rule covers a phone in a pouch.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-31201 A session with the phone out of reach

- **Parent / sub-features:** child of AMB-31200, children AMB-31201.1 (out of reach), AMB-31201.2 (the listener), AMB-31201.3 (limits)
- **What it does:** Keeps a session going when the phone is out of the user's reach, and never needs a tap to carry on.
- **Rules and edge cases:**
  - 1. A session plays on with the phone out of reach, on the rule in AMB-31200.
  - 2. The app never needs a tap to carry on, on the rule in AMB-31204.
  - 3. A user who cannot reach the phone sees the timer run as set, on the rule in AMB-31201.
  - 4. The app never shows a prompt that waits for a tap, on the rule in AMB-31201.
  - 5. A user who reaches the phone later sees the session's own time so far, on the rule in AMB-31200.
  - 6. The app never counts an unreachable phone as an idle session, on the rule in AMB-31204.
  - 7. A user who ends it by voice sees the session stop, on the rule in AMB-26900.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: out of reach.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-31200.
- **Acceptance:**
  - [ ] Plays on.
  - [ ] No tap needed.
  - [ ] Timer as set.
  - [ ] No waiting prompt.
  - [ ] Voice end works.
- **Test plan:** unit (out-of-reach path), manual script (leave the phone across the room for a whole session).
- **Sources:** our design.
- **Baseline:** no rule covers a session with the phone out of reach at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-31202 A volume the user sets before sealing the phone

- **Parent / sub-features:** child of AMB-31200, children AMB-31202.1 (the level), AMB-31202.2 (the listener), AMB-31202.3 (limits)
- **What it does:** Holds a level the user set before sealing the phone through the session, and never drifts it quieter on its own.
- **Rules and edge cases:**
  - 1. A level set before sealing holds for the whole session, on the rule in AMB-31200.
  - 2. The app never drifts the level quieter on its own, on the rule in AMB-31204.
  - 3. A user who sets a level sees it kept after a scene change, on the rule in AMB-31202.
  - 4. The app never changes the level for a muffled speaker, on the rule in AMB-31202.
  - 5. A user who opens the pouch mid-session sees the same level, on the rule in AMB-31200.
  - 6. The app never counts a sealed phone as a quieter room, on the rule in AMB-31204.
  - 7. A user who ends the session sees the next one start at that level, on the rule in AMB-30303.
- **Data:** the session's own volume.
- **API and events:** none.
- **UI:** the player; states: level set.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-31200.
- **Acceptance:**
  - [ ] Level held.
  - [ ] No drift.
  - [ ] Kept across a scene change.
  - [ ] Same after opening.
  - [ ] Next session starts there.
- **Test plan:** unit (level path), manual script (set a level, seal the phone, open it later).
- **Sources:** our design.
- **Baseline:** no rule covers a volume set before sealing the phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-31203 A session the user cannot end by hand

- **Parent / sub-features:** child of AMB-31200, children AMB-31203.1 (the end), AMB-31203.2 (the listener), AMB-31203.3 (limits)
- **What it does:** Ends a session when the timer ends even with the phone sealed, and never keeps playing past it.
- **Rules and edge cases:**
  - 1. A session ends at the timer's own end with the phone sealed, on the rule in AMB-31200.
  - 2. The app never keeps playing past the timer's end, on the rule in AMB-31204.
  - 3. A user who opens the pouch after the end sees it recorded, on the rule in AMB-31203.
  - 4. The app never needs the user's own hand to stop the sound, on the rule in AMB-31203.
  - 5. A user who set a spoken notice hears it muffled or not at all, on the rule in AMB-9500.
  - 6. The app never counts a muffled notice as a missed session, on the rule in AMB-31204.
  - 7. A user who starts again after opening sees a new session, on the rule in AMB-31203.
- **Data:** the session's own end.
- **API and events:** none.
- **UI:** the player; states: ended sealed.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-31200.
- **Acceptance:**
  - [ ] Ends at the timer's end.
  - [ ] Nothing plays past it.
  - [ ] End recorded.
  - [ ] No hand needed.
  - [ ] New session after opening.
- **Test plan:** unit (end path), manual script (let a session end with the phone sealed).
- **Sources:** our design.
- **Baseline:** no rule covers a session the user cannot end by hand at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-31204 What a pouch never changes

- **Parent / sub-features:** child of AMB-31200, children AMB-31204.1 (the limits), AMB-31204.2 (the listener), AMB-31204.3 (limits)
- **What it does:** Keeps a pouch a place the phone sits, and never a reason to change the scene, the timer or the record.
- **Rules and edge cases:**
  - 1. A pouch never changes the scene's own layers, on the rule in AMB-31204.
  - 2. A pouch never changes the timer's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. A pouch never changes the volume the user set, on the rule in AMB-31202.
  - 4. A pouch never changes the session's own record, on the rule in AMB-31204.
  - 5. A pouch never turns the app's own microphone on, on the rule in AMB-31204.
  - 6. A pouch never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. A pouch never changes what the app stores about the user, on the rule in AMB-31204.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any pouch.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-31200.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Record kept.
  - [ ] Microphone never on.
- **Test plan:** unit (no stored change), manual script (run with and without a pouch and compare the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a pouch never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
