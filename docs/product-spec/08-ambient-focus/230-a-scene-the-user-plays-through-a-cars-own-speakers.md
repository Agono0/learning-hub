# 08.230 Ambient focus: a scene the user plays through a car's own speakers

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene on another device is AMB-11802, a device with two outputs is AMB-203, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-23000 A scene the user plays through a car's own speakers

- **Parent / sub-features:** child of AMB-11802, children AMB-23000.1 (the car), AMB-23000.2 (the user), AMB-23000.3 (limits)
- **What it does:** Lets a user play a scene through a car's own speakers, and never keeps it playing on the phone's own speaker at the same time.
- **Rules and edge cases:**
  - 1. A scene sent to a car plays there and the phone's own sound stops, on the rule in AMB-11802.
  - 2. The app never plays a scene on two outputs at once, on the rule in AMB-203.
  - 3. A scene in a car keeps its own layers and their own volumes, on the rule in AMB-10700.
  - 4. The app never raises a scene's own volume to be heard over the car's own noise, on the rule in AMB-9600.
  - 5. A user who turns the car's own volume down hears the scene quieter and the app never brings it back up, on the rule in AMB-23003.
  - 6. The app never shows the phone's own controls as if they moved the car's own sound, on the rule in AMB-22700.
  - 7. A scene the car cannot play stops and the app never plays a part of it, on the rule in AMB-23002.
- **Data:** the user's own scene and the device it plays on.
- **API and events:** none.
- **UI:** the app; states: playing in a car.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing device; `packages/db/src/repos/audio.ts` for the scene.
- **Dependencies:** AMB-11802.
- **Acceptance:**
  - [ ] Plays in the car.
  - [ ] Phone silent.
  - [ ] Layers kept.
  - [ ] Volume not raised.
  - [ ] Nothing partial.
- **Test plan:** unit (playing device recorded), manual script (play a scene through a car's own speakers).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the playing device at commit 37105ab and no rule covers a car's own speakers.
- **Arabic and RTL:** Direction independent.

### AMB-23001 A car that takes the phone's own sound away

- **Parent / sub-features:** child of AMB-23000, children AMB-23001.1 (the switch), AMB-23001.2 (the user), AMB-23001.3 (limits)
- **What it does:** Keeps a scene playing when a car takes the phone's own sound, and never lets the scene jump or restart in the switch.
- **Rules and edge cases:**
  - 1. A car that takes the phone's own sound keeps the scene playing without a restart, on the rule in AMB-23000.
  - 2. The app never plays a click or a jump at the switch, on the rule in AMB-11104.
  - 3. A user who unplugs the phone hears the scene come back on the phone's own speaker, on the rule in AMB-23000.
  - 4. The app never changes the scene's own place at the switch, on the rule in AMB-22601.
  - 5. A scene that was paused stays paused after the switch.
  - 6. The app never shows the user a line about the switch.
  - 7. A car that takes the sound while a timer runs keeps the timer's own end, on the rule in AMB-19700.
- **Data:** the user's own scene and the device it plays on.
- **API and events:** none.
- **UI:** the app; states: output switched.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing device.
- **Dependencies:** AMB-23000.
- **Acceptance:**
  - [ ] No restart.
  - [ ] No click.
  - [ ] Back on unplug.
  - [ ] Place kept.
  - [ ] Timer kept.
- **Test plan:** unit (switch of output), manual script (plug the phone into a car during a scene).
- **Sources:** our design.
- **Baseline:** no rule covers a car taking the phone's sound away at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23002 A scene the car cannot hold

- **Parent / sub-features:** child of AMB-23000, children AMB-23002.1 (the limit), AMB-23002.2 (the user), AMB-23002.3 (limits)
- **What it does:** Keeps a scene the car's own system cannot play from leaving the user in silence without a word.
- **Rules and edge cases:**
  - 1. A scene the car cannot play stops and the user hears the phone's own speaker again, on the rule in AMB-23000.
  - 2. The app never plays a part of the scene through the car.
  - 3. The app never converts a scene's own sound to fit the car, on the rule in AMB-19000.
  - 4. A user sees a plain line saying the car could not play it.
  - 5. The app never keeps the scene playing with no sound at all, on the rule in AMB-11103.
  - 6. A scene with more layers than the car can hold plays on the phone instead, on the rule in AMB-12800.
  - 7. The app never changes the scene's own saved layers for the car.
- **Data:** the user's own scene and the device it plays on.
- **API and events:** none.
- **UI:** the app; states: car cannot play it.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing device.
- **Dependencies:** AMB-23000.
- **Acceptance:**
  - [ ] Falls back to the phone.
  - [ ] Nothing partial.
  - [ ] No conversion.
  - [ ] Plain line.
  - [ ] Saved layers kept.
- **Test plan:** unit (unsupported output), manual script (play a heavy scene through a car).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the car cannot hold at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23003 A scene and the car's own volume

- **Parent / sub-features:** child of AMB-23000, children AMB-23003.1 (the volume), AMB-23003.2 (the user), AMB-23003.3 (limits)
- **What it does:** Lets the car's own volume control a scene, and never changes the scene's own saved volumes.
- **Rules and edge cases:**
  - 1. The car's own volume moves the scene up and down and the app never adds its own change on top, on the rule in AMB-23000.
  - 2. The app never changes the scene's own saved volumes through the car's control, on the rule in AMB-9600.
  - 3. A user who mutes through the car hears silence and the scene keeps playing, on the rule in AMB-22900.
  - 4. The app never brings a scene back up after the car muted it.
  - 5. A user who turns the car's volume to nothing and back hears the scene at its own volumes, on the rule in AMB-23000.
  - 6. The app never shows the phone's own volume control as the one that matters in a car.
  - 7. A car that reports its own volume to the phone still leaves the scene's own volumes alone.
- **Data:** the user's own scene and the car's own volume.
- **API and events:** none.
- **UI:** the app; states: car volume.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's own gain.
- **Dependencies:** AMB-23000.
- **Acceptance:**
  - [ ] Car volume works.
  - [ ] Saved volumes kept.
  - [ ] Mute keeps playing.
  - [ ] Nothing raised.
  - [ ] Phone control not shown as the one.
- **Test plan:** unit (volume path), manual script (change the car's volume during a scene).
- **Sources:** our design.
- **Baseline:** no rule covers the car's own volume at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-23004 What a car never changes

- **Parent / sub-features:** child of AMB-23000, children AMB-23004.1 (the limits), AMB-23004.2 (the user), AMB-23004.3 (limits)
- **What it does:** Keeps a car a place a scene plays, and never a change to the scene, the user's own history, or anyone else's listening.
- **Rules and edge cases:**
  - 1. A car never changes a scene's own layers or their own volumes, on the rule in AMB-10700.
  - 2. A car never changes the user's own saved scenes.
  - 3. A car never changes the user's own listening history beyond the time the scene played, on the rule in AMB-11100.
  - 4. A car never changes the user's own timer, on the rule in AMB-19700.
  - 5. A car never reaches another user, on the rule in AMB-13502.
  - 6. A car never changes what the scene sounds like on the phone, on the rule in AMB-23000.
  - 7. A car never changes the phone's own saved output choice for the next time, on the rule in AMB-203.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any car.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing device.
- **Dependencies:** AMB-23000.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Saved scenes untouched.
  - [ ] History honest.
  - [ ] Timer untouched.
  - [ ] Output choice not kept.
- **Test plan:** unit (nothing stored), manual script (play a scene in a car and read it on the phone).
- **Sources:** our design.
- **Baseline:** no rule covers what a car never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
