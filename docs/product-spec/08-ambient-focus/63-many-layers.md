# 08.63 Ambient focus: a scene with more layers than the device can mix

Repo checked at commit a668606b. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-graph.ts`, `audio-engine.ts` and the layer code. Everything below is our design unless a Sources line says otherwise. Layering rules are AMB-3200s and the mixing graph is AMB-3000s; this covers a scene that asks for more than the device will run.

### AMB-6100 A scene that asks for too many layers at once

- **Parent / sub-features:** child of AMB-3200, children AMB-6100.1 (limit), AMB-6100.2 (result), AMB-6100.3 (limits)
- **What it does:** Keeps a heavy scene from stuttering or failing silently, since a device has a real limit on how many sounds it can mix.
- **Rules and edge cases:**
  - 1. The app has a maximum number of layers it will mix at once, and it is a fixed number, not a device rating.
  - 2. A scene above that number is still installed, and starting it plays the first layers up to the limit.
  - 3. The session screen states that the scene plays fewer layers than it has, and gives both numbers.
  - 4. The app never drops a layer silently, and never picks which to drop by a rule the user cannot see.
  - 5. The layers kept are the first in the scene's own order, and that order is shown in the library.
  - 6. A test asserts the limit is enforced and that the line gives both numbers.
  - 7. A test asserts the kept layers are the first in the scene's order.
- **Data:** layer list, mixing limit.
- **API and events:** none.
- **UI:** a line on the session screen.
- **Repo placement:** audio graph, focus session.
- **Dependencies:** AMB-3200.
- **Acceptance:**
  - [ ] Fixed layer limit.
  - [ ] Installed and playable above it.
  - [ ] Both numbers stated.
  - [ ] First layers kept, order shown.
- **Test plan:** unit (limit enforcement), integration (a scene above the limit).
- **Sources:** our design.
- **Baseline:** `[ ]` no mixing limit rule.
- **Arabic and RTL:** The line is translated.

### AMB-6101 The device running out of audio capacity

- **Parent / sub-features:** child of AMB-6100, children AMB-6101.1 (detect), AMB-6101.2 (recover), AMB-6101.3 (limits)
- **What it does:** Handles a device that cannot keep up with the layers it was asked for, since a stutter is worse than fewer sounds.
- **Rules and edge cases:**
  - 1. Where playback stutters beyond a set threshold, the app drops the last layer in the scene's order and states that it did.
  - 2. It drops one layer at a time and never more than three in one session.
  - 3. It never drops the first layer, since that is the scene's base sound.
  - 4. The session keeps its elapsed time and its record, and the drops are recorded in diagnostics only.
  - 5. The app never changes the device's audio settings, its buffer size or its power mode.
  - 6. A test asserts the last layer is dropped first and that the base layer is never dropped.
  - 7. A test asserts drops are capped at three.
- **Data:** stutter count, layer list.
- **API and events:** none.
- **UI:** a line when a layer is dropped.
- **Repo placement:** audio engine, audio graph.
- **Dependencies:** AMB-6100.
- **Acceptance:**
  - [ ] Last layer dropped first.
  - [ ] One at a time, three at most.
  - [ ] Base layer never dropped.
  - [ ] Session unaffected.
- **Test plan:** unit (drop order), manual check on a slow device.
- **Sources:** our design.
- **Baseline:** `[ ]` no capacity rule.
- **Arabic and RTL:** The line is translated.

### AMB-6102 What the publisher sees about the limit

- **Parent / sub-features:** child of AMB-6100, children AMB-6102.1 (check), AMB-6102.2 (wording), AMB-6102.3 (limits)
- **What it does:** Tells a pack author the limit before publishing, so a scene is not built around layers that will never play.
- **Rules and edge cases:**
  - 1. The pack editor states the layer limit and refuses a scene above it at save, with both numbers.
  - 2. The refusal names no device and no model, since the limit is the app's own.
  - 3. A scene at the limit is accepted and the editor states that it is at the limit.
  - 4. The editor never offers to merge two layers or to flatten a scene automatically.
  - 5. The publishing rules state the limit, in one line.
  - 6. A test asserts a scene above the limit is refused and that no device is named.
  - 7. A test asserts a scene at the limit is accepted with a line.
- **Data:** layer count.
- **API and events:** none.
- **UI:** a limit line and a refusal.
- **Repo placement:** pack editor.
- **Dependencies:** AMB-6100, AMB-3500.
- **Acceptance:**
  - [ ] Limit stated and enforced.
  - [ ] Both numbers.
  - [ ] No device named.
  - [ ] No automatic merge.
- **Test plan:** unit (save check), integration (author a heavy scene).
- **Sources:** our design.
- **Baseline:** `[ ]` no author side rule.
- **Arabic and RTL:** The line is translated with locale digits.

### AMB-6103 A scene whose layers change while it plays

- **Parent / sub-features:** child of AMB-6100, children AMB-6103.1 (change), AMB-6103.2 (limit), AMB-6103.3 (limits)
- **What it does:** Keeps a live layer change from pushing the scene past the limit mid session.
- **Rules and edge cases:**
  - 1. Adding a layer during a session is allowed while the scene stays within the limit, and it fades in over 300 milliseconds.
  - 2. Adding a layer that would go past the limit is refused with the limit stated, and nothing changes.
  - 3. Removing a layer during a session fades it out and keeps the session running.
  - 4. A scene that was playing fewer layers because of a drop (AMB-6101) does not restore them when a layer is removed by the user.
  - 5. The layer change is never recorded as a scene edit, since a session change is not a pack change.
  - 6. A test asserts an over limit add is refused and that a session change does not edit the pack.
  - 7. A test asserts a dropped layer is not restored by a user removal.
- **Data:** live layer state.
- **API and events:** none.
- **UI:** layer controls during a session.
- **Repo placement:** audio graph, focus session.
- **Dependencies:** AMB-6100, AMB-3200.
- **Acceptance:**
  - [ ] Add within the limit only.
  - [ ] Fade in and out.
  - [ ] Never edits the pack.
  - [ ] Dropped layers not restored.
- **Test plan:** unit (add and remove), integration (change layers mid session).
- **Sources:** our design.
- **Baseline:** `[ ]` no live change rule.
- **Arabic and RTL:** Not applicable.

### AMB-6104 What the limit does not claim

- **Parent / sub-features:** child of AMB-6100, children AMB-6104.1 (no device rating), AMB-6104.2 (wording), AMB-6104.3 (limits)
- **What it does:** Keeps the app from promising that a scene will sound identical on every device, since the layer limit and the device both decide.
- **Rules and edge cases:**
  - 1. No copy promises that a scene plays all its layers on every device.
  - 2. No copy rates a device or calls one capable or not capable of a scene.
  - 3. No copy claims the app optimises audio for the device, adapts to it or tunes it.
  - 4. The help states that a heavy scene may play fewer layers, in one sentence.
  - 5. There is no setting to raise the layer limit and no copy offers one.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no string rates a device or offers to raise the limit.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-6100.
- **Acceptance:**
  - [ ] No all layers promise.
  - [ ] No device rating.
  - [ ] No tuning claim.
  - [ ] Fewer layers stated.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
