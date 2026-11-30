# 08.237 Ambient focus: a scene the user builds from two other scenes

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's layers are AMB-10700, a scene the user shares with a household is AMB-22300, and scenes are stored through `packages/db/src/repos/audio.ts`.

### AMB-23700 A scene the user builds from two other scenes

- **Parent / sub-features:** child of AMB-10700, children AMB-23700.1 (the build), AMB-23700.2 (the user), AMB-23700.3 (limits)
- **What it does:** Lets a user make a new scene out of two they already have, and never leaves the new one tied to the old two.
- **Rules and edge cases:**
  - 1. A built scene holds copies of the layers of the two scenes and the app never keeps them joined, on the rule in AMB-10700.
  - 2. The app never changes either source scene, on the rule in AMB-23704.
  - 3. A user who builds a scene sees it in their own list with a name they choose, on the rule in AMB-13300.
  - 4. The app never mixes a layer twice when the two scenes share one, on the rule in AMB-23703.
  - 5. A built scene keeps each layer's own volume as it was in its own scene, on the rule in AMB-9600.
  - 6. The app never builds a scene from one scene alone.
  - 7. A user who deletes a source scene keeps the built one, on the rule in AMB-23701.
- **Data:** the user's own scenes and the new one.
- **API and events:** none.
- **UI:** the app; states: built.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's scenes.
- **Dependencies:** AMB-10700.
- **Acceptance:**
  - [ ] Layers copied.
  - [ ] Sources untouched.
  - [ ] In the list.
  - [ ] No doubled layer.
  - [ ] Volumes kept.
- **Test plan:** unit (built scene layers), manual script (build a scene from two and play it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds the user's scenes at commit 37105ab and no rule covers building one from two.
- **Arabic and RTL:** Direction independent.

### AMB-23701 A scene built from a scene the user deleted

- **Parent / sub-features:** child of AMB-23700, children AMB-23701.1 (the deletion), AMB-23701.2 (the user), AMB-23701.3 (limits)
- **What it does:** Keeps a built scene whole when a scene it came from is deleted, and never keeps the source scene alive to do it.
- **Rules and edge cases:**
  - 1. A built scene plays the same after its source is deleted, on the rule in AMB-23700.
  - 2. The app never keeps the source scene in the user's own list because something was built from it, on the rule in AMB-20800.
  - 3. The app never shows the user a line about the deleted source.
  - 4. A built scene keeps its own layers' files after the source is gone, on the rule in AMB-14401.
  - 5. The app never builds a scene from a scene that is already deleted.
  - 6. A user who deletes both source and built scene loses both, on the rule in AMB-20800.
  - 7. The app never restores a source scene when a built one is restored, on the rule in AMB-23704.
- **Data:** the user's own scenes.
- **API and events:** none.
- **UI:** the app; states: source deleted.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's scenes.
- **Dependencies:** AMB-23700.
- **Acceptance:**
  - [ ] Built scene plays.
  - [ ] Source gone.
  - [ ] Nothing said.
  - [ ] Files kept.
  - [ ] Both deleted is both gone.
- **Test plan:** unit (built scene after deletion), manual script (delete a source scene and play the built one).
- **Sources:** our design.
- **Baseline:** no rule covers a built scene whose source is deleted at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23702 A scene built from another user's scene

- **Parent / sub-features:** child of AMB-23700, children AMB-23702.1 (the other user), AMB-23702.2 (the user), AMB-23702.3 (limits)
- **What it does:** Keeps a user from building from a scene they only received a link to, and never copies another person's sound without their leave.
- **Rules and edge cases:**
  - 1. A scene another user shared by link cannot be built from, on the rule in AMB-22300.
  - 2. The app never copies another user's own sound into the user's own scenes.
  - 3. The app never shows a build control on a scene the user does not own.
  - 4. A user who was given a copy of a scene builds from their own copy, on the rule in AMB-23700.
  - 5. The app never tells the other user that a build was refused.
  - 6. A shared scene that expired cannot be built from, on the rule in AMB-16700.
  - 7. The app never builds from a scene a household shares, on the rule in AMB-22300.
- **Data:** the user's own scenes and the shared one.
- **API and events:** none.
- **UI:** the app; states: shared scene.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's scenes.
- **Dependencies:** AMB-23700.
- **Acceptance:**
  - [ ] No build from a link.
  - [ ] No copying.
  - [ ] No control.
  - [ ] Own copy works.
  - [ ] Expired refused.
- **Test plan:** unit (ownership check), manual script (open a shared scene and look for a build control).
- **Sources:** our design.
- **Baseline:** no rule covers a scene built from another user's at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23703 A scene built twice from the same two

- **Parent / sub-features:** child of AMB-23700, children AMB-23703.1 (the second build), AMB-23703.2 (the user), AMB-23703.3 (limits)
- **What it does:** Lets a user build two scenes from the same pair, and never lets one build change the other.
- **Rules and edge cases:**
  - 1. A second build from the same two scenes is its own scene, on the rule in AMB-23700.
  - 2. The app never changes the first built scene through the second, on the rule in AMB-23700.
  - 3. A user who builds twice sees two scenes in their own list.
  - 4. The app never names a second build the same as the first without saying so, on the rule in AMB-18200.
  - 5. A layer the user mutes in one build plays in the other, on the rule in AMB-20600.
  - 6. The app never counts a second build as a change to the source scenes.
  - 7. A user who deletes one build keeps the other, on the rule in AMB-20800.
- **Data:** the user's own scenes.
- **API and events:** none.
- **UI:** the app; states: two builds.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's scenes.
- **Dependencies:** AMB-23700.
- **Acceptance:**
  - [ ] Two separate scenes.
  - [ ] Nothing shared.
  - [ ] Both in the list.
  - [ ] Mute stays in its own.
  - [ ] Deleting one keeps the other.
- **Test plan:** unit (two builds independent), manual script (build twice and mute a layer in one).
- **Sources:** our design.
- **Baseline:** no rule covers a scene built twice from the same pair at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23704 What a built scene never changes

- **Parent / sub-features:** child of AMB-23700, children AMB-23704.1 (the limits), AMB-23704.2 (the user), AMB-23704.3 (limits)
- **What it does:** Keeps a build a new scene of the user's own, and never a change to the scenes it came from or to anyone else's listening.
- **Rules and edge cases:**
  - 1. A build never changes either source scene's own layers or volumes, on the rule in AMB-10700.
  - 2. A build never changes the source scenes' own names, on the rule in AMB-20800.
  - 3. A build never changes the user's own listening history, on the rule in AMB-11100.
  - 4. A build never changes the user's own timer, on the rule in AMB-19700.
  - 5. A build never reaches another user, on the rule in AMB-13502.
  - 6. A build never changes what the source scenes sound like for anyone else, on the rule in AMB-15603.
  - 7. A build never changes the scene list's own order beyond adding the new scene, on the rule in AMB-13300.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any build.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the user's scenes.
- **Dependencies:** AMB-23700.
- **Acceptance:**
  - [ ] Sources untouched.
  - [ ] Names untouched.
  - [ ] History untouched.
  - [ ] Timer untouched.
  - [ ] Nothing shared.
- **Test plan:** unit (no stored change to the sources), manual script (build a scene and read both sources).
- **Sources:** our design.
- **Baseline:** no rule covers what a built scene never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
