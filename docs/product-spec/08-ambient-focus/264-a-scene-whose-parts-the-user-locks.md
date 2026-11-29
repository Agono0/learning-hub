# 08.264 Ambient focus: a scene whose own parts the user locks

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Layers in one soundscape are AMB-200, a scene's own volume is AMB-9600, and soundscapes live in `packages/core/src/focus-soundscape.ts`.

### AMB-26400 A scene whose own parts the user locks

- **Parent / sub-features:** child of AMB-200, children AMB-26400.1 (the lock), AMB-26400.2 (the user), AMB-26400.3 (limits)
- **What it does:** Lets a user keep a scene's own layer where it is so a session cannot change it, and never stops the layer playing.
- **Rules and edge cases:**
  - 1. A locked layer plays as any other and cannot be moved, on the rule in AMB-200.
  - 2. The app never changes a locked layer's own level through a session, on the rule in AMB-26404.
  - 3. A user who locks a layer sees it marked in the editor, on the rule in AMB-26400.
  - 4. The app never locks every layer on its own, on the rule in AMB-26404.
  - 5. A locked layer keeps its own place among the others, on the rule in AMB-200.
  - 6. The app never counts a lock as a change to the scene's own sound, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 7. A user who locks a layer and shares the scene sends the lock with it, on the rule in AMB-26401.
- **Data:** the scene's own layers and their locks.
- **API and events:** none.
- **UI:** the soundscape editor; states: locked.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-200.
- **Acceptance:**
  - [ ] Plays as usual.
  - [ ] Not movable.
  - [ ] Marked.
  - [ ] Nothing else locked.
  - [ ] Lock shared.
- **Test plan:** unit (lock stored), manual script (lock one layer of a scene).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a scene's own layers at commit 37105ab and no rule covers a lock.
- **Arabic and RTL:** Direction independent.

### AMB-26401 A locked layer in a shared scene

- **Parent / sub-features:** child of AMB-26400, children AMB-26401.1 (the share), AMB-26401.2 (the user), AMB-26401.3 (limits)
- **What it does:** Keeps a lock in a scene the user shares and never lets the other person lift it.
- **Rules and edge cases:**
  - 1. A shared scene carries its own locks, on the rule in AMB-22300.
  - 2. The app never lets another person lift a lock the user set, on the rule in AMB-26404.
  - 3. A person who opens a shared scene hears a locked layer as any other, on the rule in AMB-200.
  - 4. The app never tells the other person which layers are locked, on the rule in AMB-26401.
  - 5. A user who shares a scene with a locked layer sees the lock in the preview, on the rule in AMB-26400.
  - 6. The app never counts a lock as a broken layer for the other person, on the rule in AMB-26402.
  - 7. A user who lifts the lock and shares again sends the scene without it, on the rule in AMB-26402.
- **Data:** the scene's own layers and their locks.
- **API and events:** none.
- **UI:** the soundscape editor; states: shared with a lock.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-26400.
- **Acceptance:**
  - [ ] Lock sent.
  - [ ] Others cannot lift it.
  - [ ] Layer heard.
  - [ ] Nothing said.
  - [ ] Lift then share works.
- **Test plan:** unit (share payload), manual script (share a scene with a locked layer).
- **Sources:** our design.
- **Baseline:** no rule covers a locked layer in a shared scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26402 A lock the user lifts

- **Parent / sub-features:** child of AMB-26400, children AMB-26402.1 (the lift), AMB-26402.2 (the user), AMB-26402.3 (limits)
- **What it does:** Lets a user lift a lock and move the layer again, and never changes the layer's own level when they do.
- **Rules and edge cases:**
  - 1. A lifted lock lets the user move the layer again, on the rule in AMB-26400.
  - 2. The app never changes the layer's own level through a lift, on the rule in AMB-9600.
  - 3. A user who lifts a lock sees the layer unmarked at once, on the rule in AMB-26402.
  - 4. The app never lifts a lock on another layer at the same time, on the rule in AMB-26404.
  - 5. A user who lifts a lock and locks the layer again gets the same lock, on the rule in AMB-26400.
  - 6. The app never counts a lift as a change to the scene's own sound, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 7. A lifted lock leaves a shared copy as it was, on the rule in AMB-26401.
- **Data:** the scene's own layers and their locks.
- **API and events:** none.
- **UI:** the soundscape editor; states: lifted.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-26400.
- **Acceptance:**
  - [ ] Movable again.
  - [ ] Level kept.
  - [ ] Unmarked.
  - [ ] Others untouched.
  - [ ] Shared copy kept.
- **Test plan:** unit (lift path), manual script (lift a lock and move the layer).
- **Sources:** our design.
- **Baseline:** no rule covers a lock the user lifts at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26403 A locked layer during a session

- **Parent / sub-features:** child of AMB-26400, children AMB-26403.1 (the session), AMB-26403.2 (the user), AMB-26403.3 (limits)
- **What it does:** Keeps a locked layer from changing mid session, and never stops the user muting it for a minute.
- **Rules and edge cases:**
  - 1. A locked layer plays through a session at its own level, on the rule in AMB-26400.
  - 2. The app never changes a locked layer's own level because the user moved the scene's own volume, on the rule in AMB-26404.
  - 3. A user who mutes a locked layer for a minute hears it come back, on the rule in AMB-22900.
  - 4. The app never keeps a locked layer muted after the minute, on the rule in AMB-26403.
  - 5. A user who locks a layer mid session hears it settle at its own level, on the rule in AMB-9600.
  - 6. The app never counts a lock as a pause of the session, on the rule in AMB-15603.
  - 7. A session that ends with a lock set leaves the scene as it was, on the rule in AMB-26402.
- **Data:** the scene's own layers and their locks.
- **API and events:** none.
- **UI:** the session; states: locked layer.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-26400.
- **Acceptance:**
  - [ ] Level kept.
  - [ ] Mute a minute works.
  - [ ] Mute ends.
  - [ ] Not a pause.
  - [ ] Scene kept after.
- **Test plan:** unit (session path), manual script (run a session with a locked layer).
- **Sources:** our design.
- **Baseline:** no rule covers a locked layer during a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26404 What a lock never changes

- **Parent / sub-features:** child of AMB-26400, children AMB-26404.1 (the limits), AMB-26404.2 (the user), AMB-26404.3 (limits)
- **What it does:** Keeps a lock a rule about moving a layer, and never a change to what the scene sounds like, the user's own record, or another person's copy.
- **Rules and edge cases:**
  - 1. A lock never changes the layer's own level, on the rule in AMB-9600.
  - 2. A lock never changes the scene's own layers or their order, on the rule in AMB-200.
  - 3. A lock never changes the user's own record of listening, on the rule in AMB-15603.
  - 4. A lock never changes another person's own copy of a shared scene, on the rule in AMB-26401.
  - 5. A lock never changes the phone's own volume, on the rule in AMB-9600.
  - 6. A lock never changes the user's own default scene, on the rule in AMB-21000.
  - 7. A lock never changes what the user hears in another scene, on the rule in AMB-26400.
- **Data:** none.
- **API and events:** none.
- **UI:** the soundscape editor; states: any lock.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-26400.
- **Acceptance:**
  - [ ] Level untouched.
  - [ ] Layers untouched.
  - [ ] Record clean.
  - [ ] Copies untouched.
  - [ ] Other scenes untouched.
- **Test plan:** unit (no stored change beyond the lock), manual script (lock a layer and play the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a lock never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
