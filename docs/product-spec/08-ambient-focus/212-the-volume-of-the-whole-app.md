# 08.212 Ambient focus: the volume of the whole app

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's own volume is AMB-17800, the audio graph is `apps/web/src/lib/audio-graph.ts`, and a volume the user set for a headset is AMB-12303.

### AMB-21200 The volume of the whole app

- **Parent / sub-features:** child of AMB-17800, children AMB-21200.1 (the volume), AMB-21200.2 (the listener), AMB-21200.3 (limits)
- **What it does:** Gives the listener one volume for everything the app plays, and keeps it separate from each scene's own setting.
- **Rules and edge cases:**
  - 1. One control sets the volume for everything the app plays and the app never changes a scene's own volume with it.
  - 2. The app never applies the app's volume to a sound the device plays outside the app.
  - 3. A scene's own volume and the app's multiply and the app never replaces one with the other, on the rule in AMB-21201.
  - 4. The app never shows the app's volume inside a scene's own settings.
  - 5. The app never sets the app's volume to nothing on its own.
  - 6. The app never changes the app's volume when the listener picks a scene.
  - 7. The app never sends the app's volume anywhere and never reports it.
- **Data:** the listener's own volume for the app.
- **API and events:** none.
- **UI:** the app's own bar; states: any volume.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the app's own gain; `packages/db/src/repos/audio.ts` for what the app plays.
- **Dependencies:** AMB-17800.
- **Acceptance:**
  - [ ] One control.
  - [ ] Scene volume separate.
  - [ ] Multiplied, not replaced.
  - [ ] Never silenced alone.
  - [ ] Nothing sent.
- **Test plan:** unit (app gain applied over scene gain), manual script (lower the app's volume during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` holds the app's own gain at commit 37105ab and no rule covers one volume for the whole app.
- **Arabic and RTL:** The control follows the app's own direction.

### AMB-21201 A scene's own volume against the app's

- **Parent / sub-features:** child of AMB-21200, children AMB-21201.1 (the two), AMB-21201.2 (the listener), AMB-21201.3 (limits)
- **What it does:** Keeps a quiet scene quiet when the listener turns the app up, and never lets the two settings fight.
- **Rules and edge cases:**
  - 1. A scene set low stays lower than a loud scene at the same app volume, on the rule in AMB-17800.
  - 2. The app never raises a scene's own volume to make the app's control feel louder.
  - 3. A scene at nothing stays silent at the app's highest volume, on the rule in AMB-13400.
  - 4. The app never shows the listener a combined figure for the two.
  - 5. A layer the listener muted stays muted at any app volume, on the rule in AMB-20600.
  - 6. The app never changes a scene's own volume when the listener moves the app's control.
  - 7. A scene the listener shares keeps its own volume for other listeners, on the rule in AMB-16700.
- **Data:** the listener's own volume for the app and the scene's own volume.
- **API and events:** none.
- **UI:** the app's bar and the scene's own control; states: both set.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the two gains; `packages/core/src/focus-soundscape.ts` for the scene's own volume.
- **Dependencies:** AMB-21200.
- **Acceptance:**
  - [ ] Quiet scene stays quiet.
  - [ ] Nothing raised.
  - [ ] Silence respected.
  - [ ] No combined figure.
  - [ ] Mute kept.
- **Test plan:** unit (two gains multiplied), manual script (set a quiet scene and raise the app's volume).
- **Sources:** our design.
- **Baseline:** no rule covers the app's volume against a scene's own at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21202 The app's volume and the device's own

- **Parent / sub-features:** child of AMB-21200, children AMB-21202.1 (the device), AMB-21202.2 (the listener), AMB-21202.3 (limits)
- **What it does:** Keeps the app's own control working with the device's, and never shows a listener a volume the device cannot reach.
- **Rules and edge cases:**
  - 1. The app's volume sits under the device's own and the app never raises the device's volume for the listener, on the rule in AMB-20404.
  - 2. The app never shows a volume above what the device can play and never shows a figure the device's own keys would contradict.
  - 3. The device's own keys move the app's volume when the app is in front and the app never ignores them.
  - 4. A device on silent plays the app's sound at the app's own volume and the app never overrides the device's own choice, on the rule in AMB-17803.
  - 5. The app never keeps a volume the device cannot reach after the listener moves to a quieter device.
  - 6. The app never changes the device's own volume when the listener moves the app's control.
  - 7. A device with one speaker and a device with two play the app's volume the same way, on the rule in AMB-20002.
- **Data:** the listener's own volume for the app.
- **API and events:** none.
- **UI:** the app's bar; states: device loud, device quiet.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the app's gain; `apps/web/src/lib/audio-engine.ts` for the device's own output.
- **Dependencies:** AMB-21200.
- **Acceptance:**
  - [ ] Device volume untouched.
  - [ ] Nothing above the device's range.
  - [ ] Device keys work.
  - [ ] Silent device respected.
  - [ ] Same on both kinds of speaker.
- **Test plan:** unit (app gain under the device's), manual script (move the app's volume with the device's keys).
- **Sources:** our design.
- **Baseline:** no rule covers the app's volume and the device's at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21203 A volume the app keeps for the next session

- **Parent / sub-features:** child of AMB-21200, children AMB-21203.1 (the memory), AMB-21203.2 (the listener), AMB-21203.3 (limits)
- **What it does:** Keeps the listener's app volume from one session to the next, and never carries it to another device on its own.
- **Rules and edge cases:**
  - 1. The app's volume stays as the listener left it when they start the next session, on the rule in AMB-15603.
  - 2. The app never resets the app's volume to its own default at the start of a session.
  - 3. A volume the listener set for a headset is kept apart from the app's own, on the rule in AMB-12303.
  - 4. The app never carries the app's volume to a device the listener signs in on for the first time, on the rule in AMB-11304.
  - 5. The app never keeps a volume that would start a session in silence, on the rule in AMB-21200.
  - 6. The app never changes a scene's own volume with the app's remembered one.
  - 7. The app never shows the listener a message about the volume it kept.
- **Data:** the listener's own volume for the app.
- **API and events:** none.
- **UI:** the app's bar; states: kept from before.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the listener's own audio settings; `apps/web/src/lib/audio-graph.ts` for the gain.
- **Dependencies:** AMB-21200.
- **Acceptance:**
  - [ ] Volume kept.
  - [ ] Not reset.
  - [ ] Headset apart.
  - [ ] New device default.
  - [ ] Never silent by default.
- **Test plan:** unit (volume restored), manual script (set a volume, restart the app, start a session).
- **Sources:** our design.
- **Baseline:** no rule covers a remembered app volume at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21204 A volume change while a scene plays

- **Parent / sub-features:** child of AMB-21200, children AMB-21204.1 (the change), AMB-21204.2 (the listener), AMB-21204.3 (limits)
- **What it does:** Lets a listener move the app's volume mid scene without a jump, and never restarts the scene to apply it.
- **Rules and edge cases:**
  - 1. A volume the listener moves during a session takes effect at once and the app never restarts the scene to apply it.
  - 2. The app never leaves a layer at the old volume after the change, on the rule in AMB-19501.
  - 3. The app never jumps from silence to full volume and moves the sound in one step the listener made, on the rule in AMB-21004.
  - 4. The app never counts the change as the session's own pause, on the rule in AMB-19704.
  - 5. The app never changes the scene's own volume setting through the app's control, on the rule in AMB-21201.
  - 6. A listener who moves the volume down to nothing keeps the session running and the app never ends it, on the rule in AMB-17601.
  - 7. The app never shows the change to anyone else in a shared room, on the rule in AMB-17901.
- **Data:** the listener's own volume for the app.
- **API and events:** none.
- **UI:** the app's bar; states: changing during a session.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the gain; `apps/web/src/lib/audio-engine.ts` for the running layers.
- **Dependencies:** AMB-21200.
- **Acceptance:**
  - [ ] Applied at once.
  - [ ] No restart.
  - [ ] All layers follow.
  - [ ] Session keeps running.
  - [ ] Scene setting untouched.
- **Test plan:** unit (gain changed while playing), manual script (move the app's volume during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a volume change during a scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.
