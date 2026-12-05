# 08.206 Ambient focus: a scene whose layers the user mutes one by one

**Status:** reachable - `apps/web/src/lib/audio-graph.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's volume is AMB-9600 and its layers are described in `packages/core/src/focus-soundscape.ts`.

### AMB-20600 A scene whose layers the user mutes one by one

- **Parent / sub-features:** child of AMB-9600, children AMB-20600.1 (the layer), AMB-20600.2 (the listener), AMB-20600.3 (limits)
- **What it does:** Lets a user silence one layer of a scene while the rest keep playing, and keeps the scene's own setting for the next session.
- **Rules and edge cases:**
  - 1. The user mutes one layer and the app keeps the other layers playing at their own volumes.
  - 2. The mute lasts for the session and the app never keeps it as the scene's own setting, on the rule in AMB-9600.
  - 3. The app never mutes a second layer because the user muted the first.
  - 4. A muted layer keeps its own place on the scene's clock, so unmuting it later does not move it, on the rule in AMB-19501.
  - 5. The app never shows a muted layer as removed from the scene.
  - 6. The app never counts a mute as a change to the scene and never writes it into the scene's own settings.
  - 7. The app never records which layers the user muted, on the rule in AMB-20603.
- **Data:** the layer's own volume setting.
- **API and events:** none.
- **UI:** the layer controls; states: playing, muted.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layers; `apps/web/src/lib/audio-graph.ts` for the mix.
- **Dependencies:** AMB-9600.
- **Acceptance:**
  - [ ] One layer muted.
  - [ ] Others play.
  - [ ] Mute lasts one session.
  - [ ] Place kept.
  - [ ] Nothing recorded.
- **Test plan:** unit (mute one layer), manual script (mute a layer and start a new session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` mixes the layers at commit 37105ab and no rule covers muting one of them.
- **Arabic and RTL:** Direction independent.

### AMB-20601 A layer the user mutes for good

- **Parent / sub-features:** child of AMB-20600, children AMB-20601.1 (the setting), AMB-20601.2 (the listener), AMB-20601.3 (limits)
- **What it does:** Lets a user turn one layer off for every session of a scene, and keeps that choice until they change it.
- **Rules and edge cases:**
  - 1. The user turns a layer off for good and the app leaves it off in every session from then on.
  - 2. The app keeps the layer in the scene and never deletes it, so the user can turn it back on.
  - 3. The setting belongs to the scene and the app never applies it to another scene, on the rule in AMB-13300.
  - 4. The app never shows a turned-off layer as missing and never says the scene lost a layer.
  - 5. A device that cannot mix every layer leaves the user's own turned-off layer off first, on the rule in AMB-19502.
  - 6. The app never turns the layer back on when the scene's pack updates.
  - 7. The setting is one step the user can undo, and the app puts the layer back with its own volume.
- **Data:** each layer's own on or off setting.
- **API and events:** none.
- **UI:** the layer controls; states: on, off for good.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the layer settings.
- **Dependencies:** AMB-20600.
- **Acceptance:**
  - [ ] Stays off.
  - [ ] Layer kept.
  - [ ] Setting stays in the scene.
  - [ ] Never shown as missing.
  - [ ] Undo restores the volume.
- **Test plan:** unit (persisted layer setting), manual script (turn a layer off and run two sessions).
- **Sources:** our design.
- **Baseline:** no rule covers turning a layer off for good at commit 37105ab; layers are in `packages/core/src/focus-soundscape.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-20602 A scene with every layer muted

- **Parent / sub-features:** child of AMB-20600, children AMB-20602.1 (the silence), AMB-20602.2 (the listener), AMB-20602.3 (limits)
- **What it does:** Keeps a session right when the user has muted every layer, and never ends it because nothing is playing.
- **Rules and edge cases:**
  - 1. A session with every layer muted keeps its clock running and the app never ends it.
  - 2. The app never plays a layer the user muted to fill the silence.
  - 3. The app never says the scene is playing when every layer is muted.
  - 4. The session's record holds the time the user focused and the app never marks it as silent, on the rule in AMB-20603.
  - 5. The app never starts a break because nothing is playing, on the rule in AMB-8600.
  - 6. The user can unmute a layer mid session and it joins on the scene's clock, on the rule in AMB-19501.
  - 7. The app never asks the user whether they meant to mute everything.
- **Data:** each layer's own setting.
- **API and events:** none.
- **UI:** the session screen; states: some layers, none.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the mix; `packages/core/src/focus-timer.ts` for the clock.
- **Dependencies:** AMB-20600.
- **Acceptance:**
  - [ ] Clock keeps running.
  - [ ] Nothing played.
  - [ ] Nothing claimed.
  - [ ] Record right.
  - [ ] Nothing asked.
- **Test plan:** unit (all layers muted), manual script (mute every layer and run a session).
- **Sources:** our design.
- **Baseline:** no rule covers a scene with every layer muted at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-20603 The record of a session with muted layers

- **Parent / sub-features:** child of AMB-20600, children AMB-20603.1 (the record), AMB-20603.2 (the user), AMB-20603.3 (limits)
- **What it does:** Writes a session's record with the time the user focused and nothing about which layers they muted.
- **Rules and edge cases:**
  - 1. The record holds the session's own focused time and the app never stores which layers played.
  - 2. The app never stores how many layers were muted.
  - 3. The record is the same whether one layer played or all of them.
  - 4. The app never shows muted layers in the day's totals, on the rule in AMB-19802.
  - 5. An exported record carries the focused time and the app never carries a layer.
  - 6. The app never tells a shared session's other people which layers the user muted, on the rule in AMB-16400.
  - 7. A session that ended with every layer muted keeps its own time, on the rule in AMB-20602.
- **Data:** the session's own focused time.
- **API and events:** none.
- **UI:** the record view; states: one session.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-20600.
- **Acceptance:**
  - [ ] Time only.
  - [ ] No layer stored.
  - [ ] Same either way.
  - [ ] Nothing in totals.
  - [ ] Nothing shared.
- **Test plan:** unit (record fields), manual script (mute layers, run a session, read the record).
- **Sources:** our design.
- **Baseline:** `packages/db/src/repos/focus-extras.ts` holds the record at commit 37105ab and no rule covers muted layers in it.
- **Arabic and RTL:** Direction independent.

### AMB-20604 A layer the user unmutes mid session

- **Parent / sub-features:** child of AMB-20600, children AMB-20604.1 (the unmute), AMB-20604.2 (the listener), AMB-20604.3 (limits)
- **What it does:** Brings a muted layer back at the point the scene has reached, without a jump and without restarting it.
- **Rules and edge cases:**
  - 1. An unmuted layer joins where the scene has reached and the app never plays it from its first second, on the rule in AMB-19501.
  - 2. The app fades the layer in over a short fixed time and never cuts it in.
  - 3. The layer comes back at its own volume and the app never uses the volume of another layer.
  - 4. The app never restarts the other layers to bring one back.
  - 5. A layer the user muted for good comes back only when they turn it on, on the rule in AMB-20601.
  - 6. The app never shows a message when a layer comes back.
  - 7. A device that cannot mix the extra layer keeps it muted and the app says nothing, on the rule in AMB-19502.
- **Data:** each layer's own volume setting.
- **API and events:** none.
- **UI:** the layer controls; states: muted, playing.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the mix; `packages/core/src/focus-soundscape.ts` for the layers.
- **Dependencies:** AMB-20600.
- **Acceptance:**
  - [ ] Joins at the clock.
  - [ ] Faded in.
  - [ ] Own volume.
  - [ ] No restart.
  - [ ] Nothing said.
- **Test plan:** unit (unmute position), manual script (mute a layer for five minutes and unmute it).
- **Sources:** our design.
- **Baseline:** no rule covers unmuting a layer mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.
