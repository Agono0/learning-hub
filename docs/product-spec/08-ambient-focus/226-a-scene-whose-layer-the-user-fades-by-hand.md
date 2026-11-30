# 08.226 Ambient focus: a scene whose layer the user fades by hand

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's layers are AMB-10700, a layer the user adds is AMB-21000, and the sound graph is `apps/web/src/lib/audio-graph.ts`.

### AMB-22600 A scene whose layer the user fades by hand

- **Parent / sub-features:** child of AMB-10700, children AMB-22600.1 (the fade), AMB-22600.2 (the user), AMB-22600.3 (limits)
- **What it does:** Lets a user bring one layer of a scene up or down with their own hand while the scene plays, and never changes the scene they saved.
- **Rules and edge cases:**
  - 1. A hand fade changes one layer's own volume while the scene plays and the app never changes another layer, on the rule in AMB-10700.
  - 2. The app never changes the scene's saved own volumes through a hand fade, on the rule in AMB-22604.
  - 3. A user who fades a layer all the way down still hears the rest of the scene, on the rule in AMB-22602.
  - 4. The app never fades a layer faster than the user's own hand moves it, on the rule in AMB-22603.
  - 5. A fade that runs into a scene change is dropped and the app never carries it to the next scene.
  - 6. The app never shows the fade as a change the user has to keep.
  - 7. A user who fades the same layer twice keeps the second value.
- **Data:** the playing scene's own layer volumes.
- **API and events:** none.
- **UI:** the app; states: fading, settled.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the layer's gain; `apps/web/src/lib/audio-engine.ts` for the scene.
- **Dependencies:** AMB-10700.
- **Acceptance:**
  - [ ] One layer changes.
  - [ ] Others untouched.
  - [ ] Saved scene untouched.
  - [ ] Second fade wins.
  - [ ] Fade dropped on change.
- **Test plan:** unit (gain set on one layer), manual script (fade a layer while a scene plays).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` holds a layer's own gain at commit 37105ab and no rule covers a hand fade.
- **Arabic and RTL:** The fade control follows the app's own direction.

### AMB-22601 A fade the user leaves part way

- **Parent / sub-features:** child of AMB-22600, children AMB-22601.1 (the stop), AMB-22601.2 (the user), AMB-22601.3 (limits)
- **What it does:** Keeps a layer where the user let go of the fade, and never jumps it back or forward.
- **Rules and edge cases:**
  - 1. A user who lets go part way keeps the layer where they let go and the app never returns it to its saved volume, on the rule in AMB-22600.
  - 2. The app never jumps the layer to the end of the fade after the user lets go.
  - 3. A layer left part way stays there while the scene plays.
  - 4. The app never plays a click or a jump when the fade stops, on the rule in AMB-11104.
  - 5. A user who starts another fade from where they let go starts from that value.
  - 6. The app never shows the user a number for the part way value, on the rule in AMB-22604.
  - 7. A scene the user restarts begins at its saved volumes, on the rule in AMB-10600.
- **Data:** the playing scene's own layer volumes.
- **API and events:** none.
- **UI:** the app; states: left part way.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the layer's gain.
- **Dependencies:** AMB-22600.
- **Acceptance:**
  - [ ] Value kept.
  - [ ] No jump.
  - [ ] No click.
  - [ ] Next fade from there.
  - [ ] Restart from saved.
- **Test plan:** unit (gain held), manual script (drag a fade half way and let go).
- **Sources:** our design.
- **Baseline:** no rule covers a fade left part way at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22602 A layer the user fades to nothing

- **Parent / sub-features:** child of AMB-22600, children AMB-22602.1 (the silence), AMB-22602.2 (the user), AMB-22602.3 (limits)
- **What it does:** Keeps a layer at silence when the user fades it all the way down, and never removes it from the scene.
- **Rules and edge cases:**
  - 1. A layer at the bottom of its fade is silent and the app never removes it from the playing scene, on the rule in AMB-22600.
  - 2. The app never stops a layer's own sound from starting again when the user raises it, on the rule in AMB-21100.
  - 3. A user who fades every layer to nothing hears silence and the app never ends the scene, on the rule in AMB-11103.
  - 4. The app never shows the layer as removed from the scene.
  - 5. A scene whose layer is silent uses no more of the phone's own work than one with it playing, on the rule in AMB-12800.
  - 6. The app never keeps a silent layer's own place in the saved scene, on the rule in AMB-22604.
  - 7. A user who raises a silent layer hears it from where the loop is now, not from its start.
- **Data:** the playing scene's own layer volumes.
- **API and events:** none.
- **UI:** the app; states: layer silent.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the layer's gain.
- **Dependencies:** AMB-22600.
- **Acceptance:**
  - [ ] Silent layer stays.
  - [ ] Can be raised.
  - [ ] Scene does not end.
  - [ ] Loop continues.
  - [ ] Saved scene untouched.
- **Test plan:** unit (gain at zero), manual script (fade a layer to nothing and back).
- **Sources:** our design.
- **Baseline:** no rule covers a layer faded to nothing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22603 A fade the app does by itself

- **Parent / sub-features:** child of AMB-22600, children AMB-22603.1 (the fade), AMB-22603.2 (the user), AMB-22603.3 (limits)
- **What it does:** Keeps the app's own fades at a scene's start and end apart from the user's hand, and never lets one overwrite the other.
- **Rules and edge cases:**
  - 1. A scene that starts with a fade in does so over its own length and the app never treats it as the user's own fade, on the rule in AMB-10600.
  - 2. The app never lets the user's hand fade while its own fade in runs, on the rule in AMB-22600.
  - 3. A user who fades a layer during a fade out keeps their own value until the scene ends.
  - 4. The app never makes a fade longer than the scene, on the rule in AMB-19903.
  - 5. A scene that ends with a fade out leaves silence and the app never cuts the sound, on the rule in AMB-11104.
  - 6. The app never shows the app's own fade as a control the user can move.
  - 7. A user who ends a scene by hand hears the app's own fade out, on the rule in AMB-19702.
- **Data:** the playing scene's own layer volumes.
- **API and events:** none.
- **UI:** the app; states: fade in, fade out.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the layer's gain; `packages/core/src/focus-soundscape.ts` for the scene's own fades.
- **Dependencies:** AMB-22600.
- **Acceptance:**
  - [ ] Fade in over its length.
  - [ ] Hand fade blocked during it.
  - [ ] Fade out to silence.
  - [ ] Not a user control.
  - [ ] Hand end fades out.
- **Test plan:** unit (app fade and hand fade kept apart), manual script (fade a layer during a scene's fade in).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds a scene's own fades at commit 37105ab and no rule covers them against a hand fade.
- **Arabic and RTL:** Direction independent.

### AMB-22604 What a hand fade never changes

- **Parent / sub-features:** child of AMB-22600, children AMB-22604.1 (the limits), AMB-22604.2 (the user), AMB-22604.3 (limits)
- **What it does:** Keeps a hand fade something the user does while they listen, and never a change to the scene they saved or to their own history.
- **Rules and edge cases:**
  - 1. A hand fade never changes the scene's own saved layer volumes, on the rule in AMB-10700.
  - 2. A hand fade never changes the scene's own name or its own layers, on the rule in AMB-21000.
  - 3. A hand fade never changes the user's own listening history, on the rule in AMB-11100.
  - 4. A hand fade never changes the user's own timer, on the rule in AMB-19700.
  - 5. A hand fade never reaches another user's own copy of the scene, on the rule in AMB-15603.
  - 6. A hand fade never changes what a scene sounds like when the user plays it again, on the rule in AMB-22601.
  - 7. A hand fade never changes the scene's own length, on the rule in AMB-19900.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any fade.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the layer's gain.
- **Dependencies:** AMB-22600.
- **Acceptance:**
  - [ ] Saved volumes untouched.
  - [ ] Scene untouched.
  - [ ] History untouched.
  - [ ] Timer untouched.
  - [ ] Others untouched.
- **Test plan:** unit (nothing stored), manual script (fade a layer and play the scene again).
- **Sources:** our design.
- **Baseline:** no rule covers what a hand fade never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
