# 08.203 Ambient focus: a device with two outputs at once

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An output change is AMB-2001, a scene's layers are `packages/core/src/focus-soundscape.ts`, and the session's record is stored through `packages/db/src/repos/focus-extras.ts`.

### AMB-20300 A device with two outputs at once

- **Parent / sub-features:** child of AMB-2001, children AMB-20300.1 (the outputs), AMB-20300.2 (the listener), AMB-20300.3 (limits)
- **What it does:** Plays one scene on two outputs the device offers at the same time, without playing it twice at two different points.
- **Rules and edge cases:**
  - 1. Two outputs play one scene from one clock and the app never starts the scene again for the second output, on the rule in AMB-19500.
  - 2. The app never plays a scene twice on one output because the device lists it under two names.
  - 3. The app never echoes one output into the other and never feeds a speaker back into the device's own microphone.
  - 4. Each output plays at the scene's own volume and the app never balances the two.
  - 5. The app never says which output is the main one.
  - 6. A device that offers two outputs but can only fill one plays one and the app never says why.
  - 7. The app never records how many outputs a session used, on the rule in AMB-20304.
- **Data:** none.
- **API and events:** none.
- **UI:** the output control; states: one output, two.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the outputs; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-2001, AMB-19500.
- **Acceptance:**
  - [ ] One clock.
  - [ ] No double play.
  - [ ] No echo.
  - [ ] Same volume.
  - [ ] Nothing recorded.
- **Test plan:** unit (two outputs from one clock), manual script (play a scene on a speaker and headphones at once).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the outputs at commit 37105ab and no rule covers two outputs at once.
- **Arabic and RTL:** Direction independent.

### AMB-20301 A scene played on one output only

- **Parent / sub-features:** child of AMB-20300, children AMB-20301.1 (the choice), AMB-20301.2 (the listener), AMB-20301.3 (limits)
- **What it does:** Lets the user keep a scene on one output while another is connected, and never sends it to both.
- **Rules and edge cases:**
  - 1. The user picks one output and the scene plays there alone and the app never plays it on the other.
  - 2. The app keeps the user's choice for the next session and the app never resets it to the device's own default.
  - 3. A second output that connects later does not take the scene and the app never moves it.
  - 4. The app never shows the other output as playing the scene when it is not.
  - 5. A chosen output that goes away leaves the session on the device's own output and the app says nothing, on the rule in AMB-20303.
  - 6. The app never asks the user to pick an output before every session.
  - 7. The choice belongs to the device and the app never carries it to another device, on the rule in AMB-2001.
- **Data:** the user's own choice of output.
- **API and events:** none.
- **UI:** the output control; states: one chosen, default.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the output choice.
- **Dependencies:** AMB-20300.
- **Acceptance:**
  - [ ] One output plays.
  - [ ] Choice kept.
  - [ ] Nothing taken by a new output.
  - [ ] Nothing said on loss.
  - [ ] Choice stays on this device.
- **Test plan:** unit (chosen output), manual script (pick headphones, then connect a speaker).
- **Sources:** our design.
- **Baseline:** no rule covers choosing one output at commit 37105ab; the output is in `apps/web/src/lib/audio-engine.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-20302 An output that joins mid session

- **Parent / sub-features:** child of AMB-20300, children AMB-20302.1 (the join), AMB-20302.2 (the listener), AMB-20302.3 (limits)
- **What it does:** Starts a scene on an output that connects mid session at the point the scene has reached, and never restarts it from the beginning.
- **Rules and edge cases:**
  - 1. An output that connects mid session starts the scene where the session has reached and the app never plays it from the first second, on the rule in AMB-19501.
  - 2. The app never restarts the output already playing to match the new one.
  - 3. The session's clock keeps counting through the join and the app never pauses it.
  - 4. The app never says that an output joined.
  - 5. A join during a pause keeps the scene paused and the app never starts it on the new output, on the rule in AMB-19700.
  - 6. The app never sends the scene's own sounds to a new output over the network.
  - 7. A join that fails leaves the session on the output it had and the app never stops the scene.
- **Data:** none.
- **API and events:** none.
- **UI:** none; the scene plays.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the outputs; `packages/core/src/focus-timer.ts` for the session's clock.
- **Dependencies:** AMB-20300.
- **Acceptance:**
  - [ ] Joins at the clock.
  - [ ] No restart.
  - [ ] Nothing said.
  - [ ] Pause respected.
  - [ ] Failure keeps the session.
- **Test plan:** unit (join point), manual script (connect headphones ten minutes into a session).
- **Sources:** our design.
- **Baseline:** no rule covers an output joining mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-20303 An output that disappears mid session

- **Parent / sub-features:** child of AMB-20300, children AMB-20303.1 (the loss), AMB-20303.2 (the listener), AMB-20303.3 (limits)
- **What it does:** Keeps a session running when an output disappears, and moves the scene to the device's own output without starting it over.
- **Rules and edge cases:**
  - 1. Headphones that are unplugged leave the session running on the device's own output and the app never stops the scene.
  - 2. The scene keeps its own place and the app never restarts it on the new output, on the rule in AMB-20302.
  - 3. The app never turns the volume up when the scene moves to a speaker.
  - 4. The app never says that an output was lost, and never shows a message about the device.
  - 5. A session with no output at all keeps its clock running and plays nothing, and the app never ends it, on the rule in AMB-17300.
  - 6. The app never records which output was lost, on the rule in AMB-20304.
  - 7. An output that comes back keeps the user's own choice of output, on the rule in AMB-20301.
- **Data:** none.
- **API and events:** none.
- **UI:** none; the scene plays.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the outputs; `packages/core/src/focus-timer.ts` for the clock.
- **Dependencies:** AMB-20300, AMB-20302.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Place kept.
  - [ ] Volume unchanged.
  - [ ] Nothing said.
  - [ ] Choice kept.
- **Test plan:** unit (output loss), manual script (unplug headphones mid session).
- **Sources:** our design.
- **Baseline:** no rule covers an output that disappears mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-20304 The record of a session on two outputs

- **Parent / sub-features:** child of AMB-20300, children AMB-20304.1 (the record), AMB-20304.2 (the user), AMB-20304.3 (limits)
- **What it does:** Writes a session's record with the time the user focused and nothing about the outputs it played on.
- **Rules and edge cases:**
  - 1. The record holds the session's own focused time and the app never stores which output played it.
  - 2. A session that moved between outputs writes one record and the app never writes one for each output.
  - 3. The app never stores a device name or an output name with a session.
  - 4. The record is the same whether the scene played on one output or two.
  - 5. The app never shows the outputs in the day's totals, on the rule in AMB-19802.
  - 6. An exported record carries the focused time and the app never carries an output.
  - 7. A session that played with no output at all is recorded the same way, on the rule in AMB-20303.
- **Data:** the session's own focused time.
- **API and events:** none.
- **UI:** the record view; states: one session.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-20300.
- **Acceptance:**
  - [ ] Time only.
  - [ ] One record.
  - [ ] No device name.
  - [ ] Same either way.
  - [ ] Nothing in totals.
- **Test plan:** unit (record fields), manual script (run a session on two outputs and read its record).
- **Sources:** our design.
- **Baseline:** `packages/db/src/repos/focus-extras.ts` holds the record at commit 37105ab and no rule covers outputs in it.
- **Arabic and RTL:** Direction independent.
