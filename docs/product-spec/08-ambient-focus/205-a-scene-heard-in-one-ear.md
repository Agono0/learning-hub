# 08.205 Ambient focus: a scene heard in one ear

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's volume is AMB-9600, the outputs are AMB-2001, and a hearing aid route is AMB-6500.

### AMB-20500 A scene heard in one ear

- **Parent / sub-features:** child of AMB-9600, children AMB-20500.1 (the ear), AMB-20500.2 (the listener), AMB-20500.3 (limits)
- **What it does:** Plays a scene on one side of a pair of headphones for a listener who hears on that side, without changing the scene's own mix.
- **Rules and edge cases:**
  - 1. The user picks one side and the app plays both of the scene's channels on that side and the app never leaves the other side silent by accident.
  - 2. The app never changes the scene's own balance between its layers when the user picks a side.
  - 3. The app never raises the volume because one side is doing all the work.
  - 4. The choice belongs to the device and the app never carries it to another device, on the rule in AMB-2001.
  - 5. The app never says the listener has a hearing difference and never asks why.
  - 6. The app never records the choice in the session's own record.
  - 7. A session started with one side chosen starts the same way and the app never resets the choice, on the rule in AMB-9600.
- **Data:** the user's own choice of side.
- **API and events:** none.
- **UI:** the volume control; states: both sides, one side.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the output channels; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-9600.
- **Acceptance:**
  - [ ] Chosen side plays.
  - [ ] Mix unchanged.
  - [ ] Volume unchanged.
  - [ ] Choice stays on the device.
  - [ ] Nothing asked.
- **Test plan:** unit (channel routing), manual script (play a scene with one side chosen).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` routes the scene at commit 37105ab and no rule covers one side of a pair.
- **Arabic and RTL:** Direction independent.

### AMB-20501 A scene whose layers sit on two sides

- **Parent / sub-features:** child of AMB-20500, children AMB-20501.1 (the layers), AMB-20501.2 (the listener), AMB-20501.3 (limits)
- **What it does:** Keeps a scene whose layers are placed on different sides right for a listener who hears on one side, and never drops a layer.
- **Rules and edge cases:**
  - 1. A layer the scene places on the side the user cannot hear is played on the side they can and the app never drops it.
  - 2. The app never sums two layers into one louder layer when it moves them.
  - 3. The app keeps each layer's own volume after the move, on the rule in AMB-9600.
  - 4. The app never changes the scene's own placement for other listeners.
  - 5. A scene with no placement plays the same on either side.
  - 6. The app never tells the user a layer was moved.
  - 7. The app never writes the move into the scene's own settings, on the rule in AMB-20500.
- **Data:** the scene's own layer placement.
- **API and events:** none.
- **UI:** the volume control; states: two sides, one.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the channels; `packages/core/src/focus-soundscape.ts` for the layers.
- **Dependencies:** AMB-20500.
- **Acceptance:**
  - [ ] No layer dropped.
  - [ ] No summing.
  - [ ] Volumes kept.
  - [ ] Nothing said.
  - [ ] Scene unchanged.
- **Test plan:** unit (layer move), manual script (play a two-sided scene with one side chosen).
- **Sources:** our design.
- **Baseline:** no rule covers a layer placed on one side at commit 37105ab; layers are in `packages/core/src/focus-soundscape.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-20502 A listener who hears on one side with a hearing aid

- **Parent / sub-features:** child of AMB-20500, children AMB-20502.1 (the aid), AMB-20502.2 (the listener), AMB-20502.3 (limits)
- **What it does:** Keeps a scene right when the device routes it to a hearing aid on one side, and never sends the other side nowhere.
- **Rules and edge cases:**
  - 1. A device that routes audio to one hearing aid plays the scene there and the app never sends the other side to a silent output.
  - 2. The app never changes the scene's own volume because of the route, on the rule in AMB-9600.
  - 3. The app never says which route the device chose.
  - 4. The app never asks the user about their hearing.
  - 5. The app never records the route in the session's record, on the rule in AMB-20304.
  - 6. A route that changes mid session keeps the scene where it is and the app never restarts it, on the rule in AMB-20302.
  - 7. The app never sends a layer to a device that cannot play it and drops nothing, on the rule in AMB-20501.
- **Data:** none.
- **API and events:** none.
- **UI:** none; the scene plays.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the route; `apps/web/src/lib/audio-graph.ts` for the mix.
- **Dependencies:** AMB-20500.
- **Acceptance:**
  - [ ] Scene plays on the route.
  - [ ] Volume kept.
  - [ ] Nothing said.
  - [ ] Nothing asked.
  - [ ] Nothing recorded.
- **Test plan:** unit (one-sided route), manual script (route a session to one hearing aid).
- **Sources:** our design.
- **Baseline:** no rule covers a one-sided hearing aid route at commit 37105ab; the route is in `apps/web/src/lib/audio-engine.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-20503 The record of a session heard on one side

- **Parent / sub-features:** child of AMB-20500, children AMB-20503.1 (the record), AMB-20503.2 (the user), AMB-20503.3 (limits)
- **What it does:** Writes a session's record with the time the user focused and nothing about the side they heard it on.
- **Rules and edge cases:**
  - 1. The record holds the session's own focused time and the app never stores which side played it.
  - 2. The app never stores that the user hears on one side.
  - 3. The record is the same whether the scene played on one side or two.
  - 4. The app never shows the side in the day's totals, on the rule in AMB-19802.
  - 5. An exported record carries the focused time and the app never carries the side.
  - 6. The app never tells a shared session's other people which side the user chose, on the rule in AMB-16400.
  - 7. A session that played on one side and ended early keeps its own time, on the rule in AMB-15900.
- **Data:** the session's own focused time.
- **API and events:** none.
- **UI:** the record view; states: one session.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-20500.
- **Acceptance:**
  - [ ] Time only.
  - [ ] Side not stored.
  - [ ] Same either way.
  - [ ] Nothing in totals.
  - [ ] Nothing shared.
- **Test plan:** unit (record fields), manual script (run a session on one side and read the record).
- **Sources:** our design.
- **Baseline:** `packages/db/src/repos/focus-extras.ts` holds the record at commit 37105ab and no rule covers the side a scene played on.
- **Arabic and RTL:** Direction independent.

### AMB-20504 A scene that plays on one side by mistake

- **Parent / sub-features:** child of AMB-20500, children AMB-20504.1 (the mistake), AMB-20504.2 (the listener), AMB-20504.3 (limits)
- **What it does:** Lets a user undo a one-sided choice in one step, and never leaves the other side silent for the next session.
- **Rules and edge cases:**
  - 1. The user can go back to both sides in one step and the app plays the scene on both from then on.
  - 2. The app never keeps the one-sided choice after the user undoes it, on the rule in AMB-20500.
  - 3. The session keeps running through the change and the app never restarts the scene.
  - 4. The app never asks the user to confirm going back to both sides.
  - 5. A device that has no second side to play on shows the control as unavailable and the app never pretends it worked.
  - 6. The app never shows the one-sided choice as a setting the user must find in a menu, and keeps it where the volume is.
  - 7. A session's record is the same after the undo, on the rule in AMB-20503.
- **Data:** the user's own choice of side.
- **API and events:** none.
- **UI:** the volume control; states: one side, both sides.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the channels.
- **Dependencies:** AMB-20500.
- **Acceptance:**
  - [ ] Undo in one step.
  - [ ] Choice cleared.
  - [ ] Session keeps running.
  - [ ] Nothing asked.
  - [ ] Record unchanged.
- **Test plan:** unit (undo path), manual script (choose one side and undo it mid session).
- **Sources:** our design.
- **Baseline:** no rule covers undoing a one-sided choice at commit 37105ab.
- **Arabic and RTL:** Direction independent.
