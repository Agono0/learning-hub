# 08.308 Ambient focus: a session in a parked car

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session on a train is AMB-29200, a session in a hotel room is AMB-28600, and the audio engine lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-30800 A session in a parked car

- **Parent / sub-features:** child of AMB-28600, children AMB-30800.1 (the cabin), AMB-30800.2 (the listener), AMB-30800.3 (limits)
- **What it does:** Plays a scene in a parked car at the volume the user set, and never takes over the car's own sound system.
- **Rules and edge cases:**
  - 1. A session plays in a parked car at the user's own volume, on the rule in AMB-28600.
  - 2. The app never takes over the car's own sound system, on the rule in AMB-30804.
  - 3. A user who plays a scene in a car sees one plain line about the phone's own speaker, on the rule in AMB-30800.
  - 4. The app never pairs with a car's own system without the user's own choice, on the rule in AMB-30800.
  - 5. A user who pairs by hand hears the scene through the car, on the rule in AMB-30802.
  - 6. The app never counts the car as a new output on its own, on the rule in AMB-30804.
  - 7. A user who ends the session sees the car's own sound back, on the rule in AMB-30800.
- **Data:** the session's own output and volume.
- **API and events:** none.
- **UI:** the player; states: in a car.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-28600.
- **Acceptance:**
  - [ ] Volume as set.
  - [ ] Car system untouched.
  - [ ] Line shown.
  - [ ] No pairing without a choice.
  - [ ] Car sound back at the end.
- **Test plan:** unit (car path), manual script (play a scene in a parked car).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` sets the session's own volume at commit 37105ab and no rule covers a session in a parked car.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-30801 A session while the car's own engine runs

- **Parent / sub-features:** child of AMB-30800, children AMB-30801.1 (the engine), AMB-30801.2 (the listener), AMB-30801.3 (limits)
- **What it does:** Keeps a scene audible over an idling engine without raising the volume, and never turns the app's own microphone on to measure it.
- **Rules and edge cases:**
  - 1. A scene plays at the user's own volume while an engine idles, on the rule in AMB-30800.
  - 2. The app never raises the volume to beat an engine, on the rule in AMB-30804.
  - 3. A user who cannot hear the scene over the engine sees one plain line about volume, on the rule in AMB-30801.
  - 4. The app never turns the app's own microphone on to measure the engine, on the rule in AMB-30801.
  - 5. A user who turns the engine off hears the scene unchanged, on the rule in AMB-30800.
  - 6. The app never counts the engine as part of the scene, on the rule in AMB-30804.
  - 7. A user who sets a higher level sees it kept for the session, on the rule in AMB-30801.
- **Data:** the session's own volume.
- **API and events:** none.
- **UI:** the player; states: engine idling.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-30800.
- **Acceptance:**
  - [ ] Volume as set.
  - [ ] No automatic raise.
  - [ ] Line shown.
  - [ ] Microphone never on.
  - [ ] Level kept.
- **Test plan:** unit (engine path), manual script (play a scene with the engine idling and then off).
- **Sources:** our design.
- **Baseline:** no rule covers a session while the car's own engine runs at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-30802 A session through the car's own speakers

- **Parent / sub-features:** child of AMB-30800, children AMB-30802.1 (the car speakers), AMB-30802.2 (the listener), AMB-30802.3 (limits)
- **What it does:** Plays a scene through a car's own speakers when the user pairs, and never leaves the phone's own speaker playing beside them.
- **Rules and edge cases:**
  - 1. A paired session plays through the car's own speakers, on the rule in AMB-30800.
  - 2. The app never leaves the phone's own speaker playing beside the car, on the rule in AMB-30804.
  - 3. A user who pairs sees the car named in the player, on the rule in AMB-30802.
  - 4. The app never changes the car's own volume beyond the session's own level, on the rule in AMB-30802.
  - 5. A user who unplugs or unpairs sees the phone take over without a gap, on the rule in AMB-30800.
  - 6. The app never counts the car's own speakers as a new session, on the rule in AMB-30804.
  - 7. A user who ends the session sees the car's own volume where it was, on the rule in AMB-30802.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the player; states: paired.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-30800.
- **Acceptance:**
  - [ ] Car speakers used.
  - [ ] Phone silent.
  - [ ] Car named.
  - [ ] No gap on unpairing.
  - [ ] Car volume restored.
- **Test plan:** unit (pair path), manual script (pair with a car and unpair mid-session).
- **Sources:** our design.
- **Baseline:** no rule covers a session through the car's own speakers at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-30803 A session the user ends to drive away

- **Parent / sub-features:** child of AMB-30800, children AMB-30803.1 (the end), AMB-30803.2 (the listener), AMB-30803.3 (limits)
- **What it does:** Ends a session cleanly when the user drives off, and never leaves a timer running into the drive.
- **Rules and edge cases:**
  - 1. A user who ends a session before driving sees it end at once, on the rule in AMB-30800.
  - 2. The app never leaves a timer running after the session ends, on the rule in AMB-30804.
  - 3. A user who ends early sees the session's own length so far, on the rule in AMB-30803.
  - 4. The app never counts an early end as a missed session, on the rule in AMB-30803.
  - 5. A user who ends sees the phone's own speaker stop, on the rule in AMB-30800.
  - 6. The app never keeps the car paired after an end, on the rule in AMB-30804.
  - 7. A user who starts again after parking sees a new session, on the rule in AMB-30803.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: ended.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-30800.
- **Acceptance:**
  - [ ] Ends at once.
  - [ ] Timer stopped.
  - [ ] Length shown.
  - [ ] Not counted as missed.
  - [ ] Pairing released.
- **Test plan:** unit (end path), manual script (end a session and drive off).
- **Sources:** our design.
- **Baseline:** no rule covers a session the user ends to drive away at commit 37105ab.
- **Arabic and RTL:** The length reads in the user's own direction.

### AMB-30804 What a car never changes

- **Parent / sub-features:** child of AMB-30800, children AMB-30804.1 (the limits), AMB-30804.2 (the listener), AMB-30804.3 (limits)
- **What it does:** Keeps a car a place a session happens, and never a change to the scene, the timer or the record.
- **Rules and edge cases:**
  - 1. A car never changes the scene's own layers, on the rule in AMB-30804.
  - 2. A car never changes the timer's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. A car never changes the volume the user set, on the rule in AMB-30300.
  - 4. A car never changes the session's own record, on the rule in AMB-30804.
  - 5. A car never turns the app's own microphone on, on the rule in AMB-30804.
  - 6. A car never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. A car never changes what the app stores about the user, on the rule in AMB-30804.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any car.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own volume.
- **Dependencies:** AMB-30800.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Record kept.
  - [ ] Microphone never on.
- **Test plan:** unit (no stored change), manual script (play in a car and compare the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a car never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
