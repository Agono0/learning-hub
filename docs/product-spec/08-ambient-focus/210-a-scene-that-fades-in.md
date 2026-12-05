# 08.210 Ambient focus: a scene that fades in

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's layers are described in `packages/core/src/focus-soundscape.ts`, the engine is `apps/web/src/lib/audio-engine.ts`, and a layer's own start moment is AMB-19501.

### AMB-21000 A scene that fades in

- **Parent / sub-features:** child of AMB-19501, children AMB-21000.1 (the fade), AMB-21000.2 (the listener), AMB-21000.3 (limits)
- **What it does:** Brings a scene up from silence over a short time so a session does not begin with a jolt.
- **Rules and edge cases:**
  - 1. A scene that fades in starts at silence and the app never starts it at its own volume.
  - 2. The fade moves every layer up together and the app never brings one layer in ahead of the others, on the rule in AMB-19501.
  - 3. The app never changes a layer's own volume setting while it fades and never writes the fade into the scene.
  - 4. A fade the listener stops by turning the scene off leaves the app silent at once.
  - 5. The app never fades in a scene the listener starts again within the same minute, on the rule in AMB-21001.
  - 6. The app never counts the fade as part of the session's own length, on the rule in AMB-19700.
  - 7. A scene whose own volume is nothing fades in to nothing and the app never raises it.
- **Data:** the scene's own fade setting.
- **API and events:** none.
- **UI:** the scene; states: silent, faded in.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the fade setting; `apps/web/src/lib/audio-engine.ts` for the ramp.
- **Dependencies:** AMB-19501.
- **Acceptance:**
  - [ ] Starts at silence.
  - [ ] Layers together.
  - [ ] Settings untouched.
  - [ ] Stop is immediate.
  - [ ] Nothing written.
- **Test plan:** unit (ramp applied to every layer), manual script (start a scene and listen to its first seconds).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the ramp at commit 37105ab and no rule covers a scene fading in.
- **Arabic and RTL:** Direction independent.

### AMB-21001 A fade that meets a scene already playing

- **Parent / sub-features:** child of AMB-21000, children AMB-21001.1 (the meeting), AMB-21001.2 (the listener), AMB-21001.3 (limits)
- **What it does:** Keeps one scene audible when the listener switches to another, and never lets the two play at full volume on top of each other.
- **Rules and edge cases:**
  - 1. A switch from one scene to another brings the new one up as the old one goes down and the app never plays both at full volume.
  - 2. The app never leaves the old scene playing under the new one after the switch.
  - 3. The app never counts the switch as a new session, on the rule in AMB-19700.
  - 4. The app never restarts a layer the two scenes share and never plays it twice.
  - 5. A switch the listener makes twice in a few seconds ends on the scene they picked last and the app never leaves the first one playing.
  - 6. The app never changes either scene's own settings through a switch, on the rule in AMB-20900.
  - 7. The app never shows the switch as a pause in the session's own record, on the rule in AMB-19704.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list; states: switching, switched.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the switch; `packages/core/src/focus-soundscape.ts` for the scenes.
- **Dependencies:** AMB-21000.
- **Acceptance:**
  - [ ] No overlap at full volume.
  - [ ] Old scene stops.
  - [ ] Same session.
  - [ ] Shared layer played once.
  - [ ] Last pick wins.
- **Test plan:** unit (switch between two scenes), manual script (switch scenes mid session and listen).
- **Sources:** our design.
- **Baseline:** no rule covers a fade meeting a playing scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21002 A fade out at the end of a session

- **Parent / sub-features:** child of AMB-21000, children AMB-21002.1 (the end), AMB-21002.2 (the listener), AMB-21002.3 (limits)
- **What it does:** Brings a scene down to silence when a session ends, and never cuts the sound off in the middle of a loop.
- **Rules and edge cases:**
  - 1. A session that ends brings its scene down over the same short time and the app never stops it dead.
  - 2. The app never fades out before the session's own end, on the rule in AMB-19700.
  - 3. The app never fades out under the end chime and never lets the chime start the scene again, on the rule in AMB-11100.
  - 4. A listener who ends the session early hears the same fade.
  - 5. The app never leaves a layer audible after the fade and never leaves a loop restarting into silence, on the rule in AMB-19503.
  - 6. The app never counts the fade as the session running longer.
  - 7. A scene the listener turns off by closing the app stops at once and the app never fades there.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene; states: playing, fading out, silent.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the ramp down; `packages/core/src/focus-timer.ts` for the session's end.
- **Dependencies:** AMB-21000.
- **Acceptance:**
  - [ ] Fades out.
  - [ ] Starts at the end.
  - [ ] Chime separate.
  - [ ] Silence after.
  - [ ] Length unchanged.
- **Test plan:** unit (ramp down at the end), manual script (let a short session end and listen).
- **Sources:** our design.
- **Baseline:** no rule covers a fade out at a session's end at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21003 A fade on a scene with one layer

- **Parent / sub-features:** child of AMB-21000, children AMB-21003.1 (the layer), AMB-21003.2 (the listener), AMB-21003.3 (limits)
- **What it does:** Keeps a one layer scene's own loop smooth through a fade, and never lets the fade restart the layer.
- **Rules and edge cases:**
  - 1. A scene with one layer fades in without the layer starting twice and the app never plays the layer's first moment twice.
  - 2. The app never restarts the layer's loop at the end of the fade.
  - 3. A one layer scene whose sound is shorter than the fade still fades once, on the rule in AMB-19504.
  - 4. The app never stretches the layer's own sound to cover the fade.
  - 5. The app never leaves the layer at a volume below its own setting after the fade.
  - 6. A one layer scene the listener mutes during the fade stays silent, on the rule in AMB-20600.
  - 7. The app never treats a one layer scene's fade differently from a scene with many.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene; states: fading in, playing.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the ramp; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-21000.
- **Acceptance:**
  - [ ] Layer starts once.
  - [ ] Loop not restarted.
  - [ ] Short sound handled.
  - [ ] Volume restored.
  - [ ] Mute respected.
- **Test plan:** unit (one layer ramp), manual script (start a one layer scene with a short sound).
- **Sources:** our design.
- **Baseline:** no rule covers a fade on a one layer scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21004 The length of a fade

- **Parent / sub-features:** child of AMB-21000, children AMB-21004.1 (the length), AMB-21004.2 (the listener), AMB-21004.3 (limits)
- **What it does:** Keeps a fade short enough that a session does not feel late, and never makes a listener wait for the sound they asked for.
- **Rules and edge cases:**
  - 1. A fade takes a few seconds and the app never makes it a setting the listener has to find.
  - 2. The app never fades a scene in for longer than a session's shortest length.
  - 3. The app never shows the fade's own length in the session's record, on the rule in AMB-19704.
  - 4. The app never changes a fade's length because the device is slow and keeps the same audible shape, on the rule in AMB-20002.
  - 5. A listener who raises the volume during a fade hears the raise and the app never takes it as a reason to fade longer.
  - 6. The app never fades a scene in at a different length on a device with a speaker and one with a headset, on the rule in AMB-12300.
  - 7. The app never applies the fade's length to a chime, on the rule in AMB-11104.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene; states: fading.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the ramp; `packages/core/src/focus-timer.ts` for the session's shortest length.
- **Dependencies:** AMB-21000.
- **Acceptance:**
  - [ ] Short fade.
  - [ ] Never longer than the shortest session.
  - [ ] Volume raise heard.
  - [ ] Same on any device.
  - [ ] Chime unaffected.
- **Test plan:** unit (fade length), manual script (start a scene and raise the volume during the fade).
- **Sources:** our design.
- **Baseline:** no rule covers the length of a fade at commit 37105ab.
- **Arabic and RTL:** Direction independent.
