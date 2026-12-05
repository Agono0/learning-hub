# 08.315 Ambient focus: a scene whose own layer the user renames

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene whose own layers the user reorders is AMB-29900, a scene whose own parts the user locks is AMB-26400, and soundscape data lives in `packages/core/src/focus-soundscape.ts`.

### AMB-31500 A scene whose own layer the user renames

- **Parent / sub-features:** child of AMB-29900, children AMB-31500.1 (the name), AMB-31500.2 (the listener), AMB-31500.3 (limits)
- **What it does:** Lets the user rename a layer to their own words, and never changes the sound behind the name.
- **Rules and edge cases:**
  - 1. A renamed layer shows the user's own words in the scene, on the rule in AMB-29900.
  - 2. The app never changes the layer's own sound for a name, on the rule in AMB-31504.
  - 3. A user who renames a layer sees the new name at once, on the rule in AMB-31500.
  - 4. The app never renames a layer the user did not pick, on the rule in AMB-31500.
  - 5. A reader of the scene sees the user's own name where the scene is shared, on the rule in AMB-31502.
  - 6. The app never counts a rename as a new layer, on the rule in AMB-31504.
  - 7. A user who clears a name sees the layer's own first name back, on the rule in AMB-31501.
- **Data:** the layer's own name.
- **API and events:** none.
- **UI:** the scene editor; states: renamed.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-29900.
- **Acceptance:**
  - [ ] Name shown.
  - [ ] Sound unchanged.
  - [ ] New name at once.
  - [ ] One layer renamed.
  - [ ] Clearing restores.
- **Test plan:** unit (rename path), manual script (rename a layer and play the scene).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds the scene's own layers at commit 37105ab and no rule covers renaming a layer.
- **Arabic and RTL:** The name reads in the user's own direction.

### AMB-31501 A layer name in two languages

- **Parent / sub-features:** child of AMB-31500, children AMB-31501.1 (the two names), AMB-31501.2 (the listener), AMB-31501.3 (limits)
- **What it does:** Keeps one layer's name in two languages, and never shows the wrong one in the scene's own language.
- **Rules and edge cases:**
  - 1. A layer can carry a name in two languages, on the rule in AMB-31500.
  - 2. The app never shows the wrong language in a scene set to one, on the rule in AMB-31504.
  - 3. A user who writes two names sees both in the editor, on the rule in AMB-31501.
  - 4. The app never mixes two languages in one name, on the rule in AMB-31501.
  - 5. A reader of a shared scene sees the name in the scene's own language, on the rule in AMB-31500.
  - 6. The app never counts two names as two layers, on the rule in AMB-31504.
  - 7. A user who removes one language sees the other kept, on the rule in AMB-31501.
- **Data:** the layer's own names.
- **API and events:** none.
- **UI:** the scene editor; states: two names.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-31500.
- **Acceptance:**
  - [ ] Both names kept.
  - [ ] Right language shown.
  - [ ] No mixing.
  - [ ] One layer.
  - [ ] Other language kept.
- **Test plan:** unit (two-name path), manual script (name a layer in two languages and play the scene).
- **Sources:** our design.
- **Baseline:** no rule covers a layer name in two languages at commit 37105ab.
- **Arabic and RTL:** Each name reads in its own direction.

### AMB-31502 A renamed layer in a scene the user sends to a friend

- **Parent / sub-features:** child of AMB-31500, children AMB-31502.1 (the share), AMB-31502.2 (the listener), AMB-31502.3 (limits)
- **What it does:** Sends a scene's own layer names with it to a friend, and never lets the friend change the user's own names.
- **Rules and edge cases:**
  - 1. A shared scene keeps the user's own layer names, on the rule in AMB-31500.
  - 2. The app never lets a friend change the user's own names in place, on the rule in AMB-31504.
  - 3. A user who sends a scene sees the names travel with it, on the rule in AMB-31502.
  - 4. The app never renames a layer on the way to a friend, on the rule in AMB-31502.
  - 5. A friend who renames a layer in their own copy keeps it there, on the rule in AMB-31500.
  - 6. The app never counts a friend's own rename as the user's, on the rule in AMB-31504.
  - 7. A user who plays their own scene again sees their own names, on the rule in AMB-31502.
- **Data:** the layer's own names.
- **API and events:** none.
- **UI:** the scene editor; states: sent.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-31500.
- **Acceptance:**
  - [ ] Names travel.
  - [ ] Friend's copy separate.
  - [ ] Nothing renamed in transit.
  - [ ] Own names kept.
  - [ ] Rename counted separately.
- **Test plan:** unit (share path), manual script (send a scene and rename a layer in the copy).
- **Sources:** our design.
- **Baseline:** no rule covers a renamed layer in a shared scene at commit 37105ab.
- **Arabic and RTL:** Direction follows each name's own text.

### AMB-31503 A layer name that no longer matches its sound

- **Parent / sub-features:** child of AMB-31500, children AMB-31503.1 (the mismatch), AMB-31503.2 (the listener), AMB-31503.3 (limits)
- **What it does:** Says plainly when a user's own name does not match the sound under it, and never renames it back.
- **Rules and edge cases:**
  - 1. A name that does not match its own sound shows one plain line in the editor, on the rule in AMB-31500.
  - 2. The app never renames a layer back on its own, on the rule in AMB-31504.
  - 3. A user who sees the line can keep the name or change it, on the rule in AMB-31503.
  - 4. The app never hides the mismatch from the user, on the rule in AMB-31503.
  - 5. A listener sees the name the user chose, on the rule in AMB-31500.
  - 6. The app never counts a mismatch as a broken layer, on the rule in AMB-31504.
  - 7. A user who changes the name sees the line go, on the rule in AMB-31503.
- **Data:** the layer's own name.
- **API and events:** none.
- **UI:** the scene editor; states: name mismatch.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-31500.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing renamed back.
  - [ ] Name can stay.
  - [ ] Listener sees the choice.
  - [ ] Line gone after a change.
- **Test plan:** unit (mismatch path), manual script (name a layer against its sound and play the scene).
- **Sources:** our design.
- **Baseline:** no rule covers a layer name that no longer matches its sound at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-31504 What a layer name never changes

- **Parent / sub-features:** child of AMB-31500, children AMB-31504.1 (the limits), AMB-31504.2 (the listener), AMB-31504.3 (limits)
- **What it does:** Keeps a name a label on the user's own layer, and never a change to its sound, its place or the session's own record.
- **Rules and edge cases:**
  - 1. A name never changes a layer's own sound, on the rule in AMB-31504.
  - 2. A name never changes a layer's own volume, on the rule in AMB-9700.
  - 3. A name never changes the layer's own place in the scene's order, on the rule in AMB-29900.
  - 4. A name never changes the timer's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 5. A name never changes the session's own record, on the rule in AMB-31504.
  - 6. A name never changes another layer's own lock, on the rule in AMB-26400.
  - 7. A name never changes what the app stores about the user, on the rule in AMB-31504.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene editor; states: any name.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's own layers.
- **Dependencies:** AMB-31500.
- **Acceptance:**
  - [ ] Sound kept.
  - [ ] Volume kept.
  - [ ] Order kept.
  - [ ] Timer kept.
  - [ ] Locks kept.
- **Test plan:** unit (no stored change), manual script (rename a layer and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a layer name never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
