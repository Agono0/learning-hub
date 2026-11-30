# 08.209 Ambient focus: a layer whose sound the user replaces

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's layers are described in `packages/core/src/focus-soundscape.ts`, the audio files are held by `packages/db/src/repos/audio.ts`, and a user's own recording is AMB-19900.

### AMB-20900 A layer whose sound the user replaces

- **Parent / sub-features:** child of AMB-19504, children AMB-20900.1 (the layer), AMB-20900.2 (the listener), AMB-20900.3 (limits)
- **What it does:** Lets a user put another sound in a layer's place and keeps the layer's own volume and place in the scene.
- **Rules and edge cases:**
  - 1. The layer keeps its own volume and its own place on the scene's clock when the user replaces its sound, on the rule in AMB-19501.
  - 2. The app never changes the scene's other layers when one layer's sound changes.
  - 3. The app never fits the new sound to the old one's length and never cuts it short, on the rule in AMB-19503.
  - 4. The app never keeps the old sound playing beside the new one.
  - 5. A sound the user replaces in one scene changes nothing in another scene that uses it, on the rule in AMB-20903.
  - 6. The app never sends the new sound anywhere and never analyses it.
  - 7. The replacement is one step the user can undo and the app puts the old sound back with it.
- **Data:** the layer's own sound and volume.
- **API and events:** none.
- **UI:** the layer controls; states: old sound, new sound.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layer; db repo `packages/db/src/repos/audio.ts` for the sound.
- **Dependencies:** AMB-19504.
- **Acceptance:**
  - [ ] Volume kept.
  - [ ] Other layers unchanged.
  - [ ] Sound not cut.
  - [ ] Nothing analysed.
  - [ ] Undo works.
- **Test plan:** unit (layer sound replaced), manual script (replace a layer's sound and play the scene).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds the layers at commit 37105ab and no rule covers replacing a layer's sound.
- **Arabic and RTL:** Direction independent.

### AMB-20901 A layer whose sound the user takes from another scene

- **Parent / sub-features:** child of AMB-20900, children AMB-20901.1 (the source), AMB-20901.2 (the user), AMB-20901.3 (limits)
- **What it does:** Lets a user put a sound from another of their scenes into a layer, and never ties the two scenes together.
- **Rules and edge cases:**
  - 1. The new layer plays the sound from the other scene and the app never plays that scene's other layers.
  - 2. A change to the other scene's own layer leaves this layer as it was.
  - 3. Deleting the other scene leaves this layer working, on the rule in AMB-19903.
  - 4. The app never counts the sound twice in the room the user's recordings take, on the rule in AMB-19904.
  - 5. The app never shows the other scene's name beside this layer.
  - 6. The app never takes the sound out of the other scene.
  - 7. The app never copies the other layer's volume with its sound, on the rule in AMB-20900.
- **Data:** the layer's own sound and volume.
- **API and events:** none.
- **UI:** the layer controls; states: own sound, sound from another scene.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layers; db repo `packages/db/src/repos/audio.ts` for the sounds.
- **Dependencies:** AMB-20900.
- **Acceptance:**
  - [ ] Only that sound used.
  - [ ] No tie between scenes.
  - [ ] Layer survives a delete.
  - [ ] Not counted twice.
  - [ ] Volume not copied.
- **Test plan:** unit (sound shared between scenes), manual script (take a sound from another scene and play both).
- **Sources:** our design.
- **Baseline:** no rule covers taking a sound from another scene at commit 37105ab; sounds are held by `packages/db/src/repos/audio.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-20902 A replacement that fails

- **Parent / sub-features:** child of AMB-20900, children AMB-20902.1 (the failure), AMB-20902.2 (the user), AMB-20902.3 (limits)
- **What it does:** Keeps the old sound in place when a replacement fails, and says so in one line.
- **Rules and edge cases:**
  - 1. A replacement the app cannot keep leaves the old sound playing and the app never leaves the layer silent.
  - 2. The app says so once and never repeats the line at every session.
  - 3. The app never keeps part of the new sound and never plays a fragment.
  - 4. The user can try another sound and the app fills the same layer.
  - 5. A replacement that fails because the device has no room says so and the app never blames the sound, on the rule in AMB-19904.
  - 6. The app never sends a failed sound anywhere to try again.
  - 7. The scene's own settings stay as they were through the failure, on the rule in AMB-20900.
- **Data:** the layer's own sound.
- **API and events:** none.
- **UI:** the layer controls; states: replaced, failed.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layer; db repo `packages/db/src/repos/audio.ts` for the sounds.
- **Dependencies:** AMB-20900.
- **Acceptance:**
  - [ ] Old sound kept.
  - [ ] Said once.
  - [ ] Nothing partial.
  - [ ] Retry works.
  - [ ] Nothing sent.
- **Test plan:** unit (failed replacement), manual script (replace a layer's sound with no room on the device).
- **Sources:** our design.
- **Baseline:** no rule covers a failed replacement at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-20903 The scene after a replacement

- **Parent / sub-features:** child of AMB-20900, children AMB-20903.1 (the scene), AMB-20903.2 (the user), AMB-20903.3 (limits)
- **What it does:** Keeps a scene's own name and order after a layer's sound changes, and never treats the scene as a new one.
- **Rules and edge cases:**
  - 1. The scene keeps its own name and its own place in the list after a replacement, on the rule in AMB-13300.
  - 2. The sessions that used the scene before the change keep their own record, on the rule in AMB-20703.
  - 3. The app never counts the scene as a new scene and never asks the user to name it again.
  - 4. The app never keeps the old sound in the scene's own settings as a fallback.
  - 5. A scene the user shares keeps its own name after a replacement, on the rule in AMB-16700.
  - 6. The app never shows the change in the scene list.
  - 7. The app never re-downloads the scene because one layer changed, on the rule in AMB-20201.
- **Data:** the scene's own name and order.
- **API and events:** none.
- **UI:** the scene list; states: before, after.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-20900.
- **Acceptance:**
  - [ ] Name kept.
  - [ ] Place kept.
  - [ ] Records kept.
  - [ ] Nothing renamed.
  - [ ] No re-download.
- **Test plan:** unit (scene after a replacement), manual script (replace a sound and read the scene list).
- **Sources:** our design.
- **Baseline:** no rule covers a scene after a layer's sound changes at commit 37105ab.
- **Arabic and RTL:** The scene's name keeps its own direction.

### AMB-20904 The old sound after a replacement

- **Parent / sub-features:** child of AMB-20900, children AMB-20904.1 (the old sound), AMB-20904.2 (the user), AMB-20904.3 (limits)
- **What it does:** Keeps the sound a layer used before a replacement out of the scene, and never deletes a sound another scene still uses.
- **Rules and edge cases:**
  - 1. The old sound is no longer part of the scene after the replacement and the app never plays it there again.
  - 2. The app never deletes the old sound while another scene still uses it, on the rule in AMB-20901.
  - 3. A sound the app itself ships is never removed by a replacement.
  - 4. The app never keeps the old sound's own volume as the layer's setting.
  - 5. The app never keeps a copy of a sound the user recorded after they replace it, on the rule in AMB-19900.
  - 6. The app never counts the old sound in the room the user's recordings take after it is gone, on the rule in AMB-19904.
  - 7. Undoing a replacement brings the old sound back as it was, on the rule in AMB-20900.
- **Data:** the layer's own sound.
- **API and events:** none.
- **UI:** the layer controls; states: old sound gone, back.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layers; db repo `packages/db/src/repos/audio.ts` for the sounds.
- **Dependencies:** AMB-20900.
- **Acceptance:**
  - [ ] Old sound gone.
  - [ ] Shared sound kept.
  - [ ] Shipped sounds kept.
  - [ ] No copy kept.
  - [ ] Undo restores it.
- **Test plan:** unit (sound removal), manual script (replace a layer's sound and undo it).
- **Sources:** our design.
- **Baseline:** no rule covers the old sound after a replacement at commit 37105ab.
- **Arabic and RTL:** Direction independent.
