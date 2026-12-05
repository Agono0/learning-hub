# 08.242 Ambient focus: a scene whose sound the user records from the room

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene built from the user's own recording is AMB-19900, a scene whose sound the user records over a chime is AMB-22400, and scenes are stored through `packages/db/src/repos/audio.ts`.

### AMB-24200 A scene whose sound the user records from the room

- **Parent / sub-features:** child of AMB-19900, children AMB-24200.1 (the recording), AMB-24200.2 (the user), AMB-24200.3 (limits)
- **What it does:** Lets a user record the room around them into a scene's own layer, and never records without their press.
- **Rules and edge cases:**
  - 1. A room recording starts on the user's own press and the app never records on its own, on the rule in AMB-19900.
  - 2. The app never keeps recording after the user stops.
  - 3. A user who records hears the room in the scene's own layer, on the rule in AMB-10700.
  - 4. The app never sends the recording anywhere, on the rule in AMB-24204.
  - 5. A recording made with the phone's own microphone keeps the phone's own noise out as far as it can, on the rule in AMB-24202.
  - 6. The app never shows a level meter the user did not ask for.
  - 7. A scene the user saves with a room recording plays it from then on, on the rule in AMB-10600.
- **Data:** the layer's own recording.
- **API and events:** none.
- **UI:** the app; states: recording, recorded.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the layer's recording.
- **Dependencies:** AMB-19900.
- **Acceptance:**
  - [ ] Records on a press.
  - [ ] Stops on a press.
  - [ ] Plays in the scene.
  - [ ] Nothing sent.
  - [ ] Plays on later plays.
- **Test plan:** unit (recording stored), manual script (record ten seconds of a room and play it back).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds a layer's own sound at commit 37105ab and no rule covers a recording from the room.
- **Arabic and RTL:** Direction independent.

### AMB-24201 A recording the user cannot hear in it

- **Parent / sub-features:** child of AMB-24200, children AMB-24201.1 (the quiet), AMB-24201.2 (the user), AMB-24201.3 (limits)
- **What it does:** Keeps a recording that caught almost nothing from leaving the user with a silent layer, and never raises it to cover that.
- **Rules and edge cases:**
  - 1. A recording with almost no sound shows as recorded and the app never raises its own volume, on the rule in AMB-24200.
  - 2. The app never tells the user the recording is too quiet.
  - 3. A user who plays the layer hears the little it caught, on the rule in AMB-10700.
  - 4. The app never fills the recording with another sound.
  - 5. A recording the user makes again replaces the first, on the rule in AMB-24200.
  - 6. The app never changes the layer's own saved volume for a quiet recording, on the rule in AMB-9600.
  - 7. A quiet layer among louder ones keeps its own volume beside them, on the rule in AMB-24102.
- **Data:** the layer's own recording.
- **API and events:** none.
- **UI:** the app; states: quiet recording.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the layer's recording.
- **Dependencies:** AMB-24200.
- **Acceptance:**
  - [ ] Kept as recorded.
  - [ ] Nothing raised.
  - [ ] Nothing said.
  - [ ] Nothing filled in.
  - [ ] Volume kept.
- **Test plan:** unit (quiet recording), manual script (record a silent room and play it).
- **Sources:** our design.
- **Baseline:** no rule covers a recording the user cannot hear in at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24202 A recording the phone's own microphone cannot hold

- **Parent / sub-features:** child of AMB-24200, children AMB-24202.1 (the limit), AMB-24202.2 (the user), AMB-24202.3 (limits)
- **What it does:** Keeps a long recording from running past what the phone can hold, and never drops the end of it.
- **Rules and edge cases:**
  - 1. A recording stops at the length the app allows and the app never keeps the user recording without a word, on the rule in AMB-24200.
  - 2. The app never drops the part it recorded.
  - 3. A user who reaches the length sees a plain line, on the rule in AMB-12800.
  - 4. The app never keeps a recording that would fill the phone's own storage, on the rule in AMB-14500.
  - 5. A recording the phone could not finish leaves the layer as it was, on the rule in AMB-24203.
  - 6. The app never sends the recording to be made longer elsewhere, on the rule in AMB-24204.
  - 7. A user who records again after a full stop gets a fresh recording.
- **Data:** the layer's own recording.
- **API and events:** none.
- **UI:** the app; states: recording stopped at the limit.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the layer's recording.
- **Dependencies:** AMB-24200.
- **Acceptance:**
  - [ ] Stops at the limit.
  - [ ] Plain line.
  - [ ] Nothing dropped.
  - [ ] Storage respected.
  - [ ] Layer as it was on failure.
- **Test plan:** unit (length limit), manual script (record until the limit).
- **Sources:** our design.
- **Baseline:** no rule covers a recording past what the phone can hold at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24203 A recording the user deletes

- **Parent / sub-features:** child of AMB-24200, children AMB-24203.1 (the delete), AMB-24203.2 (the user), AMB-24203.3 (limits)
- **What it does:** Takes a room recording out of a scene when the user deletes it, and never keeps a copy.
- **Rules and edge cases:**
  - 1. A deleted recording leaves the layer as it was before the recording, on the rule in AMB-24200.
  - 2. The app never keeps the recording's own sound after the delete, on the rule in AMB-14401.
  - 3. A user who deletes a recording the scene played hears the layer change at once, on the rule in AMB-10700.
  - 4. The app never keeps the deleted recording in the user's own history, on the rule in AMB-11100.
  - 5. A layer with no other sound is silent after a delete, on the rule in AMB-22602.
  - 6. The app never asks the user to confirm a delete they already made.
  - 7. A scene whose layer the user deletes keeps its own other layers, on the rule in AMB-20600.
- **Data:** the layer's own recording.
- **API and events:** none.
- **UI:** the app; states: recording deleted.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the layer's recording.
- **Dependencies:** AMB-24200.
- **Acceptance:**
  - [ ] Layer as before.
  - [ ] Nothing kept.
  - [ ] Heard at once.
  - [ ] Silent layer when nothing else.
  - [ ] Other layers kept.
- **Test plan:** unit (recording removed), manual script (record, play, delete the recording).
- **Sources:** our design.
- **Baseline:** no rule covers a room recording the user deletes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24204 What a room recording never changes

- **Parent / sub-features:** child of AMB-24200, children AMB-24204.1 (the limits), AMB-24204.2 (the user), AMB-24204.3 (limits)
- **What it does:** Keeps a recording the user's own sound in one layer, and never a change to the scene or a thing the app sends anywhere.
- **Rules and edge cases:**
  - 1. A recording never changes the scene's own other layers, on the rule in AMB-10700.
  - 2. A recording never changes the scene's own name or its own length, on the rule in AMB-19900.
  - 3. A recording never leaves the phone, on the rule in AMB-13502.
  - 4. A recording never reaches another user, on the rule in AMB-22300.
  - 5. A recording never changes the user's own listening history, on the rule in AMB-11100.
  - 6. A recording never changes the user's own timer, on the rule in AMB-19700.
  - 7. A recording never changes the phone's own microphone setting beyond the recording, on the rule in AMB-24200.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any recording.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the layer's recording.
- **Dependencies:** AMB-24200.
- **Acceptance:**
  - [ ] Other layers untouched.
  - [ ] Scene name untouched.
  - [ ] Nothing sent.
  - [ ] Nothing shared.
  - [ ] Microphone released.
- **Test plan:** unit (nothing stored beyond the layer), manual script (record a room and read the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a room recording never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
