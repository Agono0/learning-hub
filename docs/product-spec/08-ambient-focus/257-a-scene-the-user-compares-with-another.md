# 08.257 Ambient focus: a scene the user compares with another

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What a scene is is AMB-1200, layers in one soundscape are AMB-200, and soundscapes live in `packages/core/src/focus-soundscape.ts`.

### AMB-25700 A scene the user compares with another

- **Parent / sub-features:** child of AMB-1200, children AMB-25700.1 (the compare), AMB-25700.2 (the user), AMB-25700.3 (limits)
- **What it does:** Lets a user hear two scenes one after the other to choose between them, and never mixes them into one sound.
- **Rules and edge cases:**
  - 1. A compare plays one scene and then the other, on the rule in AMB-1200.
  - 2. The app never plays both scenes at once in a compare, on the rule in AMB-25704.
  - 3. A user who compares two scenes hears each at its own level, on the rule in AMB-9600.
  - 4. The app never changes either scene's own layers through a compare, on the rule in AMB-200.
  - 5. A user who compares and picks one keeps the other as it was, on the rule in AMB-25702.
  - 6. The app never counts a compare as a session the user ran, on the rule in AMB-15603.
  - 7. A user who compares on headphones hears the same two scenes as on a speaker, on the rule in AMB-25700.
- **Data:** the two scenes' own layers.
- **API and events:** none.
- **UI:** the soundscape editor; states: comparing.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scenes' own layers.
- **Dependencies:** AMB-1200.
- **Acceptance:**
  - [ ] One then the other.
  - [ ] Never both.
  - [ ] Own levels.
  - [ ] Layers untouched.
  - [ ] Not a session.
- **Test plan:** unit (compare path), manual script (compare two scenes).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a scene's own layers at commit 37105ab and no rule covers a compare.
- **Arabic and RTL:** Direction independent.

### AMB-25701 A compare the user stops halfway

- **Parent / sub-features:** child of AMB-25700, children AMB-25701.1 (the stop), AMB-25701.2 (the user), AMB-25701.3 (limits)
- **What it does:** Stops a compare where the user stopped it and never leaves the second scene playing on its own.
- **Rules and edge cases:**
  - 1. A user stops a compare and the sound stops, on the rule in AMB-25700.
  - 2. The app never keeps the second scene playing after a stop, on the rule in AMB-25704.
  - 3. A user who stops halfway and plays one scene hears it from its own start, on the rule in AMB-1200.
  - 4. The app never counts a stopped compare as a scene the user chose, on the rule in AMB-25702.
  - 5. A stop leaves both scenes' own levels as they were, on the rule in AMB-9600.
  - 6. The app never shows a line about the compare afterwards, on the rule in AMB-25700.
  - 7. A user who stops a compare on a phone keeps the editor's own place, on the rule in AMB-25701.
- **Data:** the two scenes' own layers.
- **API and events:** none.
- **UI:** the soundscape editor; states: compare stopped.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scenes' own layers.
- **Dependencies:** AMB-25700.
- **Acceptance:**
  - [ ] Sound stops.
  - [ ] Nothing playing after.
  - [ ] Play from the start.
  - [ ] No choice recorded.
  - [ ] Levels kept.
- **Test plan:** unit (stop path), manual script (stop a compare halfway).
- **Sources:** our design.
- **Baseline:** no rule covers a compare the user stops halfway at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25702 A compare that ends in a choice

- **Parent / sub-features:** child of AMB-25700, children AMB-25702.1 (the choice), AMB-25702.2 (the user), AMB-25702.3 (limits)
- **What it does:** Sets the chosen scene as the user's own and never deletes the other one.
- **Rules and edge cases:**
  - 1. A user picks one scene from a compare and it becomes their own scene, on the rule in AMB-25700.
  - 2. The app never deletes the other scene on the user's behalf, on the rule in AMB-25704.
  - 3. A user who picks a scene sees it in their own list at once, on the rule in AMB-21000.
  - 4. The app never changes the chosen scene's own layers, on the rule in AMB-200.
  - 5. A user who picks a scene and plays it hears what they compared, on the rule in AMB-1200.
  - 6. The app never counts the pick as a new scene, on the rule in AMB-25700.
  - 7. A user who picks neither keeps both scenes as they were, on the rule in AMB-25701.
- **Data:** the two scenes' own layers.
- **API and events:** none.
- **UI:** the soundscape editor; states: chosen.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scenes' own layers.
- **Dependencies:** AMB-25700.
- **Acceptance:**
  - [ ] Chosen scene set.
  - [ ] Other kept.
  - [ ] Listed at once.
  - [ ] Layers untouched.
  - [ ] Plays as compared.
- **Test plan:** unit (choice path), manual script (pick a scene from a compare).
- **Sources:** our design.
- **Baseline:** no rule covers a compare that ends in a choice at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25703 A compare on a scene the user shares

- **Parent / sub-features:** child of AMB-25700, children AMB-25703.1 (the share), AMB-25703.2 (the user), AMB-25703.3 (limits)
- **What it does:** Lets a user compare a scene a friend shared with one of their own, and never sends the friend's scene back out.
- **Rules and edge cases:**
  - 1. A user compares a shared scene with their own, on the rule in AMB-25700.
  - 2. The app never sends the friend's own scene to anyone else through a compare, on the rule in AMB-25704.
  - 3. A user who picks the friend's own scene keeps it as the friend made it, on the rule in AMB-22300.
  - 4. The app never changes the friend's own scene through a compare, on the rule in AMB-200.
  - 5. A user who shares their own scene after a compare sends it as it was, on the rule in AMB-22300.
  - 6. The app never tells the friend which scene the user compared theirs with.
  - 7. A user who picks their own scene leaves the friend's copy as it was, on the rule in AMB-25702.
- **Data:** the two scenes' own layers.
- **API and events:** none.
- **UI:** the soundscape editor; states: comparing a shared scene.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scenes' own layers.
- **Dependencies:** AMB-25700.
- **Acceptance:**
  - [ ] Compare works.
  - [ ] Nothing re-shared.
  - [ ] Friend's scene kept.
  - [ ] Nothing told.
  - [ ] Own scene sent as it was.
- **Test plan:** unit (shared scene path), manual script (compare a shared scene with an own one).
- **Sources:** our design.
- **Baseline:** no rule covers a compare on a shared scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25704 What a compare never changes

- **Parent / sub-features:** child of AMB-25700, children AMB-25704.1 (the limits), AMB-25704.2 (the user), AMB-25704.3 (limits)
- **What it does:** Keeps a compare a way to listen to two scenes, and never a change to either one or to the user's own record.
- **Rules and edge cases:**
  - 1. A compare never changes either scene's own layers, on the rule in AMB-200.
  - 2. A compare never changes either scene's own levels, on the rule in AMB-9600.
  - 3. A compare never changes the user's own record, on the rule in AMB-15603.
  - 4. A compare never changes a scene the user shares, on the rule in AMB-25703.
  - 5. A compare never changes the user's own default scene until they pick one, on the rule in AMB-21000.
  - 6. A compare never changes the phone's own volume, on the rule in AMB-9600.
  - 7. A compare never changes what another person's own copy of a scene holds, on the rule in AMB-22300.
- **Data:** none.
- **API and events:** none.
- **UI:** the soundscape editor; states: any compare.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scenes' own layers.
- **Dependencies:** AMB-25700.
- **Acceptance:**
  - [ ] Layers untouched.
  - [ ] Levels untouched.
  - [ ] Record clean.
  - [ ] Default untouched.
  - [ ] Copies untouched.
- **Test plan:** unit (no stored change), manual script (compare two scenes and read both after).
- **Sources:** our design.
- **Baseline:** no rule covers what a compare never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
