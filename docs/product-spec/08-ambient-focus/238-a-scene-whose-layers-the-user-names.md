# 08.238 Ambient focus: a scene whose layers the user names

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's layers are AMB-10700, the scene list's own order is AMB-13300, and scenes are stored through `packages/db/src/repos/audio.ts`.

### AMB-23800 A scene whose layers the user names

- **Parent / sub-features:** child of AMB-10700, children AMB-23800.1 (the name), AMB-23800.2 (the user), AMB-23800.3 (limits)
- **What it does:** Lets a user give each layer of a scene a name of their own, and never changes what the layer sounds like.
- **Rules and edge cases:**
  - 1. A layer's own name shows beside its own volume control and the app never puts it in the scene's own name, on the rule in AMB-10700.
  - 2. The app never changes a layer's own sound or its own volume through a name, on the rule in AMB-9600.
  - 3. A user who names a layer sees the name in the app's own screen and nowhere else.
  - 4. The app never shows a layer's own name to another user, on the rule in AMB-15603.
  - 5. A layer with no name shows the app's own plain word for its kind and the app never leaves it blank, on the rule in AMB-23803.
  - 6. The app never counts a name in the scene's own length, on the rule in AMB-19900.
  - 7. A name in another language shows as written, on the rule in AMB-21500.
- **Data:** the layer's own name.
- **API and events:** none.
- **UI:** the app; states: named, unnamed.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the layer's name.
- **Dependencies:** AMB-10700.
- **Acceptance:**
  - [ ] Name beside the control.
  - [ ] Sound unchanged.
  - [ ] Not shown to others.
  - [ ] Plain word when unnamed.
  - [ ] Direction kept.
- **Test plan:** unit (name stored), manual script (name a layer and play the scene).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds a scene's layers at commit 37105ab and no rule covers a layer's own name.
- **Arabic and RTL:** The name keeps its own direction.

### AMB-23801 A name longer than the layer

- **Parent / sub-features:** child of AMB-23800, children AMB-23801.1 (the length), AMB-23801.2 (the user), AMB-23801.3 (limits)
- **What it does:** Keeps a long layer name readable on a small screen, and never cuts it to fit.
- **Rules and edge cases:**
  - 1. A long name wraps and the app never cuts it, on the rule in AMB-23800.
  - 2. The app never shortens a name with dots.
  - 3. A user who reads a long name still finds the layer's own volume control beside it.
  - 4. The app never lets a name cover another layer's own control.
  - 5. A name longer than the screen's own width wraps at the edge, on the rule in AMB-23800.
  - 6. The app never shows a name at a smaller size to fit it.
  - 7. A name the user writes with a line break shows on one line and the app never keeps the break.
- **Data:** the layer's own name.
- **API and events:** none.
- **UI:** the app; states: long name.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the layer's name.
- **Dependencies:** AMB-23800.
- **Acceptance:**
  - [ ] Wraps.
  - [ ] Nothing cut.
  - [ ] Control still beside.
  - [ ] Nothing covered.
  - [ ] Same size.
- **Test plan:** unit (name wrapping), manual script (name a layer with forty words).
- **Sources:** our design.
- **Baseline:** no rule covers a name longer than the layer at commit 37105ab.
- **Arabic and RTL:** The wrap follows the app's own direction.

### AMB-23802 A name the user reuses in another scene

- **Parent / sub-features:** child of AMB-23800, children AMB-23802.1 (the reuse), AMB-23802.2 (the user), AMB-23802.3 (limits)
- **What it does:** Lets a user give two layers in two scenes the same name, and never treats them as one layer.
- **Rules and edge cases:**
  - 1. Two layers in two scenes with the same name stay two layers, on the rule in AMB-23800.
  - 2. The app never mutes one because the other was muted, on the rule in AMB-20600.
  - 3. A user who renames one keeps the other's own name.
  - 4. The app never shows a warning about a name used twice.
  - 5. A name used in a built scene does not change its source, on the rule in AMB-23700.
  - 6. The app never numbers a repeated name on its own.
  - 7. A user who deletes a scene keeps the other scene's own layer name, on the rule in AMB-20800.
- **Data:** the layer's own name.
- **API and events:** none.
- **UI:** the app; states: repeated name.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the layer's name.
- **Dependencies:** AMB-23800.
- **Acceptance:**
  - [ ] Two layers.
  - [ ] Mute stays put.
  - [ ] Rename is local.
  - [ ] No warning.
  - [ ] No numbering.
- **Test plan:** unit (names per layer), manual script (name two layers the same and mute one).
- **Sources:** our design.
- **Baseline:** no rule covers a name reused in another scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23803 A layer whose name the user removes

- **Parent / sub-features:** child of AMB-23800, children AMB-23803.1 (the removal), AMB-23803.2 (the user), AMB-23803.3 (limits)
- **What it does:** Puts the app's own plain word back when a user removes a layer's name, and never leaves the control unlabelled.
- **Rules and edge cases:**
  - 1. A layer whose name the user removed shows the app's own plain word, on the rule in AMB-23800.
  - 2. The app never leaves a layer's own control with nothing beside it.
  - 3. The app never keeps the removed name in the scene's own history as a name, on the rule in AMB-11100.
  - 4. A user who names the layer again starts with an empty field.
  - 5. The app never changes the layer's own volume through a removal, on the rule in AMB-9600.
  - 6. The app never shows a line about the removal.
  - 7. A layer that never had a name looks the same as one whose name was removed.
- **Data:** the layer's own name.
- **API and events:** none.
- **UI:** the app; states: name removed.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the layer's name.
- **Dependencies:** AMB-23800.
- **Acceptance:**
  - [ ] Plain word back.
  - [ ] Control labelled.
  - [ ] No line shown.
  - [ ] New name empty.
  - [ ] Volume kept.
- **Test plan:** unit (name cleared), manual script (remove a layer's name and read the screen).
- **Sources:** our design.
- **Baseline:** no rule covers a layer name the user removes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23804 What a layer's own name never changes

- **Parent / sub-features:** child of AMB-23800, children AMB-23804.1 (the limits), AMB-23804.2 (the user), AMB-23804.3 (limits)
- **What it does:** Keeps a name a word beside a control, and never a change to the layer, the scene, or anyone else's listening.
- **Rules and edge cases:**
  - 1. A name never changes a layer's own sound or its own volume, on the rule in AMB-10700.
  - 2. A name never changes the scene's own name, on the rule in AMB-20800.
  - 3. A name never changes the scene's own length, on the rule in AMB-19900.
  - 4. A name never changes the user's own listening history, on the rule in AMB-11100.
  - 5. A name never reaches another user, on the rule in AMB-13502.
  - 6. A name never changes what the scene sounds like for anyone else, on the rule in AMB-15603.
  - 7. A name never changes the scene list's own order, on the rule in AMB-13300.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any name.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the layer's name.
- **Dependencies:** AMB-23800.
- **Acceptance:**
  - [ ] Layer untouched.
  - [ ] Scene name untouched.
  - [ ] Length untouched.
  - [ ] History untouched.
  - [ ] List order unchanged.
- **Test plan:** unit (no stored change beyond the name), manual script (name a layer and read the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a layer's own name never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
