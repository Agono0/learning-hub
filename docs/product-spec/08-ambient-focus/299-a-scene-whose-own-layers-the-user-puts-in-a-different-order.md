# 08.299 Ambient focus: a scene whose own layers the user puts in a different order

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Soundscape layering is AMB-3200, a scene whose own parts the user locks is AMB-26400, and the audio graph is `apps/web/src/lib/audio-graph.ts`.

### AMB-29900 A scene whose own layers the user puts in a different order

- **Parent / sub-features:** child of AMB-3200, children AMB-29900.1 (the order), AMB-29900.2 (the user), AMB-29900.3 (limits)
- **What it does:** Lets a user put a scene's own layers in a different order, and never changes how each one sounds on its own.
- **Rules and edge cases:**
  - 1. A user can move a layer up or down in the scene's own list, on the rule in AMB-3200.
  - 2. The app never changes a layer's own level through a reorder, on the rule in AMB-29904.
  - 3. A user who moves a layer sees the new order at once, on the rule in AMB-29900.
  - 4. The app never mixes a layer differently because of its place in the list, on the rule in AMB-29904.
  - 5. A user who plays the scene hears the same sound whatever the list order, on the rule in `apps/web/src/lib/audio-graph.ts`.
  - 6. The app never counts a reorder as a new scene, on the rule in AMB-29904.
  - 7. A user who moves a locked layer sees it stay where it is, on the rule in AMB-26400.
- **Data:** the scene's own layers and their order.
- **API and events:** none.
- **UI:** the scene editor; states: reordered.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own layers.
- **Dependencies:** AMB-3200.
- **Acceptance:**
  - [ ] Order changed.
  - [ ] Levels kept.
  - [ ] Same sound either way.
  - [ ] Not a new scene.
  - [ ] Locked layers stay.
- **Test plan:** unit (reorder path), manual script (reorder two layers and listen before and after).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds the scene's own layers at commit 37105ab and no rule covers putting them in a different order.
- **Arabic and RTL:** The layer list runs in the user's own direction.

### AMB-29901 An order the user saves as a second scene

- **Parent / sub-features:** child of AMB-29900, children AMB-29901.1 (the save), AMB-29901.2 (the user), AMB-29901.3 (limits)
- **What it does:** Saves a scene's own new order as a second scene, and never overwrites the first.
- **Rules and edge cases:**
  - 1. Saving a new order makes a second scene with its own name, on the rule in AMB-26500.
  - 2. The app never overwrites the first scene's own order, on the rule in AMB-29904.
  - 3. A user who saves sees both scenes in their own list, on the rule in AMB-29901.
  - 4. The app never shares one layer set between the two scenes, on the rule in AMB-29901.
  - 5. A user who edits the second scene's own order sees the first unchanged, on the rule in AMB-29900.
  - 6. The app never counts a saved order as a copy of the files, on the rule in AMB-29904.
  - 7. A user who deletes the second scene keeps the first as it was, on the rule in AMB-29901.
- **Data:** the scene's own layers and their order.
- **API and events:** none.
- **UI:** the scene editor; states: saved as a second scene.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own layers.
- **Dependencies:** AMB-29900.
- **Acceptance:**
  - [ ] Second scene named.
  - [ ] First kept.
  - [ ] Both in the list.
  - [ ] No shared layer set.
  - [ ] Deleting one keeps the other.
- **Test plan:** unit (save path), manual script (save a new order and edit both scenes).
- **Sources:** our design.
- **Baseline:** no rule covers an order the user saves as a second scene at commit 37105ab.
- **Arabic and RTL:** Direction follows each scene's own name.

### AMB-29902 A layer the user hides from the order

- **Parent / sub-features:** child of AMB-29900, children AMB-29902.1 (the hidden layer), AMB-29902.2 (the user), AMB-29902.3 (limits)
- **What it does:** Hides a layer from the scene's own list without removing it, and never lets it play while hidden.
- **Rules and edge cases:**
  - 1. A hidden layer stays in the scene but does not play, on the rule in AMB-3200.
  - 2. The app never plays a hidden layer, on the rule in AMB-29904.
  - 3. A user who hides a layer hears the scene without it at once, on the rule in AMB-29902.
  - 4. The app never deletes a hidden layer, on the rule in AMB-29902.
  - 5. A user who shows it again hears it come back at its own level, on the rule in AMB-29900.
  - 6. The app never counts a hidden layer as a removed one, on the rule in AMB-29904.
  - 7. A user who hides every layer hears a silent scene and knows it, on the rule in AMB-29902.
- **Data:** the scene's own layers and their state.
- **API and events:** none.
- **UI:** the scene editor; states: layer hidden.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own layers.
- **Dependencies:** AMB-29900.
- **Acceptance:**
  - [ ] Hidden layer silent.
  - [ ] Nothing plays while hidden.
  - [ ] Kept in the scene.
  - [ ] Back at its own level.
  - [ ] Silent scene stated.
- **Test plan:** unit (hidden path), manual script (hide a layer and listen to the scene).
- **Sources:** our design.
- **Baseline:** no rule covers a layer the user hides from the order at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29903 An order the user resets

- **Parent / sub-features:** child of AMB-29900, children AMB-29903.1 (the reset), AMB-29903.2 (the user), AMB-29903.3 (limits)
- **What it does:** Puts a scene's own layers back in the order the publisher shipped, and never loses the user's own order without their word.
- **Rules and edge cases:**
  - 1. A reset puts the layers back in the order the scene shipped in, on the rule in AMB-29900.
  - 2. The app never resets an order without the user's own word, on the rule in AMB-29904.
  - 3. A user who resets sees the shipped order at once, on the rule in AMB-29903.
  - 4. The app never changes a layer's own level through a reset, on the rule in AMB-29903.
  - 5. A user who resets sees a plain line that their own order is gone, on the rule in AMB-29900.
  - 6. The app never counts a reset as a new scene, on the rule in AMB-29904.
  - 7. A user who wants their own order back builds it again, on the rule in AMB-29903.
- **Data:** the scene's own layers and their order.
- **API and events:** none.
- **UI:** the scene editor; states: reset.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own layers.
- **Dependencies:** AMB-29900.
- **Acceptance:**
  - [ ] Shipped order back.
  - [ ] Nothing reset unasked.
  - [ ] Levels kept.
  - [ ] Own order loss stated.
  - [ ] Not a new scene.
- **Test plan:** unit (reset path), manual script (reorder layers and reset them).
- **Sources:** our design.
- **Baseline:** no rule covers an order the user resets at commit 37105ab.
- **Arabic and RTL:** Direction follows the scene's own text.

### AMB-29904 What a layer order never changes

- **Parent / sub-features:** child of AMB-29900, children AMB-29904.1 (the limits), AMB-29904.2 (the user), AMB-29904.3 (limits)
- **What it does:** Keeps a layer order a matter of how the list reads, and never a change to the sound or to the scene's own files.
- **Rules and edge cases:**
  - 1. A layer order never changes a layer's own level, on the rule in AMB-29904.
  - 2. A layer order never changes a layer's own file, on the rule in AMB-18000.
  - 3. A layer order never changes the scene's own name, on the rule in AMB-16000.
  - 4. A layer order never changes the user's own record, on the rule in AMB-15603.
  - 5. A layer order never changes another person's own copy of the scene, on the rule in AMB-29904.
  - 6. A layer order never changes the app's own default scene, on the rule in AMB-21000.
  - 7. A layer order never changes what the app stores about the user, on the rule in AMB-29904.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene editor; states: any order.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own layers.
- **Dependencies:** AMB-29900.
- **Acceptance:**
  - [ ] Levels kept.
  - [ ] Files kept.
  - [ ] Name kept.
  - [ ] Record kept.
  - [ ] Others' copies kept.
- **Test plan:** unit (no stored change beyond the order), manual script (reorder layers and compare the scene's sound).
- **Sources:** our design.
- **Baseline:** no rule covers what a layer order never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
