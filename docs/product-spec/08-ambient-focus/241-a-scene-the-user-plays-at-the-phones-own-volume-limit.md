# 08.241 Ambient focus: a scene the user plays at the phone's own volume limit

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's own volume is AMB-9600, a limit the phone holds is AMB-24002, and the sound graph is `apps/web/src/lib/audio-graph.ts`.

### AMB-24100 A scene the user plays at the phone's own volume limit

- **Parent / sub-features:** child of AMB-9600, children AMB-24100.1 (the limit), AMB-24100.2 (the user), AMB-24100.3 (limits)
- **What it does:** Keeps a scene from playing louder than the phone's own limit, and never changes the scene's own saved volumes to do it.
- **Rules and edge cases:**
  - 1. A scene at the phone's own limit plays at that limit and the app never goes above it, on the rule in AMB-9600.
  - 2. The app never raises the phone's own limit on its own.
  - 3. A user who sets a scene's own volume higher hears it at the limit, on the rule in AMB-24102.
  - 4. The app never changes the scene's own saved volumes because the limit was reached, on the rule in AMB-24104.
  - 5. A user who lowers the phone's own limit hears the scene quieter at once, on the rule in AMB-11103.
  - 6. The app never shows a line about the limit.
  - 7. A scene played on a device with no limit plays at its own volume, on the rule in AMB-24103.
- **Data:** the user's own scene and the phone's own limit.
- **API and events:** none.
- **UI:** the app; states: at the limit.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's own gain.
- **Dependencies:** AMB-9600.
- **Acceptance:**
  - [ ] Capped at the limit.
  - [ ] Limit not raised.
  - [ ] Saved volumes kept.
  - [ ] Quieter on a lower limit.
  - [ ] No line shown.
- **Test plan:** unit (gain capped), manual script (set a scene above the phone's limit and listen).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` holds a scene's own gain at commit 37105ab and no rule covers the phone's own volume limit.
- **Arabic and RTL:** Direction independent.

### AMB-24101 A limit the user sets for the app

- **Parent / sub-features:** child of AMB-24100, children AMB-24101.1 (the setting), AMB-24101.2 (the user), AMB-24101.3 (limits)
- **What it does:** Lets a user set a top volume for scenes inside the app, and never applies it to the phone's own sound.
- **Rules and edge cases:**
  - 1. A limit the user sets applies to every scene they play in the app, on the rule in AMB-24100.
  - 2. The app never changes the phone's own volume through the setting, on the rule in AMB-11103.
  - 3. A user who sets the limit lower hears a playing scene come down at once, on the rule in AMB-24100.
  - 4. The app never keeps the setting across devices, on the rule in AMB-11304.
  - 5. A limit set for the app and a limit the phone holds both apply and the lower one wins, on the rule in AMB-24100.
  - 6. The app never shows the setting in the middle of a scene, on the rule in AMB-24103.
  - 7. A user who turns the setting off hears scenes at their own volumes again, on the rule in AMB-9600.
- **Data:** the user's own limit setting.
- **API and events:** none.
- **UI:** the app; states: setting on, off.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's own gain.
- **Dependencies:** AMB-24100.
- **Acceptance:**
  - [ ] Applies to every scene.
  - [ ] Phone volume untouched.
  - [ ] Lower one wins.
  - [ ] Not across devices.
  - [ ] Off restores.
- **Test plan:** unit (setting read), manual script (set a limit and play three scenes).
- **Sources:** our design.
- **Baseline:** no rule covers a limit the user sets for the app at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24102 A limit and a scene's own volumes

- **Parent / sub-features:** child of AMB-24100, children AMB-24102.1 (the layers), AMB-24102.2 (the user), AMB-24102.3 (limits)
- **What it does:** Keeps a scene's own balance between its layers when a limit caps it, and never makes one layer louder than another to fit.
- **Rules and edge cases:**
  - 1. A scene capped by a limit keeps its own layers' balance, on the rule in AMB-10700.
  - 2. The app never raises one layer to make up for another being capped.
  - 3. A user who fades a layer by hand at the limit hears the fade, on the rule in AMB-22600.
  - 4. The app never changes a layer's own saved volume because of the limit, on the rule in AMB-24104.
  - 5. A scene whose layers are all at the limit sounds the same as one capped on its own, on the rule in AMB-24100.
  - 6. The app never mutes a layer to fit under the limit.
  - 7. A user who lowers one layer hears the rest as they were, on the rule in AMB-9600.
- **Data:** the user's own scene and the limit.
- **API and events:** none.
- **UI:** the app; states: layers capped.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's own gain.
- **Dependencies:** AMB-24100.
- **Acceptance:**
  - [ ] Balance kept.
  - [ ] Nothing raised.
  - [ ] Hand fade works.
  - [ ] Nothing muted.
  - [ ] Others unchanged.
- **Test plan:** unit (gain per layer), manual script (cap a three layer scene and listen).
- **Sources:** our design.
- **Baseline:** no rule covers a limit against a scene's own volumes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24103 A limit the user turns off

- **Parent / sub-features:** child of AMB-24100, children AMB-24103.1 (the off), AMB-24103.2 (the user), AMB-24103.3 (limits)
- **What it does:** Puts a scene back at its own volumes when a user turns the app's limit off, and never jumps the sound.
- **Rules and edge cases:**
  - 1. A user who turns the limit off hears a playing scene come up to its own volume over a short fade, on the rule in AMB-11104.
  - 2. The app never jumps the scene's own volume at once.
  - 3. The app never changes the scene's own saved volumes, on the rule in AMB-24104.
  - 4. A user who turns the limit off keeps it off until they set it again, on the rule in AMB-24101.
  - 5. The app never turns the phone's own limit off.
  - 6. A scene played after the limit is off starts at its own volume, on the rule in AMB-9600.
  - 7. The app never shows a line about the limit going off.
- **Data:** the user's own limit setting.
- **API and events:** none.
- **UI:** the app; states: limit off.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's own gain.
- **Dependencies:** AMB-24100.
- **Acceptance:**
  - [ ] Fades up.
  - [ ] No jump.
  - [ ] Saved volumes kept.
  - [ ] Stays off.
  - [ ] Phone limit untouched.
- **Test plan:** unit (limit off), manual script (turn a limit off during a scene).
- **Sources:** our design.
- **Baseline:** no rule covers a limit the user turns off at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24104 What a volume limit never changes

- **Parent / sub-features:** child of AMB-24100, children AMB-24104.1 (the limits), AMB-24104.2 (the user), AMB-24104.3 (limits)
- **What it does:** Keeps a limit a cap on what a scene plays at, and never a change to the scene or to the phone's own sound.
- **Rules and edge cases:**
  - 1. A limit never changes a scene's own saved volumes, on the rule in AMB-9600.
  - 2. A limit never changes a scene's own layers, on the rule in AMB-10700.
  - 3. A limit never changes the user's own listening history, on the rule in AMB-11100.
  - 4. A limit never changes the user's own timer, on the rule in AMB-19700.
  - 5. A limit never changes the phone's own volume, on the rule in AMB-11103.
  - 6. A limit never reaches another user, on the rule in AMB-13502.
  - 7. A limit never changes what the scene sounds like for anyone else, on the rule in AMB-15603.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any limit.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's own gain.
- **Dependencies:** AMB-24100.
- **Acceptance:**
  - [ ] Saved volumes kept.
  - [ ] Layers kept.
  - [ ] History untouched.
  - [ ] Phone volume untouched.
  - [ ] Nothing shared.
- **Test plan:** unit (nothing stored in the scene), manual script (set a limit and read the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a volume limit never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
