# 08.232 Ambient focus: a scene the user starts from a home screen shortcut

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene is AMB-10600, a scene started by a spoken command is AMB-22500, and scenes are stored through `packages/db/src/repos/audio.ts`.

### AMB-23200 A scene the user starts from a home screen shortcut

- **Parent / sub-features:** child of AMB-10600, children AMB-23200.1 (the shortcut), AMB-23200.2 (the user), AMB-23200.3 (limits)
- **What it does:** Lets a user start one scene from a shortcut on their home screen, and never starts a different scene from it.
- **Rules and edge cases:**
  - 1. A shortcut starts the scene it was made for and the app never starts the last scene the user played, on the rule in AMB-10600.
  - 2. The app never starts a scene from a shortcut when one is already playing, on the rule in AMB-17200.
  - 3. A user who presses a shortcut twice starts the scene once, on the rule in AMB-22500.
  - 4. The app never opens the app's own screen when a shortcut starts a scene, on the rule in AMB-9100.
  - 5. A scene started from a shortcut keeps its own layers and their own volumes, on the rule in AMB-10700.
  - 6. The app never makes a shortcut for a scene the user did not pick.
  - 7. A scene started from a shortcut begins at its own start and never where the user last left it, on the rule in AMB-22601.
- **Data:** the user's own scene and their own shortcut.
- **API and events:** none.
- **UI:** the home screen; states: shortcut pressed.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene; `apps/web/src/lib/audio-engine.ts` for the start.
- **Dependencies:** AMB-10600.
- **Acceptance:**
  - [ ] Right scene.
  - [ ] Nothing starts twice.
  - [ ] App screen not opened.
  - [ ] Layers kept.
  - [ ] Starts at its beginning.
- **Test plan:** unit (shortcut target), manual script (press a shortcut on the home screen).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds the user's scenes at commit 37105ab and no rule covers a home screen shortcut.
- **Arabic and RTL:** Direction independent.

### AMB-23201 A shortcut whose scene the user deleted

- **Parent / sub-features:** child of AMB-23200, children AMB-23201.1 (the deleted scene), AMB-23201.2 (the user), AMB-23201.3 (limits)
- **What it does:** Keeps a shortcut to a deleted scene from starting something else, and never leaves the user with a press that does nothing.
- **Rules and edge cases:**
  - 1. A shortcut whose scene was deleted starts nothing and the app never starts another scene in its place, on the rule in AMB-23200.
  - 2. The user sees a plain line saying the scene is gone, on the rule in AMB-20800.
  - 3. The app never recreates the deleted scene from the shortcut.
  - 4. A user who deletes the shortcut is not asked again about it.
  - 5. The app never keeps a deleted scene's own sound for the shortcut, on the rule in AMB-14401.
  - 6. A scene the user restores with the same name is not the shortcut's scene, on the rule in AMB-10600.
  - 7. The app never shows the shortcut as broken on the home screen itself, on the rule in AMB-23200.
- **Data:** the user's own shortcut and the scene's own state.
- **API and events:** none.
- **UI:** the home screen; states: scene gone.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's state.
- **Dependencies:** AMB-23200.
- **Acceptance:**
  - [ ] Nothing starts.
  - [ ] Plain line.
  - [ ] Nothing recreated.
  - [ ] Not asked again.
  - [ ] Sound not kept.
- **Test plan:** unit (missing scene), manual script (delete a scene and press its shortcut).
- **Sources:** our design.
- **Baseline:** no rule covers a shortcut whose scene is gone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23202 A shortcut the user adds twice

- **Parent / sub-features:** child of AMB-23200, children AMB-23202.1 (the second shortcut), AMB-23202.2 (the user), AMB-23202.3 (limits)
- **What it does:** Lets a user keep two shortcuts to one scene, and never makes the second one a different scene.
- **Rules and edge cases:**
  - 1. Two shortcuts to one scene both start that scene, on the rule in AMB-23200.
  - 2. The app never makes the second shortcut point at another scene.
  - 3. A user who removes one shortcut keeps the other, on the rule in AMB-23200.
  - 4. The app never counts a second shortcut as a second scene, on the rule in AMB-10600.
  - 5. A shortcut made after the scene's own name changed starts the scene with its new name, on the rule in AMB-20800.
  - 6. The app never changes a shortcut's own label on its own.
  - 7. A user who adds a shortcut for a scene already playing starts nothing new, on the rule in AMB-23200.
- **Data:** the user's own shortcuts.
- **API and events:** none.
- **UI:** the home screen; states: two shortcuts.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene.
- **Dependencies:** AMB-23200.
- **Acceptance:**
  - [ ] Both start it.
  - [ ] Same scene.
  - [ ] Removing one keeps the other.
  - [ ] Not a second scene.
  - [ ] Label unchanged.
- **Test plan:** unit (two shortcuts), manual script (add a shortcut twice and press each).
- **Sources:** our design.
- **Baseline:** no rule covers two shortcuts to one scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23203 A shortcut and the app's own timer

- **Parent / sub-features:** child of AMB-23200, children AMB-23203.1 (the timer), AMB-23203.2 (the user), AMB-23203.3 (limits)
- **What it does:** Starts a scene and its usual timer from one press, and never starts a timer the user did not set for that scene.
- **Rules and edge cases:**
  - 1. A scene with its own usual timer starts both from the shortcut, on the rule in AMB-19700.
  - 2. The app never starts a timer for a scene that has none, on the rule in AMB-23200.
  - 3. A user who presses the shortcut while a timer runs replaces the running one, on the rule in AMB-19704.
  - 4. The app never extends a running timer because a shortcut was pressed.
  - 5. A scene started from a shortcut ends at its own timer's end and the app never keeps it playing, on the rule in AMB-19702.
  - 6. The app never shows the timer's own numbers before the scene starts.
  - 7. A shortcut pressed on a locked phone starts the scene and the timer together, on the rule in AMB-22502.
- **Data:** the user's own scene and its own timer.
- **API and events:** none.
- **UI:** the home screen; states: shortcut with a timer.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer; `packages/db/src/repos/audio.ts` for the scene.
- **Dependencies:** AMB-23200.
- **Acceptance:**
  - [ ] Scene and timer start.
  - [ ] No timer invented.
  - [ ] Running timer replaced.
  - [ ] No extension.
  - [ ] Ends at the timer.
- **Test plan:** unit (timer start), manual script (press a shortcut for a scene with a timer).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds a scene's timer at commit 37105ab and no rule covers a shortcut.
- **Arabic and RTL:** Direction independent.

### AMB-23204 What a shortcut never changes

- **Parent / sub-features:** child of AMB-23200, children AMB-23204.1 (the limits), AMB-23204.2 (the user), AMB-23204.3 (limits)
- **What it does:** Keeps a shortcut a way to start a scene, and never a change to the scene, the user's own history, or the app's own screen.
- **Rules and edge cases:**
  - 1. A shortcut never changes a scene's own layers or their own volumes, on the rule in AMB-10700.
  - 2. A shortcut never changes the user's own saved scenes.
  - 3. A shortcut never changes the user's own listening history beyond the scene it started, on the rule in AMB-11100.
  - 4. A shortcut never changes the app's own screen or its own order, on the rule in AMB-13300.
  - 5. A shortcut never reaches another user, on the rule in AMB-13502.
  - 6. A shortcut never changes what the scene sounds like for anyone else, on the rule in AMB-15603.
  - 7. A shortcut never changes the user's own timer's length, on the rule in AMB-19700.
- **Data:** none.
- **API and events:** none.
- **UI:** the home screen; states: any shortcut.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene.
- **Dependencies:** AMB-23200.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Saved scenes untouched.
  - [ ] History honest.
  - [ ] App screen unchanged.
  - [ ] Timer length kept.
- **Test plan:** unit (nothing stored), manual script (press a shortcut and read the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a shortcut never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
