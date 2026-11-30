# 08.353 Ambient focus: a scene whose own layers the user orders

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A layer the user renames is AMB-31500, a sound's own volume is AMB-32600, and stored sound settings are in `packages/db/src/repos/audio.ts`.

### AMB-35300 A scene whose own layers the user orders

- **Parent / sub-features:** child of AMB-33000, children AMB-35300.1 (the order), AMB-35300.2 (the user), AMB-35300.3 (limits)
- **What it does:** Lets a user put a scene's layers in the order they want to see them, and never changes the sound they make.
- **Rules and edge cases:**
  - 1. A user orders a scene's own layers, on the rule in AMB-31500.
  - 2. The app never changes the sound a layer makes for its place in the list, on the rule in AMB-35304.
  - 3. A user who orders them sees the list in plain words, on the rule in AMB-35300.
  - 4. The app never changes the layers' own volumes for the order, on the rule in AMB-32600.
  - 5. A user who listens hears the same scene as before, on the rule in AMB-35302.
  - 6. The app never counts the order as a new scene, on the rule in AMB-35304.
  - 7. A user who puts a layer back sees the order they had, on the rule in AMB-35301.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the scene editor; states: layers ordered.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] Order applied.
  - [ ] Sound unchanged.
  - [ ] List shown.
  - [ ] Volumes kept.
  - [ ] Order reversible.
- **Test plan:** unit (order path), manual script (reorder two layers and listen).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` stores sound settings at commit 37105ab and no rule covers the order of a scene's layers.
- **Arabic and RTL:** The list runs in the user's own reading direction.

### AMB-35301 A layer the user hides from the list

- **Parent / sub-features:** child of AMB-35300, children AMB-35301.1 (the hide), AMB-35301.2 (the user), AMB-35301.3 (limits)
- **What it does:** Hides a layer from the list while it keeps playing, and never silences it by hiding it.
- **Rules and edge cases:**
  - 1. A hidden layer keeps playing, on the rule in AMB-31500.
  - 2. The app never silences a layer because the user hid it, on the rule in AMB-35304.
  - 3. A user who hides one sees one plain line that it still plays, on the rule in AMB-35301.
  - 4. The app never changes the layer's own volume for the hiding, on the rule in AMB-35301.
  - 5. A user who listens hears every layer, on the rule in AMB-35300.
  - 6. The app never counts a hidden layer as a removed one, on the rule in AMB-35304.
  - 7. A user who shows it again sees it back in its own place, on the rule in AMB-35301.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the scene editor; states: layer hidden.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-35300.
- **Acceptance:**
  - [ ] Still plays.
  - [ ] Not silenced.
  - [ ] Line shown.
  - [ ] Volume kept.
  - [ ] Back in place.
- **Test plan:** unit (hide path), manual script (hide a layer and listen).
- **Sources:** our design.
- **Baseline:** no rule covers a layer hidden from the list at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-35302 A layer the user drags to the top

- **Parent / sub-features:** child of AMB-35300, children AMB-35302.1 (the drag), AMB-35302.2 (the user), AMB-35302.3 (limits)
- **What it does:** Moves a layer to the top of the list in one drag, and never leaves it in two places at once.
- **Rules and edge cases:**
  - 1. A drag moves a layer to the top, on the rule in AMB-31500.
  - 2. The app never leaves a layer in two places at once, on the rule in AMB-35304.
  - 3. A user who drags sees the list change as they drag, on the rule in AMB-35302.
  - 4. The app never changes the other layers' own order for the drag, on the rule in AMB-35302.
  - 5. A user who listens hears no change in the sound, on the rule in AMB-35300.
  - 6. The app never counts the drag as a new layer, on the rule in AMB-35304.
  - 7. A user who drags with a keyboard sees the same move, on the rule in AMB-35302.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the scene editor; states: dragged to the top.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-35300.
- **Acceptance:**
  - [ ] Moves to the top.
  - [ ] One place only.
  - [ ] Live change.
  - [ ] Others kept.
  - [ ] Keyboard works.
- **Test plan:** unit (drag path), manual script (drag a layer to the top).
- **Sources:** our design.
- **Baseline:** no rule covers dragging a layer to the top at commit 37105ab.
- **Arabic and RTL:** The top sits at the user's own starting edge.

### AMB-35303 An order that changes in a shared scene

- **Parent / sub-features:** child of AMB-35300, children AMB-35303.1 (the share), AMB-35303.2 (the user), AMB-35303.3 (limits)
- **What it does:** Sends a shared scene with its layers in the sender's own order, and never reorders the order the other person made.
- **Rules and edge cases:**
  - 1. A shared scene carries the sender's own order, on the rule in AMB-31500.
  - 2. The app never reorders another person's own list, on the rule in AMB-35304.
  - 3. A user who shares sees one plain line about the order going with it, on the rule in AMB-35303.
  - 4. The app never changes the shared scene's own sounds for the order, on the rule in AMB-35303.
  - 5. A person who opens it sees the sender's order first, on the rule in AMB-35300.
  - 6. The app never counts the order as a scene change for them, on the rule in AMB-35304.
  - 7. A person who reorders it sees their own order kept from then on, on the rule in AMB-35303.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the share screen; states: order shared.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-35300.
- **Acceptance:**
  - [ ] Order shared.
  - [ ] Theirs untouched.
  - [ ] Line shown.
  - [ ] Sounds kept.
  - [ ] Their reorder sticks.
- **Test plan:** unit (share path), manual script (share an ordered scene and reorder it).
- **Sources:** our design.
- **Baseline:** no rule covers an order in a shared scene at commit 37105ab.
- **Arabic and RTL:** Direction follows the opener's own reading direction.

### AMB-35304 What an order never changes

- **Parent / sub-features:** child of AMB-35300, children AMB-35304.1 (the limits), AMB-35304.2 (the user), AMB-35304.3 (limits)
- **What it does:** Keeps an order a change to the list, and never a change to the layers' own sounds, their volumes or the scene.
- **Rules and edge cases:**
  - 1. An order never changes a layer's own sound, on the rule in AMB-35304.
  - 2. An order never changes a layer's own volume, on the rule in AMB-32600.
  - 3. An order never changes a layer's own name, on the rule in AMB-31500.
  - 4. An order never changes the scene's own timer, on the rule in AMB-32700.
  - 5. An order never changes another scene's own layers, on the rule in AMB-35304.
  - 6. An order never changes the user's own system volume, on the rule in AMB-35304.
  - 7. An order never changes what the user hears, on the rule in AMB-35304.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene editor; states: any order.
- **Repo placement:** `packages/db/src/repos/audio.ts` for sound settings.
- **Dependencies:** AMB-35300.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Volumes kept.
  - [ ] Names kept.
  - [ ] Timer kept.
  - [ ] Nothing heard changes.
- **Test plan:** unit (no stored change), manual script (reorder layers and compare the sound).
- **Sources:** our design.
- **Baseline:** no rule covers what an order never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
