# 08.199 Ambient focus: a scene built from the user's own recording

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's layers are described in `packages/core/src/focus-soundscape.ts` and the audio files are held by `packages/db/src/repos/audio.ts`. The loop playback is AMB-19503.

### AMB-19900 A scene built from the user's own recording

- **Parent / sub-features:** child of AMB-19504, children AMB-19900.1 (the recording), AMB-19900.2 (the scene), AMB-19900.3 (limits)
- **What it does:** Lets the user put a recording of their own into a scene and plays it the way the scene's other layers play.
- **Rules and edge cases:**
  - 1. A recording the user made is played as a scene layer and the app never sends it anywhere to be processed.
  - 2. The app never mixes a recording into a scene the user did not put it in.
  - 3. The recording keeps its own length and the app never loops it unless the user set it to loop, on the rule in AMB-19503.
  - 4. The app never changes the recording's own sound and never applies an effect the user did not ask for.
  - 5. The app never uses the user's recording to train anything and never counts how often it plays.
  - 6. A recording deleted from the device leaves the scene with one layer fewer and the app never keeps a copy, on the rule in AMB-19903.
  - 7. The app keeps the recording's own name in the scene's layer list and never renames it.
- **Data:** the recording's own file and its place in the scene.
- **API and events:** none.
- **UI:** the scene builder; states: recording added, recording missing.
- **Repo placement:** db repo `packages/db/src/repos/audio.ts` for the recording; `packages/core/src/focus-soundscape.ts` for the layer list.
- **Dependencies:** AMB-19504.
- **Acceptance:**
  - [ ] Played as a layer.
  - [ ] Nothing sent away.
  - [ ] No effect added.
  - [ ] Not used for training.
  - [ ] Own name kept.
- **Test plan:** unit (recording as a layer), manual script (record a sound and add it to a scene).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds audio files at commit 37105ab and no rule covers a user's own recording in a scene.
- **Arabic and RTL:** The recording's own name keeps its direction in the layer list.

### AMB-19901 A recording the app cannot store

- **Parent / sub-features:** child of AMB-19900, children AMB-19901.1 (the failure), AMB-19901.2 (the user), AMB-19901.3 (limits)
- **What it does:** Says plainly when a recording could not be kept, and leaves the scene as it was before the attempt.
- **Rules and edge cases:**
  - 1. A recording the app cannot keep is reported in one line and the app never adds an empty layer to the scene.
  - 2. The scene keeps the layers it had and the app never changes the mix because a recording failed.
  - 3. The app never keeps part of a recording and never plays a fragment of it.
  - 4. The user can record again and the app fills the same place in the scene.
  - 5. The app never tells the user the recording is safe before it is stored.
  - 6. A device with no room reports the room and the app never blames the recording itself.
  - 7. The app never uploads a failed recording to try again elsewhere.
- **Data:** the recording's own file.
- **API and events:** none.
- **UI:** the scene builder; states: recording kept, failed.
- **Repo placement:** db repo `packages/db/src/repos/audio.ts` for the recording; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-19900.
- **Acceptance:**
  - [ ] Said in one line.
  - [ ] Scene unchanged.
  - [ ] Nothing partial.
  - [ ] Retry in the same place.
  - [ ] No false promise.
- **Test plan:** unit (failed store), manual script (fill the device's room and record a scene layer).
- **Sources:** our design.
- **Baseline:** no rule covers a recording that cannot be stored at commit 37105ab; audio files are in `packages/db/src/repos/audio.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-19902 A recording played with other layers

- **Parent / sub-features:** child of AMB-19900, children AMB-19902.1 (the mix), AMB-19902.2 (the listener), AMB-19902.3 (limits)
- **What it does:** Keeps a user's recording at the same clock as the scene's other layers, so the voice and the sound stay together.
- **Rules and edge cases:**
  - 1. The recording starts on the scene's own clock like every other layer, on the rule in AMB-19501.
  - 2. The app never lets the recording drift from the other layers, on the rule in AMB-19500.
  - 3. The recording keeps its own volume in the mix and the app never balances it against the other layers by itself.
  - 4. The app never fades the recording when the user changes the scene's overall volume, on the rule in AMB-9600.
  - 5. A device that cannot mix every layer drops another layer before the recording, and the app never drops the recording first.
  - 6. The app never loops the recording to fill a session unless the user set it to loop.
  - 7. The app never records how the recording sounded in the session's own record.
- **Data:** the recording's place in the scene.
- **API and events:** none.
- **UI:** the scene; states: playing, paused.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playback; `packages/core/src/focus-soundscape.ts` for the layer order.
- **Dependencies:** AMB-19900, AMB-19500.
- **Acceptance:**
  - [ ] Same clock.
  - [ ] No drift.
  - [ ] Own volume.
  - [ ] Never dropped first.
  - [ ] No loop without the setting.
- **Test plan:** unit (layer order with a recording), manual script (play a scene with a recording and a sound for ten minutes).
- **Sources:** our design.
- **Baseline:** `apps/web/src/lib/audio-engine.ts` plays scene layers at commit 37105ab and no rule covers a user's recording in the mix.
- **Arabic and RTL:** Direction independent.

### AMB-19903 A recording the user deletes while a scene uses it

- **Parent / sub-features:** child of AMB-19900, children AMB-19903.1 (the delete), AMB-19903.2 (the session), AMB-19903.3 (limits)
- **What it does:** Keeps a scene playable when the user deletes a recording it uses, and never leaves a silent layer in the scene.
- **Rules and edge cases:**
  - 1. A deleted recording leaves the scene with the layers that remain and the app never stops the session.
  - 2. The scene's layer list marks the missing recording once and the app never shows the mark to anyone but the user.
  - 3. The app never plays a substitute sound in place of the deleted recording.
  - 4. A session running when the recording is deleted keeps playing the layers it has and the app never restarts it.
  - 5. The user can remove the missing layer in one step and the app keeps the rest of the scene as it was.
  - 6. The app never deletes the scene because one of its layers is gone.
  - 7. The app never keeps a copy of the recording after the user deleted it, on the rule in AMB-19900.
- **Data:** the scene's layer list and the missing recording's name.
- **API and events:** none.
- **UI:** the scene builder; states: layer present, layer missing.
- **Repo placement:** db repo `packages/db/src/repos/audio.ts` for the recording; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-19900.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Marked once.
  - [ ] No substitute.
  - [ ] Layer removable.
  - [ ] Scene kept.
- **Test plan:** unit (scene with a missing layer), manual script (delete a recording during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a deleted recording in a scene at commit 37105ab; the scene's layers are in `packages/core/src/focus-soundscape.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-19904 The room a user's recordings take

- **Parent / sub-features:** child of AMB-19900, children AMB-19904.1 (the room), AMB-19904.2 (the user), AMB-19904.3 (limits)
- **What it does:** Keeps the user's own recordings within the app's own room and says when that room is nearly full, without counting the app's shipped sounds against it.
- **Rules and edge cases:**
  - 1. Only the user's own recordings count against the room and the app never counts a sound it ships.
  - 2. The user sees the room their recordings take and the app never shows that figure to anyone else.
  - 3. The app says once when the room is nearly full and never repeats the line at every session.
  - 4. A recording that would pass the room is refused before it is kept, on the rule in AMB-19901.
  - 5. Deleting a recording frees its room at once and the app never keeps the space until the next launch.
  - 6. The app never deletes an old recording to make room without the user choosing which one.
  - 7. The app never counts one recording twice because two scenes use it.
- **Data:** the room each recording takes and the total.
- **API and events:** none.
- **UI:** the recordings list; states: room left, nearly full.
- **Repo placement:** db repo `packages/db/src/repos/audio.ts` for the recordings; `packages/core/src/archive-limits.ts` for the app's limits.
- **Dependencies:** AMB-19900, AMB-19901.
- **Acceptance:**
  - [ ] Only own recordings counted.
  - [ ] User sees the figure.
  - [ ] Said once.
  - [ ] Refused before keeping.
  - [ ] Nothing deleted on its own.
- **Test plan:** unit (room from recordings), manual script (fill the room and record once more).
- **Sources:** our design.
- **Baseline:** no rule covers the room a user's recordings take at commit 37105ab; limits sit in `packages/core/src/archive-limits.ts`.
- **Arabic and RTL:** The figure follows the user's own digits.
