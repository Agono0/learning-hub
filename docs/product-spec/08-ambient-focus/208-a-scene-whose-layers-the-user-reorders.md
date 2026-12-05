# 08.208 Ambient focus: a scene whose layers the user reorders

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's layers are described in `packages/core/src/focus-soundscape.ts`, the scene list's order is AMB-13300, and the mix is `apps/web/src/lib/audio-graph.ts`.

### AMB-20800 A scene whose layers the user reorders

- **Parent / sub-features:** child of AMB-13300, children AMB-20800.1 (the order), AMB-20800.2 (the listener), AMB-20800.3 (limits)
- **What it does:** Lets a user put a scene's layers in the order they want to see them, without changing how the scene sounds.
- **Rules and edge cases:**
  - 1. The user reorders the layers and the app keeps each layer's own volume and its own place on the scene's clock, on the rule in AMB-19501.
  - 2. The app never treats the list's order as the order the layers play in and never changes the mix because of it.
  - 3. The order belongs to the scene and the app never applies it to another scene, on the rule in AMB-13300.
  - 4. The app never reorders the layers by name, size or volume on its own.
  - 5. A layer the user adds goes where they put it and the app never appends it to the end.
  - 6. The app never shows the order as a setting with numbers.
  - 7. A reorder is one step the user can undo and the app puts the list back.
- **Data:** the scene's own layer order.
- **API and events:** none.
- **UI:** the layer list; states: order set.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layer order.
- **Dependencies:** AMB-13300.
- **Acceptance:**
  - [ ] Volumes kept.
  - [ ] Mix unchanged.
  - [ ] Order stays in the scene.
  - [ ] No sorting.
  - [ ] Undo works.
- **Test plan:** unit (order stored), manual script (reorder a scene's layers and listen).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds the layers at commit 37105ab and no rule covers their order in the list.
- **Arabic and RTL:** The list follows the reader's own direction and the order the user set is kept.

### AMB-20801 The first layer of a scene

- **Parent / sub-features:** child of AMB-20800, children AMB-20801.1 (the first), AMB-20801.2 (the listener), AMB-20801.3 (limits)
- **What it does:** Keeps the layer the user put first from being treated as the scene's main layer, and never gives it a louder place.
- **Rules and edge cases:**
  - 1. The first layer in the list plays at its own volume and the app never makes it louder than the others, on the rule in AMB-9600.
  - 2. The app never calls the first layer the scene's main sound.
  - 3. The app never starts the first layer before the others, on the rule in AMB-19501.
  - 4. A scene whose first layer is muted plays the others and the app never promotes another layer in its place.
  - 5. The app never keeps a separate mark for the first layer in the scene's own settings.
  - 6. Moving another layer to the top changes nothing the listener hears, on the rule in AMB-20800.
  - 7. The app never shows the first layer to a guest differently from the rest.
- **Data:** the scene's own layer order.
- **API and events:** none.
- **UI:** the layer list; states: first layer, others.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layers.
- **Dependencies:** AMB-20800.
- **Acceptance:**
  - [ ] Same volume.
  - [ ] No main layer.
  - [ ] Same start.
  - [ ] Muted first layer handled.
  - [ ] Nothing marked.
- **Test plan:** unit (volume of the first layer), manual script (move a layer to the top and listen).
- **Sources:** our design.
- **Baseline:** no rule covers the first layer of a scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-20802 A reorder during a session

- **Parent / sub-features:** child of AMB-20800, children AMB-20802.1 (the session), AMB-20802.2 (the listener), AMB-20802.3 (limits)
- **What it does:** Keeps a running session's sound the same while the user reorders the layers in the list.
- **Rules and edge cases:**
  - 1. Reordering the layers during a session changes nothing the listener hears and the app never restarts a layer.
  - 2. The app keeps the session's own clock through the reorder, on the rule in AMB-19500.
  - 3. The app never shows the reorder as a change to the session.
  - 4. A reorder made during a session is kept for the next session and the app never applies it twice.
  - 5. The app never stops the scene to apply the new order.
  - 6. The session's record holds the scene and the time and the app never holds the order, on the rule in AMB-20703.
  - 7. A reorder made while a layer is muted keeps the mute, on the rule in AMB-20600.
- **Data:** the scene's own layer order.
- **API and events:** none.
- **UI:** the layer list; states: during a session.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the order; `apps/web/src/lib/audio-graph.ts` for the mix.
- **Dependencies:** AMB-20800.
- **Acceptance:**
  - [ ] Nothing heard changes.
  - [ ] Clock kept.
  - [ ] Kept for the next session.
  - [ ] No stop.
  - [ ] Mute kept.
- **Test plan:** unit (reorder during a session), manual script (reorder layers mid session).
- **Sources:** our design.
- **Baseline:** no rule covers reordering layers during a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-20803 A reorder the user cannot hear

- **Parent / sub-features:** child of AMB-20800, children AMB-20803.1 (the silence), AMB-20803.2 (the user), AMB-20803.3 (limits)
- **What it does:** Says plainly that the list's order changes nothing about the sound, and never lets a user think they changed the mix.
- **Rules and edge cases:**
  - 1. The app says once, where the layers are listed, that the order is for the list alone.
  - 2. The app never shows the line on every visit, and never shows it to a user who has seen it.
  - 3. The app never changes a layer's volume because the user moved it.
  - 4. The app never calls a reorder a change to the scene's own sound.
  - 5. The app never asks the user to listen to the result of a reorder.
  - 6. The app never shows the line in a session's own record.
  - 7. The app never puts the line inside the layer list as an item.
- **Data:** none.
- **API and events:** none.
- **UI:** the layer list; states: line shown once.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layers; the list in `apps/web/src/components`.
- **Dependencies:** AMB-20800.
- **Acceptance:**
  - [ ] Said once.
  - [ ] Volume untouched.
  - [ ] Nothing asked.
  - [ ] Not in the record.
  - [ ] Not an item.
- **Test plan:** unit (line shown once), manual script (reorder layers twice and read the list).
- **Sources:** our design.
- **Baseline:** no rule covers what a reorder means at commit 37105ab.
- **Arabic and RTL:** The line follows the app's own direction.

### AMB-20804 The order a copied scene keeps

- **Parent / sub-features:** child of AMB-20800, children AMB-20804.1 (the copy), AMB-20804.2 (the user), AMB-20804.3 (limits)
- **What it does:** Keeps a copied scene's layer order as it was, and never lets a change to one scene's order reach the other.
- **Rules and edge cases:**
  - 1. A copied scene keeps the order its original had at the moment of the copy, on the rule in AMB-20704.
  - 2. A reorder in the copy leaves the original's order as it was.
  - 3. A reorder in the original leaves the copy's order as it was.
  - 4. The app never shares one order between two scenes.
  - 5. The app never shows the copy's order as the original's, on the rule in AMB-20800.
  - 6. A copy of a copy keeps the order its own original had.
  - 7. Deleting the original leaves the copy's order as it was.
- **Data:** each scene's own layer order.
- **API and events:** none.
- **UI:** the layer list; states: original, copy.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layers.
- **Dependencies:** AMB-20800, AMB-20704.
- **Acceptance:**
  - [ ] Copy keeps the order.
  - [ ] Changes stay apart.
  - [ ] No shared order.
  - [ ] Copy of a copy right.
  - [ ] Order survives the original.
- **Test plan:** unit (order after a copy), manual script (copy a scene, reorder both, compare).
- **Sources:** our design.
- **Baseline:** no rule covers the order a copied scene keeps at commit 37105ab.
- **Arabic and RTL:** Direction independent.
