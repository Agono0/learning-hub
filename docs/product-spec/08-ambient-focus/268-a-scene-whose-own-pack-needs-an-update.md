# 08.268 Ambient focus: a scene whose own pack needs an update

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Storage and pack size is AMB-5000, a session never needs the network is AMB-2300, and pack files live in `packages/db/src/repos/audio.ts`.

### AMB-26800 A scene whose own pack needs an update

- **Parent / sub-features:** child of AMB-5000, children AMB-26800.1 (the update), AMB-26800.2 (the user), AMB-26800.3 (limits)
- **What it does:** Tells a user when a scene's own pack has a newer version and lets them update it, and never updates it in the middle of a session.
- **Rules and edge cases:**
  - 1. A pack with a newer version shows that an update is there, on the rule in AMB-5000.
  - 2. The app never updates a pack while its scene plays, on the rule in AMB-26804.
  - 3. A user who updates a pack sees how much room the new version takes, on the rule in AMB-26800.
  - 4. The app never updates a pack without the user's word, on the rule in AMB-26804.
  - 5. A user who keeps the old version plays the scene as before, on the rule in AMB-26800.
  - 6. The app never counts an unplayed update as a change to the user's record, on the rule in AMB-15603.
  - 7. A user who updates a pack on a metered connection sees a plain warning first, on the rule in AMB-26803.
- **Data:** the scene's own pack and its version.
- **API and events:** none.
- **UI:** the scene list; states: update available.
- **Repo placement:** `packages/db/src/repos/audio.ts` for a scene's own pack files.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Update shown.
  - [ ] Nothing updated mid session.
  - [ ] Room shown.
  - [ ] Nothing updated alone.
  - [ ] Old version still plays.
- **Test plan:** unit (update path), manual script (publish a newer pack and open the scene list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds a scene's own pack files at commit 37105ab and no rule covers a pack that needs an update.
- **Arabic and RTL:** Direction independent.

### AMB-26801 An update the user postpones

- **Parent / sub-features:** child of AMB-26800, children AMB-26801.1 (the delay), AMB-26801.2 (the user), AMB-26801.3 (limits)
- **What it does:** Keeps a postponed update waiting without nagging, and never updates the pack on its own later.
- **Rules and edge cases:**
  - 1. A postponed update waits without a second notice that day, on the rule in AMB-26800.
  - 2. The app never applies a postponed update on its own, on the rule in AMB-26804.
  - 3. A user who postpones sees the scene play with the version they have, on the rule in AMB-26801.
  - 4. The app never hides the postponed update from the scene list, on the rule in AMB-26801.
  - 5. A user who postpones for a week still finds the update waiting, on the rule in AMB-26800.
  - 6. The app never counts a postponed update as failed, on the rule in AMB-26801.
  - 7. A user who updates after a postponement sees the same figures they were shown, on the rule in AMB-26800.
- **Data:** the scene's own pack and its version.
- **API and events:** none.
- **UI:** the scene list; states: update postponed.
- **Repo placement:** `packages/db/src/repos/audio.ts` for a scene's own pack files.
- **Dependencies:** AMB-26800.
- **Acceptance:**
  - [ ] No second notice.
  - [ ] Nothing applied alone.
  - [ ] Scene plays.
  - [ ] Update still listed.
  - [ ] Same figures later.
- **Test plan:** unit (postpone path), manual script (postpone an update and play the scene).
- **Sources:** our design.
- **Baseline:** no rule covers an update the user postpones at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26802 An update that changes the scene's own sound

- **Parent / sub-features:** child of AMB-26800, children AMB-26802.1 (the change), AMB-26802.2 (the user), AMB-26802.3 (limits)
- **What it does:** Tells a user when an update changes how a scene sounds, and never swaps the sound under a session already running.
- **Rules and edge cases:**
  - 1. An update that changes the scene's own sound says so before it applies, on the rule in AMB-26800.
  - 2. The app never swaps the sound under a running session, on the rule in AMB-26804.
  - 3. A user who updates and then plays hears the new sound at their own level, on the rule in AMB-9600.
  - 4. The app never resets the user's own level through an update, on the rule in AMB-26804.
  - 5. A user who dislikes the new sound keeps the old version until they remove it, on the rule in AMB-26802.
  - 6. The app never changes the scene's own layers or their order through an update, on the rule in AMB-200.
  - 7. A user who updates a scene they play every night sees the change the next time they start it, on the rule in AMB-26800.
- **Data:** the scene's own pack and its sound.
- **API and events:** none.
- **UI:** the scene list; states: sound changed.
- **Repo placement:** `packages/db/src/repos/audio.ts` for a scene's own pack files.
- **Dependencies:** AMB-26800.
- **Acceptance:**
  - [ ] Change stated first.
  - [ ] Nothing swapped mid session.
  - [ ] Own level kept.
  - [ ] Old version kept.
  - [ ] Layers kept.
- **Test plan:** unit (sound change path), manual script (update a pack whose sound changed and play the scene).
- **Sources:** our design.
- **Baseline:** no rule covers an update that changes the scene's own sound at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26803 An update the user starts with no connection

- **Parent / sub-features:** child of AMB-26800, children AMB-26803.1 (the offline start), AMB-26803.2 (the user), AMB-26803.3 (limits)
- **What it does:** Holds an update the user starts with no connection and applies it when one returns, and never plays a half downloaded pack.
- **Rules and edge cases:**
  - 1. An update started with no connection waits for one, on the rule in AMB-2300.
  - 2. The app never plays a half downloaded pack, on the rule in AMB-26804.
  - 3. A user who starts an update offline sees it waiting in the scene list, on the rule in AMB-26803.
  - 4. The app never marks a waiting update as installed, on the rule in AMB-26803.
  - 5. A user whose connection returns sees the update finish without asking again, on the rule in AMB-26800.
  - 6. The app never loses the version the user had while an update waits, on the rule in AMB-26804.
  - 7. A user who cancels a waiting update keeps the scene playing offline, on the rule in AMB-26803.
- **Data:** the scene's own pack and its version.
- **API and events:** none.
- **UI:** the scene list; states: update waiting.
- **Repo placement:** `packages/db/src/repos/audio.ts` for a scene's own pack files.
- **Dependencies:** AMB-26800.
- **Acceptance:**
  - [ ] Waiting state shown.
  - [ ] No half pack played.
  - [ ] Not marked installed.
  - [ ] Finishes on reconnect.
  - [ ] Old version kept.
- **Test plan:** unit (offline path), manual script (start an update in flight mode and reconnect).
- **Sources:** our design.
- **Baseline:** no rule covers an update the user starts with no connection at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-26804 What a pack update never changes

- **Parent / sub-features:** child of AMB-26800, children AMB-26804.1 (the limits), AMB-26804.2 (the user), AMB-26804.3 (limits)
- **What it does:** Keeps an update a change to a scene's own pack, and never a change to the session running, the user's own settings, or another scene.
- **Rules and edge cases:**
  - 1. An update never changes a session that is running, on the rule in AMB-26800.
  - 2. An update never changes the user's own scene volume or their default scene, on the rule in AMB-9600.
  - 3. An update never changes another scene's own pack, on the rule in AMB-26804.
  - 4. An update never changes the user's own record, on the rule in AMB-15603.
  - 5. An update never changes the scene's own name or its place in the list, on the rule in AMB-26802.
  - 6. An update never changes what the app stores about the scene beyond its files, on the rule in `packages/db/src/repos/audio.ts`.
  - 7. An update never changes what a friend's own copy of the scene sounds like, on the rule in AMB-22300.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list; states: any update.
- **Repo placement:** `packages/db/src/repos/audio.ts` for a scene's own pack files.
- **Dependencies:** AMB-26800.
- **Acceptance:**
  - [ ] Session untouched.
  - [ ] Settings untouched.
  - [ ] Other packs untouched.
  - [ ] Record untouched.
  - [ ] Name and place kept.
- **Test plan:** unit (no stored change beyond the pack), manual script (update a pack and compare the settings and the list).
- **Sources:** our design.
- **Baseline:** no rule covers what a pack update never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
