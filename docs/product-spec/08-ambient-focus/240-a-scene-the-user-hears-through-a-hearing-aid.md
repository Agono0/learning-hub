# 08.240 Ambient focus: a scene the user hears through a hearing aid

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A headset unplugged is AMB-12300, a device with two outputs is AMB-203, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-24000 A scene the user hears through a hearing aid

- **Parent / sub-features:** child of AMB-12300, children AMB-24000.1 (the aid), AMB-24000.2 (the user), AMB-24000.3 (limits)
- **What it does:** Lets a user play a scene through a hearing aid paired with their phone, and never changes the scene to suit the aid.
- **Rules and edge cases:**
  - 1. A scene sent to a hearing aid plays there and the phone's own sound stops, on the rule in AMB-203.
  - 2. The app never changes a scene's own layers or their own volumes to suit the aid, on the rule in AMB-10700.
  - 3. A user who takes the aid away hears the scene stop, on the rule in AMB-12300.
  - 4. The app never raises a scene's own volume above the aid's own limit, on the rule in AMB-24100.
  - 5. A user who plays a scene through an aid hears the same layers as on earphones.
  - 6. The app never shows the phone's own volume as the one that matters, on the rule in AMB-24001.
  - 7. A scene the aid cannot hold plays on the phone instead, on the rule in AMB-23002.
- **Data:** the user's own scene and the output.
- **API and events:** none.
- **UI:** the app; states: playing through an aid.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing output.
- **Dependencies:** AMB-12300.
- **Acceptance:**
  - [ ] Plays through the aid.
  - [ ] Phone silent.
  - [ ] Layers kept.
  - [ ] Stopped on unplug.
  - [ ] Same layers as earphones.
- **Test plan:** unit (output recorded), manual script (play a scene through a paired hearing aid).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the playing output at commit 37105ab and no rule covers a hearing aid.
- **Arabic and RTL:** Direction independent.

### AMB-24001 A hearing aid that takes the phone's own sound

- **Parent / sub-features:** child of AMB-24000, children AMB-24001.1 (the switch), AMB-24001.2 (the user), AMB-24001.3 (limits)
- **What it does:** Keeps a scene playing when an aid takes the phone's own sound, and never restarts it in the switch.
- **Rules and edge cases:**
  - 1. An aid that takes the phone's own sound keeps the scene playing without a restart, on the rule in AMB-24000.
  - 2. The app never plays a click at the switch, on the rule in AMB-11104.
  - 3. A user who turns the aid off hears the scene come back on the phone's own speaker, on the rule in AMB-23001.
  - 4. The app never changes the scene's own place at the switch, on the rule in AMB-22601.
  - 5. A scene that was paused stays paused after the switch.
  - 6. The app never shows a line about the switch.
  - 7. A scene that switches mid timer keeps the timer's own end, on the rule in AMB-19700.
- **Data:** the user's own scene and the output.
- **API and events:** none.
- **UI:** the app; states: output switched.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing output.
- **Dependencies:** AMB-24000.
- **Acceptance:**
  - [ ] No restart.
  - [ ] No click.
  - [ ] Back on the phone.
  - [ ] Place kept.
  - [ ] Timer kept.
- **Test plan:** unit (switch of output), manual script (turn a paired aid on during a scene).
- **Sources:** our design.
- **Baseline:** no rule covers an aid that takes the phone's sound at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24002 A scene at a volume a hearing aid cannot hold

- **Parent / sub-features:** child of AMB-24000, children AMB-24002.1 (the volume), AMB-24002.2 (the user), AMB-24002.3 (limits)
- **What it does:** Keeps a scene from playing louder than the aid can hold, and never leaves the user with no sound at all.
- **Rules and edge cases:**
  - 1. A scene at a volume the aid cannot hold plays at the aid's own top, on the rule in AMB-24000.
  - 2. The app never plays the scene at the phone's own top instead.
  - 3. The user sees no line about the change and the app never asks them to raise it.
  - 4. The app never changes the scene's own saved volumes, on the rule in AMB-9600.
  - 5. A scene whose own layers together exceed the aid's top keeps its own balance between them, on the rule in AMB-10700.
  - 6. The app never mutes the scene when the aid's own top is reached.
  - 7. A user who lowers the aid's own volume hears the scene quieter at once, on the rule in AMB-23003.
- **Data:** the user's own scene and the output.
- **API and events:** none.
- **UI:** the app; states: at the aid's top.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's own gain.
- **Dependencies:** AMB-24000.
- **Acceptance:**
  - [ ] Capped at the aid's top.
  - [ ] Nothing muted.
  - [ ] Balance kept.
  - [ ] Saved volumes kept.
  - [ ] Quieter on lower.
- **Test plan:** unit (gain capped), manual script (raise a scene above the aid's top).
- **Sources:** our design.
- **Baseline:** no rule covers a volume a hearing aid cannot hold at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24003 A hearing aid and a scene's own layers

- **Parent / sub-features:** child of AMB-24000, children AMB-24003.1 (the layers), AMB-24003.2 (the user), AMB-24003.3 (limits)
- **What it does:** Keeps every layer of a scene audible through an aid, and never drops one to make room.
- **Rules and edge cases:**
  - 1. A scene through an aid keeps every layer the aid can hold, on the rule in AMB-10700.
  - 2. The app never drops a layer because the aid's own channels are fewer, on the rule in AMB-6100.
  - 3. A user who mutes a layer through the app hears it mute on the aid, on the rule in AMB-20600.
  - 4. The app never mixes two layers into one for the aid.
  - 5. A scene with more layers than the aid holds plays on the phone, on the rule in AMB-23002.
  - 6. The app never changes a layer's own name for the aid, on the rule in AMB-23800.
  - 7. A layer the user fades by hand fades on the aid, on the rule in AMB-22600.
- **Data:** the user's own scene and the output.
- **API and events:** none.
- **UI:** the app; states: layers on an aid.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing output.
- **Dependencies:** AMB-24000.
- **Acceptance:**
  - [ ] Every layer kept.
  - [ ] Nothing mixed.
  - [ ] Mute works.
  - [ ] Hand fade works.
  - [ ] Falls back when too many.
- **Test plan:** unit (layers on the output), manual script (play a five layer scene through an aid).
- **Sources:** our design.
- **Baseline:** no rule covers a scene's layers through a hearing aid at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24004 What a hearing aid never changes

- **Parent / sub-features:** child of AMB-24000, children AMB-24004.1 (the limits), AMB-24004.2 (the user), AMB-24004.3 (limits)
- **What it does:** Keeps an aid a place a scene plays, and never a change to the scene, the user's own record, or anyone else's listening.
- **Rules and edge cases:**
  - 1. An aid never changes a scene's own layers or their own volumes, on the rule in AMB-10700.
  - 2. An aid never changes the user's own saved scenes.
  - 3. An aid never changes the user's own listening history beyond the time the scene played, on the rule in AMB-11100.
  - 4. An aid never changes the user's own timer, on the rule in AMB-19700.
  - 5. An aid never reaches another user, on the rule in AMB-13502.
  - 6. An aid never changes what the scene sounds like on the phone, on the rule in AMB-24000.
  - 7. An aid never changes the phone's own saved output choice, on the rule in AMB-203.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any aid.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing output.
- **Dependencies:** AMB-24000.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Saved scenes untouched.
  - [ ] History honest.
  - [ ] Timer untouched.
  - [ ] Output choice not kept.
- **Test plan:** unit (nothing stored), manual script (play a scene through an aid and read it on the phone).
- **Sources:** our design.
- **Baseline:** no rule covers what a hearing aid never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
