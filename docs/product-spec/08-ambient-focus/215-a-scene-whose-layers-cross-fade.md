# 08.215 Ambient focus: a scene whose layers cross fade

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that fades in is AMB-21000, a layer's own start moment is AMB-19501, and a scene's layers live in `packages/core/src/focus-soundscape.ts`.

### AMB-21500 A scene whose layers cross fade

- **Parent / sub-features:** child of AMB-21000, children AMB-21500.1 (the fade), AMB-21500.2 (the listener), AMB-21500.3 (limits)
- **What it does:** Brings one layer in as another goes out so the scene keeps its own body of sound, and never lets the two overlap at full volume.
- **Rules and edge cases:**
  - 1. A layer that goes out is down to silence by the time the next one is at its own volume and the app never plays both at full.
  - 2. The cross fade keeps the scene's own overall loudness and the app never lets the sound dip to nothing between the two.
  - 3. The app never changes either layer's own volume setting through the cross fade.
  - 4. A cross fade between two layers of the same sound plays one copy and the app never plays two, on the rule in AMB-19504.
  - 5. The app never cross fades a layer the listener muted, on the rule in AMB-20600.
  - 6. The app never counts the cross fade as the scene starting again, on the rule in AMB-19700.
  - 7. A cross fade the listener stops by changing scene ends on the new scene and the app never finishes the old one, on the rule in AMB-21001.
- **Data:** the scene's own layer settings.
- **API and events:** none.
- **UI:** the scene; states: one layer, the next.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layers; `apps/web/src/lib/audio-engine.ts` for the ramps.
- **Dependencies:** AMB-21000.
- **Acceptance:**
  - [ ] No overlap at full volume.
  - [ ] No dip.
  - [ ] Settings untouched.
  - [ ] One copy of a shared sound.
  - [ ] Same session.
- **Test plan:** unit (two ramps crossed), manual script (listen to a scene whose layers cross fade).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the layer ramps at commit 37105ab and no rule covers a cross fade.
- **Arabic and RTL:** Direction independent.

### AMB-21501 A cross fade the listener does not hear

- **Parent / sub-features:** child of AMB-21500, children AMB-21501.1 (the seam), AMB-21501.2 (the listener), AMB-21501.3 (limits)
- **What it does:** Hides the moment two layers cross, and never lets a listener hear a hole or a step in the scene.
- **Rules and edge cases:**
  - 1. The moment the two layers cross is not audible and the app never lets the sound jump at it.
  - 2. The app never restarts the layer coming in from its own first moment, on the rule in AMB-19503.
  - 3. A cross fade on a device that stumbles keeps the same shape and the app never turns the stumble into a hole, on the rule in AMB-20002.
  - 4. The app never shows the listener a sign that a layer changed.
  - 5. The app never changes the scene's own record through the cross fade, on the rule in AMB-19704.
  - 6. A listener who moves the app's volume during a cross fade hears the change and the app never applies it after the fact, on the rule in AMB-21204.
  - 7. The app never plays a cross fade on a device with one speaker differently, on the rule in AMB-17300.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene; states: crossing.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the ramps; `packages/core/src/focus-soundscape.ts` for the layers.
- **Dependencies:** AMB-21500.
- **Acceptance:**
  - [ ] No jump.
  - [ ] Layer not restarted.
  - [ ] No hole on a slow device.
  - [ ] No sign shown.
  - [ ] Volume change applied.
- **Test plan:** unit (seam shape), manual script (listen through a cross fade several times).
- **Sources:** our design.
- **Baseline:** no rule covers the seam of a cross fade at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21502 A cross fade with three layers

- **Parent / sub-features:** child of AMB-21500, children AMB-21502.1 (the layers), AMB-21502.2 (the listener), AMB-21502.3 (limits)
- **What it does:** Keeps three layers from piling up at a cross fade, and never lets the scene get louder than the listener set.
- **Rules and edge cases:**
  - 1. Three layers that cross one after another keep the scene's own loudness throughout and the app never lets them add up.
  - 2. The app never brings two layers in at once when the scene asks for one after another.
  - 3. A layer that comes back later starts from its own volume and the app never keeps a level from its last fade, on the rule in AMB-19501.
  - 4. The app never drops a layer the listener raised to keep the loudness down, on the rule in AMB-21201.
  - 5. A scene with three layers and one muted keeps the loudness of the two that play, on the rule in AMB-20602.
  - 6. The app never counts a layer that has faded out in the scene's own count of layers.
  - 7. A listener who ends the session during a cross fade hears it end once, on the rule in AMB-21002.
- **Data:** the scene's own layer settings.
- **API and events:** none.
- **UI:** the scene; states: three layers crossing.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layers; `apps/web/src/lib/audio-engine.ts` for the ramps.
- **Dependencies:** AMB-21500.
- **Acceptance:**
  - [ ] Loudness steady.
  - [ ] One at a time.
  - [ ] Own volume on return.
  - [ ] Nothing dropped.
  - [ ] Ends once.
- **Test plan:** unit (three ramps), manual script (play a three layer scene through a full cycle).
- **Sources:** our design.
- **Baseline:** no rule covers a cross fade across three layers at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21503 A cross fade the user sets in the scene

- **Parent / sub-features:** child of AMB-21500, children AMB-21503.1 (the setting), AMB-21503.2 (the listener), AMB-21503.3 (limits)
- **What it does:** Lets a user decide how long two layers take to cross, and never makes that setting a thing a listener has to find.
- **Rules and edge cases:**
  - 1. A scene's own cross fade length belongs to the scene and the app never applies it to another scene, on the rule in AMB-20900.
  - 2. The app never shows the setting to a listener who does not make scenes.
  - 3. A length the user sets shorter than a layer's own sound keeps the cross whole, on the rule in AMB-21004.
  - 4. The app never lets a cross fade run past the layer that follows it.
  - 5. The app never changes a layer's own start moment through the setting, on the rule in AMB-19501.
  - 6. A scene the user shares keeps its own cross fade length for the people who hear it, on the rule in AMB-16700.
  - 7. The app never stores the length anywhere but the scene's own settings.
- **Data:** the scene's own cross fade length.
- **API and events:** none.
- **UI:** the scene's settings; states: default length, set length.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the setting; `apps/web/src/lib/audio-engine.ts` for the ramp.
- **Dependencies:** AMB-21500.
- **Acceptance:**
  - [ ] Per scene.
  - [ ] Not shown to listeners.
  - [ ] Short length handled.
  - [ ] Never past the next layer.
  - [ ] Shared scene keeps it.
- **Test plan:** unit (length stored), manual script (set a short cross fade and play the scene).
- **Sources:** our design.
- **Baseline:** no rule covers a cross fade length set in a scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21504 What a cross fade never changes

- **Parent / sub-features:** child of AMB-21500, children AMB-21504.1 (the limits), AMB-21504.2 (the listener), AMB-21504.3 (limits)
- **What it does:** Keeps a cross fade a way of moving between layers, and never a change to the scene's own content or its record.
- **Rules and edge cases:**
  - 1. A cross fade never changes a layer's own volume, its own start moment, or its own place in the scene, on the rule in AMB-19501.
  - 2. A cross fade never changes the scene's own name or its place in the listener's list, on the rule in AMB-13300.
  - 3. A cross fade never appears in a session's own record as a separate event, on the rule in AMB-19704.
  - 4. A cross fade never changes what a scene the user shares sounds like for others, on the rule in AMB-16700.
  - 5. A cross fade never changes the app's own chime, on the rule in AMB-11104.
  - 6. A cross fade never changes the scene's own download, on the rule in AMB-20201.
  - 7. A cross fade never survives into a scene the listener starts next.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene; states: any cross fade.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene; `apps/web/src/lib/audio-engine.ts` for the ramps.
- **Dependencies:** AMB-21500.
- **Acceptance:**
  - [ ] Layer settings kept.
  - [ ] Scene name and place kept.
  - [ ] Record clean.
  - [ ] Sharing unchanged.
  - [ ] Chime unchanged.
- **Test plan:** unit (no settings changed by a cross fade), manual script (play a scene and read its settings after).
- **Sources:** our design.
- **Baseline:** no rule covers what a cross fade never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
