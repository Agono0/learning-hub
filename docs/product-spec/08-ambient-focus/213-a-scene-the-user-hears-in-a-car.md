# 08.213 Ambient focus: a scene the user hears in a car

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session that moves from a headset to a speaker is AMB-12300, a device with no speaker is AMB-17300, and the app's own volume is AMB-21200.

### AMB-21300 A scene the user hears in a car

- **Parent / sub-features:** child of AMB-12300, children AMB-21300.1 (the sound), AMB-21300.2 (the listener), AMB-21300.3 (limits)
- **What it does:** Keeps a scene audible in a car without asking the listener to set it up again, and never plays it louder than they chose.
- **Rules and edge cases:**
  - 1. A scene plays through the car's own output and the app never keeps it on the phone's speaker.
  - 2. The app never raises the app's own volume because the car's output is quieter, on the rule in AMB-21200.
  - 3. The app never changes the scene's own volume when the output changes.
  - 4. A listener who set the app's volume for a headset keeps that setting apart, on the rule in AMB-12303.
  - 5. The app never shows the listener a second control for the car's output.
  - 6. The app never counts the change of output as a new session, on the rule in AMB-19700.
  - 7. The app never sends the car anything about the scene beyond the sound.
- **Data:** the listener's own volume for the app.
- **API and events:** none.
- **UI:** the session screen; states: phone output, car output.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the output; `apps/web/src/lib/audio-graph.ts` for the app's gain.
- **Dependencies:** AMB-12300.
- **Acceptance:**
  - [ ] Plays through the car.
  - [ ] Volume not raised.
  - [ ] Scene setting kept.
  - [ ] No second control.
  - [ ] Same session.
- **Test plan:** unit (output switch), manual script (start a session and connect the phone to a car).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the output at commit 37105ab and no rule covers a scene heard in a car.
- **Arabic and RTL:** Direction independent.

### AMB-21301 A car that takes the sound over

- **Parent / sub-features:** child of AMB-21300, children AMB-21301.1 (the takeover), AMB-21301.2 (the listener), AMB-21301.3 (limits)
- **What it does:** Keeps a session running when the car's own system takes the sound, and never ends it or starts it again.
- **Rules and edge cases:**
  - 1. A car that takes the sound over leaves the session running and the app never ends it, on the rule in AMB-19702.
  - 2. The app never starts the scene again when the sound comes back and never plays two copies of it.
  - 3. The app never counts the gap as a pause, on the rule in AMB-19704.
  - 4. A session whose sound was taken for longer than its own length ends as it would have, on the rule in AMB-19701.
  - 5. The app never changes the scene's own place on its clock while the car holds the sound, on the rule in AMB-19501.
  - 6. The app never shows the listener a line about the takeover after it ends.
  - 7. The app never fades the scene in again when the sound returns, on the rule in AMB-21000.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: sound taken, sound back.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the output; `packages/core/src/focus-timer.ts` for the session's own clock.
- **Dependencies:** AMB-21300.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] No second copy.
  - [ ] Not a pause.
  - [ ] Ends on time.
  - [ ] No line shown.
- **Test plan:** unit (output taken mid session), manual script (take a call through the car during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a car taking the sound over at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21302 A scene and the car's own engine noise

- **Parent / sub-features:** child of AMB-21300, children AMB-21302.1 (the noise), AMB-21302.2 (the listener), AMB-21302.3 (limits)
- **What it does:** Keeps a quiet scene usable in a noisy car without the app turning itself up, and never hides a layer the listener needs.
- **Rules and edge cases:**
  - 1. The app never raises the scene's own volume to cover engine noise, on the rule in AMB-21201.
  - 2. The app never measures the noise and never changes the sound on its own.
  - 3. A layer the listener raised in a car keeps that raise for the car and the app never applies it at home, on the rule in AMB-21203.
  - 4. The app never removes a layer the listener cannot hear in the car.
  - 5. The app never shows the listener a suggestion to turn the volume up.
  - 6. A scene with one quiet layer stays quiet and the app never swaps in a louder sound.
  - 7. The app never counts a car's noise as a reason to change a scene's own settings.
- **Data:** the listener's own volume for the app.
- **API and events:** none.
- **UI:** the session screen; states: any volume.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the gain; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-21300.
- **Acceptance:**
  - [ ] Nothing raised automatically.
  - [ ] No measuring.
  - [ ] Volume kept per place.
  - [ ] Layers kept.
  - [ ] No suggestion.
- **Test plan:** unit (gain untouched), manual script (play a quiet scene in a moving car).
- **Sources:** our design.
- **Baseline:** no rule covers engine noise at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21303 A session started before the user gets in

- **Parent / sub-features:** child of AMB-21300, children AMB-21303.1 (the start), AMB-21303.2 (the listener), AMB-21303.3 (limits)
- **What it does:** Keeps a session the user started at home running as they get into the car, and never restarts its clock on the way.
- **Rules and edge cases:**
  - 1. A session that starts before the listener gets in keeps its own clock when the output changes, on the rule in AMB-19700.
  - 2. The app never starts the session again from the beginning.
  - 3. The app never counts the time in the car as a second session, on the rule in AMB-14403.
  - 4. The scene the session began with stays the scene it plays and the app never swaps to another, on the rule in AMB-21001.
  - 5. The app never shows the listener the session's own length differently in the car.
  - 6. A session the listener ends in the car is recorded as ended where it ended, on the rule in AMB-19802.
  - 7. The app never changes the session's own scene because the car's output cannot hold a layer.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: started at home, in the car.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's clock; `apps/web/src/lib/audio-engine.ts` for the output.
- **Dependencies:** AMB-21300.
- **Acceptance:**
  - [ ] Clock kept.
  - [ ] Not restarted.
  - [ ] One session.
  - [ ] Scene kept.
  - [ ] End recorded once.
- **Test plan:** unit (clock across an output change), manual script (start a session, then connect the car).
- **Sources:** our design.
- **Baseline:** no rule covers a session started before the car at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21304 What a car never changes

- **Parent / sub-features:** child of AMB-21300, children AMB-21304.1 (the scene), AMB-21304.2 (the listener), AMB-21304.3 (limits)
- **What it does:** Keeps a car a place the sound comes out of, and never a reason to change a scene, a setting, or a record.
- **Rules and edge cases:**
  - 1. A car never changes a scene's own settings, its own name, or its place in the listener's list, on the rule in AMB-13300.
  - 2. A car never changes what a session's own record holds, on the rule in AMB-19704.
  - 3. A car never makes the app start a session on its own, on the rule in AMB-10700.
  - 4. A car never changes a scene the listener shares with anyone, on the rule in AMB-16700.
  - 5. A car never changes the app's own volume for the listener's next session at home, on the rule in AMB-21203.
  - 6. A car never makes a chime sound different from the one the listener knows, on the rule in AMB-11104.
  - 7. A car never leaves a scene playing after the listener leaves it, on the rule in AMB-21301.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any car.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the output; `packages/core/src/focus-soundscape.ts` for the scenes.
- **Dependencies:** AMB-21300.
- **Acceptance:**
  - [ ] Scenes untouched.
  - [ ] Record untouched.
  - [ ] Nothing starts alone.
  - [ ] Shared scenes untouched.
  - [ ] Nothing left playing.
- **Test plan:** unit (no settings changed by an output switch), manual script (compare a scene at home and in a car).
- **Sources:** our design.
- **Baseline:** no rule covers what a car never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
