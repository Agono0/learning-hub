# 08.216 Ambient focus: a scene the user hears on a laptop speaker

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A device with no speaker is AMB-17300, a device whose speaker is louder than the setting suggests is AMB-20002, and the app's own volume is AMB-21200.

### AMB-21600 A scene the user hears on a laptop's own speaker

- **Parent / sub-features:** child of AMB-17300, children AMB-21600.1 (the sound), AMB-21600.2 (the listener), AMB-21600.3 (limits)
- **What it does:** Plays a scene through a laptop's own speaker at the volume the listener set, and never assumes a headset.
- **Rules and edge cases:**
  - 1. A scene plays through the laptop's own speaker and the app never keeps it waiting for a headset that is not there.
  - 2. The app never raises the app's own volume because a laptop speaker is quiet, on the rule in AMB-21200.
  - 3. The app never changes the scene's own volume when the output changes.
  - 4. A listener who plugs a headset in mid scene hears the scene there and the app never starts it again, on the rule in AMB-12300.
  - 5. The app never shows the listener a second volume control for the laptop.
  - 6. The app never sends anything about the scene to the laptop beyond the sound.
  - 7. A scene with a quiet layer stays quiet on a laptop and the app never swaps in a louder sound.
- **Data:** the listener's own volume for the app.
- **API and events:** none.
- **UI:** the session screen; states: speaker, headset.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the output; `apps/web/src/lib/audio-graph.ts` for the gain.
- **Dependencies:** AMB-17300.
- **Acceptance:**
  - [ ] Plays on the speaker.
  - [ ] Volume not raised.
  - [ ] Scene setting kept.
  - [ ] Headset mid scene works.
  - [ ] Nothing sent.
- **Test plan:** unit (output chosen), manual script (play a scene on a laptop with no headset).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the output at commit 37105ab and no rule covers a laptop's own speaker.
- **Arabic and RTL:** Direction independent.

### AMB-21601 A laptop that goes quiet when it is closed

- **Parent / sub-features:** child of AMB-21600, children AMB-21601.1 (the lid), AMB-21601.2 (the listener), AMB-21601.3 (limits)
- **What it does:** Keeps a session's own clock running when a laptop's lid closes, and never counts the quiet as a pause.
- **Rules and edge cases:**
  - 1. A laptop whose lid closes stops the sound and the app never ends the session.
  - 2. The session's own clock keeps running and the app never counts the quiet as a pause, on the rule in AMB-19704.
  - 3. A session whose length runs out while the lid is closed ends as it would have, on the rule in AMB-19701.
  - 4. The app never plays the scene again from its own first moment when the lid opens, on the rule in AMB-19501.
  - 5. The app never shows the listener a line about the quiet after the lid opens.
  - 6. A listener who closes the lid on purpose ends the session if they pressed end first, and the app never keeps it running.
  - 7. The app never counts the quiet as time the scene played, on the rule in AMB-20703.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: lid open, lid closed.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the output; `packages/core/src/focus-timer.ts` for the clock.
- **Dependencies:** AMB-21600.
- **Acceptance:**
  - [ ] Session kept.
  - [ ] Clock runs.
  - [ ] Ends on time.
  - [ ] No restart.
  - [ ] No line shown.
- **Test plan:** unit (output lost), manual script (close a laptop mid session and open it).
- **Sources:** our design.
- **Baseline:** no rule covers a closed laptop at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21602 A scene on a laptop the listener hears the fan of

- **Parent / sub-features:** child of AMB-21600, children AMB-21602.1 (the noise), AMB-21602.2 (the listener), AMB-21602.3 (limits)
- **What it does:** Keeps a scene usable over a laptop's own fan without the app turning itself up, and never hides a layer the listener needs.
- **Rules and edge cases:**
  - 1. The app never raises the scene's own volume to cover a fan, on the rule in AMB-21302.
  - 2. The app never measures the fan and never changes the sound on its own.
  - 3. A layer the listener raised on a laptop keeps that raise for the laptop and the app never applies it on a phone, on the rule in AMB-21203.
  - 4. The app never removes a layer the listener cannot hear over the fan.
  - 5. The app never shows the listener a suggestion to turn the volume up.
  - 6. A scene with one quiet layer stays quiet and the app never swaps in a louder sound.
  - 7. The app never counts a fan as a reason to change a scene's own settings.
- **Data:** the listener's own volume for the app.
- **API and events:** none.
- **UI:** the session screen; states: any volume.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the gain; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-21600.
- **Acceptance:**
  - [ ] Nothing raised.
  - [ ] No measuring.
  - [ ] Volume kept per device.
  - [ ] Layers kept.
  - [ ] No suggestion.
- **Test plan:** unit (gain untouched), manual script (play a quiet scene while a laptop fan runs).
- **Sources:** our design.
- **Baseline:** no rule covers a laptop's fan at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21603 A session started on a laptop and heard on a phone

- **Parent / sub-features:** child of AMB-21600, children AMB-21603.1 (the move), AMB-21603.2 (the listener), AMB-21603.3 (limits)
- **What it does:** Keeps a session's own clock when a listener moves from a laptop to a phone, and never starts the scene again on the way.
- **Rules and edge cases:**
  - 1. A session that starts on a laptop keeps its own clock on the phone, on the rule in AMB-19700.
  - 2. The app never plays the scene on both devices at once after the move.
  - 3. The app never counts the move as a second session, on the rule in AMB-14401.
  - 4. The scene the session began with stays the scene it plays, on the rule in AMB-21001.
  - 5. The app never carries the laptop's own volume to the phone, on the rule in AMB-11304.
  - 6. A session the listener ends on the phone is recorded once, on the rule in AMB-19802.
  - 7. The app never shows the listener the session's own length differently on the phone.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: laptop, phone.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the clock; `apps/web/src/lib/audio-engine.ts` for the output.
- **Dependencies:** AMB-21600.
- **Acceptance:**
  - [ ] Clock kept.
  - [ ] One device plays.
  - [ ] One session.
  - [ ] Scene kept.
  - [ ] Recorded once.
- **Test plan:** unit (clock across devices), manual script (start a session on a laptop and open the phone).
- **Sources:** our design.
- **Baseline:** no rule covers a session that moves from a laptop to a phone at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21604 What a laptop never changes

- **Parent / sub-features:** child of AMB-21600, children AMB-21604.1 (the limits), AMB-21604.2 (the listener), AMB-21604.3 (limits)
- **What it does:** Keeps a laptop a device the sound comes out of, and never a reason to change a scene, a setting, or a record.
- **Rules and edge cases:**
  - 1. A laptop never changes a scene's own settings, its own name, or its place in the listener's list, on the rule in AMB-13300.
  - 2. A laptop never changes what a session's own record holds, on the rule in AMB-19704.
  - 3. A laptop never makes the app start a session on its own, on the rule in AMB-10700.
  - 4. A laptop never changes the app's own volume for the listener's next session on a phone, on the rule in AMB-21203.
  - 5. A laptop never makes a chime sound different from the one the listener knows, on the rule in AMB-11104.
  - 6. A laptop never changes a scene the listener shares, on the rule in AMB-16700.
  - 7. A laptop never leaves a scene playing after the lid closes, on the rule in AMB-21601.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any laptop.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the output; `packages/core/src/focus-soundscape.ts` for the scenes.
- **Dependencies:** AMB-21600.
- **Acceptance:**
  - [ ] Scenes untouched.
  - [ ] Record untouched.
  - [ ] Nothing starts alone.
  - [ ] Volume not carried.
  - [ ] Nothing left playing.
- **Test plan:** unit (no settings changed), manual script (compare a scene on a laptop and a phone).
- **Sources:** our design.
- **Baseline:** no rule covers what a laptop never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
