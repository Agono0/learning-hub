# 08.195 Ambient focus: a scene whose layers drift apart

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's layers are described in `packages/core/src/focus-soundscape.ts` and mixed through `apps/web/src/lib/audio-graph.ts`. The volume rules are AMB-9600.

### AMB-19500 A scene whose layers drift apart

- **Parent / sub-features:** child of AMB-9600, children AMB-19500.1 (the drift), AMB-19500.2 (the listener), AMB-19500.3 (limits)
- **What it does:** Keeps the layers of one scene on a shared clock while it plays, so two loops that started together stay together over a long session.
- **Rules and edge cases:**
  - 1. Every layer of a scene starts from the session's own clock and the app never lets a layer start from the moment its file finished loading.
  - 2. A layer whose file loads late joins at the point the scene's clock has reached and the app never restarts the other layers to match it.
  - 3. The app never lets two layers drift more than a short fixed gap apart, and it corrects by moving the layer that is behind.
  - 4. The correction is never audible as a jump, and the app never restarts a layer to correct it.
  - 5. A device that cannot keep the layers together plays the scene with the layers it can hold and the app never stops the session.
  - 6. The app keeps the drift correction inside the session and never writes it to the session's record.
  - 7. A session paused and resumed keeps the layers' own places, on the rule in AMB-19503.
- **Data:** none kept.
- **API and events:** none.
- **UI:** none; the scene plays.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layer list; `apps/web/src/lib/audio-graph.ts` for the mixing.
- **Dependencies:** AMB-9600.
- **Acceptance:**
  - [ ] One clock.
  - [ ] Late layer joins.
  - [ ] Gap bounded.
  - [ ] No audible jump.
  - [ ] Nothing recorded.
- **Test plan:** unit (layer start time from the session clock), manual script (play a two-layer scene for an hour and listen for the seam).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` mixes scene layers at commit 37105ab and no rule covers drift between them.
- **Arabic and RTL:** Direction independent.

### AMB-19501 A scene whose layers start at different moments

- **Parent / sub-features:** child of AMB-19500, children AMB-19501.1 (the start), AMB-19501.2 (the listener), AMB-19501.3 (limits)
- **What it does:** Gives a scene a single starting moment for all its layers, including layers the user turns on after the session began.
- **Rules and edge cases:**
  - 1. A layer the user turns on mid session starts at the scene's own clock, not at zero, and the app never plays it from its first second.
  - 2. A layer turned off and on again rejoins where the scene has reached, on the rule in AMB-19500.
  - 3. The app fades a layer in over a short fixed time when the user turns it on and never cuts it in.
  - 4. The scene's own start moment is the moment the session started, and the app never resets it when the user changes the scene.
  - 5. A layer that starts silent still starts on the scene's clock, so turning its volume up later does not move it.
  - 6. The app never starts a layer before the session's own start, even when the file is ready earlier.
  - 7. A session started from a habit starts its layers the same way and the app never gives that session a different clock.
- **Data:** none kept.
- **API and events:** none.
- **UI:** the layer controls; states: on, off, joining.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layer list.
- **Dependencies:** AMB-19500.
- **Acceptance:**
  - [ ] Mid session start joins.
  - [ ] Rejoin at the clock.
  - [ ] Faded in.
  - [ ] Start not reset.
  - [ ] Nothing before the start.
- **Test plan:** unit (layer start position), manual script (turn a layer on ten minutes into a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a layer turned on mid session at commit 37105ab; the layer list is in `packages/core/src/focus-soundscape.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-19502 A scene mixed on a device that cannot keep up

- **Parent / sub-features:** child of AMB-19500, children AMB-19502.1 (the device), AMB-19502.2 (the listener), AMB-19502.3 (limits)
- **What it does:** Keeps a scene's layers together when the device cannot mix all of them in time, by dropping work rather than by letting the layers slide.
- **Rules and edge cases:**
  - 1. A device that runs out of mixing room plays fewer layers and the app never lets the ones it plays drift apart.
  - 2. The app drops the layer the user is least likely to miss first, on the rule in AMB-9600.
  - 3. A dropped layer comes back when the device has room and rejoins on the scene's clock, on the rule in AMB-19501.
  - 4. The app never tells the listener which layer was dropped, and never shows a message about the device.
  - 5. A session keeps running at the volume the user set and the app never lowers it to save work, on the rule in AMB-17800.
  - 6. The app never records a session as shorter because a layer was dropped.
  - 7. A device that cannot play even one layer stops the session and says so in one line.
- **Data:** none kept.
- **API and events:** none.
- **UI:** none; the scene plays.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the mixing; `packages/core/src/focus-soundscape.ts` for the layer order.
- **Dependencies:** AMB-19500, AMB-9600.
- **Acceptance:**
  - [ ] Fewer layers.
  - [ ] No drift.
  - [ ] Layer returns.
  - [ ] No message.
  - [ ] Volume kept.
- **Test plan:** unit (layer drop order), manual script (play a scene with many layers on a throttled device).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` mixes layers at commit 37105ab and no rule covers a device that cannot mix them in time.
- **Arabic and RTL:** Direction independent.

### AMB-19503 The seam where a layer's loop restarts

- **Parent / sub-features:** child of AMB-19500, children AMB-19503.1 (the loop), AMB-19503.2 (the listener), AMB-19503.3 (limits)
- **What it does:** Hides the seam where a layer's file ends and starts again, and keeps that seam off the scene's own clock.
- **Rules and edge cases:**
  - 1. A layer that loops restarts at its own file's length and the app never restarts it at the scene's length.
  - 2. The app overlaps the end and the start of a loop for a short fixed time and never leaves a silent gap between them.
  - 3. The overlap never changes the layer's own volume, on the rule in AMB-9600.
  - 4. Two layers with different file lengths keep their own seams and the app never forces them to share one.
  - 5. A layer the user is hearing for the first time still loops the same way.
  - 6. The app never records a loop restart as a break in the session.
  - 7. A layer whose file is shorter than the overlap plays once and stops, and the app never repeats it back to back.
- **Data:** each layer's file length.
- **API and events:** none.
- **UI:** none; the scene plays.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the loop; `packages/core/src/focus-soundscape.ts` for the layer lengths.
- **Dependencies:** AMB-19500.
- **Acceptance:**
  - [ ] Own length.
  - [ ] Overlapped.
  - [ ] Volume kept.
  - [ ] Seams apart.
  - [ ] Short layer stops.
- **Test plan:** unit (loop point), manual script (listen to a single layer across two loops).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the loop playback at commit 37105ab and no rule covers the seam.
- **Arabic and RTL:** Direction independent.

### AMB-19504 A scene the user builds from two sounds

- **Parent / sub-features:** child of AMB-19500, children AMB-19504.1 (the build), AMB-19504.2 (the session), AMB-19504.3 (limits)
- **What it does:** Lets the user put two sounds together into a scene and keeps them together for as long as the scene is used.
- **Rules and edge cases:**
  - 1. The user adds a second sound and the app starts it on the scene's clock from then on, on the rule in AMB-19501.
  - 2. The app keeps the two sounds in the order the user added them and never reorders them by file size.
  - 3. A scene of two sounds plays the same way in every session and the app never changes the mix between sessions.
  - 4. The app never mixes a sound the user did not add, on the rule in AMB-13300.
  - 5. A sound the user removes from the scene stops at the next session and the app never cuts it out of a session already playing.
  - 6. The app keeps each sound's own volume, on the rule in AMB-9600.
  - 7. A scene built from two sounds can be taken out of the library and the app keeps nothing behind, on the rule in AMB-5800.
- **Data:** the scene's own list of sounds.
- **API and events:** none.
- **UI:** the scene builder; states: one sound, two sounds.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's sound list.
- **Dependencies:** AMB-19500, AMB-9600.
- **Acceptance:**
  - [ ] Second sound joins.
  - [ ] Order kept.
  - [ ] Same every session.
  - [ ] Own volumes.
  - [ ] Nothing left behind.
- **Test plan:** unit (scene sound list), manual script (build a two-sound scene and run two sessions).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds the scene's sounds at commit 37105ab and no rule covers a scene the user builds.
- **Arabic and RTL:** Direction independent.
