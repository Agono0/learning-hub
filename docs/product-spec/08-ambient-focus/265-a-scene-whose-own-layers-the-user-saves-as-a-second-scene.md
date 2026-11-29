# 08.265 Ambient focus: a scene whose own layers the user saves as a second scene

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Layers in one soundscape are AMB-200, what a scene is is AMB-1200, and soundscapes live in `packages/core/src/focus-soundscape.ts`.

### AMB-26500 A scene whose own layers the user saves as a second scene

- **Parent / sub-features:** child of AMB-200, children AMB-26500.1 (the save), AMB-26500.2 (the user), AMB-26500.3 (limits)
- **What it does:** Saves a scene's current layers and levels as a second scene under the user's own name, and never changes the first.
- **Rules and edge cases:**
  - 1. A second scene is saved with the layers and levels the first has at that moment, on the rule in AMB-200.
  - 2. The app never changes the first scene through the save, on the rule in AMB-26504.
  - 3. A user who saves a second scene gives it a name before it appears in the list, on the rule in AMB-26500.
  - 4. The app never saves a second scene with the first one's own name, on the rule in AMB-26504.
  - 5. A user who changes the second scene's own levels leaves the first as it was, on the rule in AMB-26500.
  - 6. The app never counts the save as a change to the scene's own pack, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 7. A user who saves a second scene from a scene they only borrowed gets their own copy, on the rule in AMB-26501.
- **Data:** both scenes' own layers and levels.
- **API and events:** none.
- **UI:** the soundscape editor; states: second scene saved.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own layers.
- **Dependencies:** AMB-200.
- **Acceptance:**
  - [ ] Layers copied.
  - [ ] First scene kept.
  - [ ] Name required.
  - [ ] No duplicate name.
  - [ ] Own copy from a borrowed scene.
- **Test plan:** unit (save path), manual script (save a second scene from a played scene and compare both).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a scene's own layers at commit 37105ab and no rule covers saving them as a second scene.
- **Arabic and RTL:** A name the user gives the second scene reads in its own direction in the list.

### AMB-26501 A second scene that shares a layer's own sound

- **Parent / sub-features:** child of AMB-26500, children AMB-26501.1 (the shared file), AMB-26501.2 (the user), AMB-26501.3 (limits)
- **What it does:** Keeps a layer's own sound file shared by both scenes so the phone stores it once, and never removes it while either scene needs it.
- **Rules and edge cases:**
  - 1. A layer both scenes use is stored once on the device, on the rule in AMB-26500.
  - 2. The app never stores a second copy of the same sound for the second scene, on the rule in AMB-26504.
  - 3. A user who deletes one scene keeps the sound for the other, on the rule in AMB-26501.
  - 4. The app never removes a shared sound while a scene still plays it, on the rule in AMB-5800.
  - 5. A user who removes both scenes frees the sound's own room, on the rule in AMB-26501.
  - 6. The app never counts a shared sound twice in the app's own storage figure, on the rule in AMB-26501.
  - 7. A user who plays both scenes at once hears the sound as any other, on the rule in AMB-17200.
- **Data:** the scenes' own layers and their sound files.
- **API and events:** none.
- **UI:** the soundscape editor; states: shared sound.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own sound files.
- **Dependencies:** AMB-26500.
- **Acceptance:**
  - [ ] Stored once.
  - [ ] No second copy.
  - [ ] Kept for the other scene.
  - [ ] Room freed at the end.
  - [ ] Storage figure honest.
- **Test plan:** unit (shared path), manual script (save a second scene, delete the first, and play the second).
- **Sources:** our design.
- **Baseline:** no rule covers a second scene that shares a layer's own sound at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26502 A second scene the user deletes while the first plays

- **Parent / sub-features:** child of AMB-26500, children AMB-26502.1 (the delete), AMB-26502.2 (the user), AMB-26502.3 (limits)
- **What it does:** Deletes the second scene without touching the one playing, and never stops the session to do it.
- **Rules and edge cases:**
  - 1. Deleting the second scene leaves the playing one untouched, on the rule in AMB-26500.
  - 2. The app never stops a session to delete another scene, on the rule in AMB-26504.
  - 3. A user who deletes the second scene sees the first keep its own name and layers, on the rule in AMB-26502.
  - 4. The app never deletes the scene a session is playing, on the rule in AMB-5800.
  - 5. A user who deletes the second scene by mistake saves it again from the first, on the rule in AMB-26500.
  - 6. The app never keeps the second scene's own name in the list after a delete, on the rule in AMB-26502.
  - 7. A user who deletes the second scene while a friend's own scene plays leaves that scene alone, on the rule in AMB-22300.
- **Data:** the scenes' own layers and names.
- **API and events:** none.
- **UI:** the scene list; states: second scene deleted.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own layers.
- **Dependencies:** AMB-26500.
- **Acceptance:**
  - [ ] Playing scene untouched.
  - [ ] Session keeps running.
  - [ ] First scene intact.
  - [ ] Name gone from the list.
  - [ ] Re-save works.
- **Test plan:** unit (delete path), manual script (delete the second scene while the first plays).
- **Sources:** our design.
- **Baseline:** no rule covers a second scene the user deletes while the first plays at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26503 A second scene whose own name matches another

- **Parent / sub-features:** child of AMB-26500, children AMB-26503.1 (the name clash), AMB-26503.2 (the user), AMB-26503.3 (limits)
- **What it does:** Tells a user when a second scene's own name matches a scene they already have, and never renames either one for them.
- **Rules and edge cases:**
  - 1. A name that matches an existing scene is refused with a plain line, on the rule in AMB-26500.
  - 2. The app never renames either scene to settle the clash, on the rule in AMB-26504.
  - 3. A user who keeps the same name sees both scenes listed with their own dates, on the rule in AMB-18200.
  - 4. The app never merges two scenes that share a name, on the rule in AMB-26503.
  - 5. A user who saves the second scene under another name sees it listed plainly, on the rule in AMB-26500.
  - 6. The app never counts a name clash as a lost scene, on the rule in AMB-26503.
  - 7. A user who plays a scene with a clashing name hears the one they chose, on the rule in AMB-26503.
- **Data:** the scenes' own names.
- **API and events:** none.
- **UI:** the scene list; states: name clash.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own name.
- **Dependencies:** AMB-26500.
- **Acceptance:**
  - [ ] Clash refused plainly.
  - [ ] Nothing renamed alone.
  - [ ] Both listed by date.
  - [ ] Nothing merged.
  - [ ] Chosen scene plays.
- **Test plan:** unit (clash path), manual script (save a second scene with an existing name).
- **Sources:** our design.
- **Baseline:** no rule covers a second scene whose own name matches another at commit 37105ab.
- **Arabic and RTL:** Two names that differ only in their own direction count as different names, and the list shows each as written.

### AMB-26504 What saving a second scene never changes

- **Parent / sub-features:** child of AMB-26500, children AMB-26504.1 (the limits), AMB-26504.2 (the user), AMB-26504.3 (limits)
- **What it does:** Keeps a save a new scene of the user's own, and never a change to the scene it came from, the user's record, or the app's own storage beyond one more scene.
- **Rules and edge cases:**
  - 1. A save never changes the first scene's own layers, levels, or name, on the rule in AMB-26500.
  - 2. A save never changes the user's own record of listening, on the rule in AMB-15603.
  - 3. A save never changes the app's own default scene, on the rule in AMB-21000.
  - 4. A save never changes another person's own scene, on the rule in AMB-22300.
  - 5. A save never changes the phone's own volume, on the rule in AMB-9600.
  - 6. A save never changes a scene's own pack or its files, on the rule in AMB-26501.
  - 7. A save never changes what the user hears in the session already running, on the rule in AMB-26502.
- **Data:** none.
- **API and events:** none.
- **UI:** the soundscape editor; states: any save.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for a scene's own layers.
- **Dependencies:** AMB-26500.
- **Acceptance:**
  - [ ] First scene kept.
  - [ ] Record kept.
  - [ ] Default kept.
  - [ ] Volume kept.
  - [ ] Running session kept.
- **Test plan:** unit (no stored change beyond the new scene), manual script (save a second scene and compare the first).
- **Sources:** our design.
- **Baseline:** no rule covers what saving a second scene never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
