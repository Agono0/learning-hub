# 08.371 Ambient focus: a scene the user sends to a speaker in another room

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session two people hear together on a call is AMB-34100, a scene whose layers the user orders is AMB-35300, and sound output lives in `apps/web/src/lib/audio-engine.ts`.

### AMB-37100 A scene the user sends to a speaker in another room

- **Parent / sub-features:** child of AMB-34100, children AMB-37100.1 (the speaker), AMB-37100.2 (the user), AMB-37100.3 (limits)
- **What it does:** Plays a scene on a speaker in another room, and never leaves the phone playing it too.
- **Rules and edge cases:**
  - 1. A user sends a scene to a speaker in another room, on the rule in AMB-34100.
  - 2. The app never leaves the phone playing the same scene, on the rule in AMB-37104.
  - 3. A user who sends it sees the speaker named, on the rule in AMB-37100.
  - 4. The app never changes the scene's own layers for the speaker, on the rule in AMB-37100.
  - 5. A user who listens in that room hears the scene, on the rule in AMB-37102.
  - 6. The app never counts the speaker as a second session, on the rule in AMB-37104.
  - 7. A user who sends it back sees the phone play again, on the rule in AMB-37101.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the session screen; states: on a speaker.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-34100.
- **Acceptance:**
  - [ ] Plays there.
  - [ ] Phone silent.
  - [ ] Speaker named.
  - [ ] Layers kept.
  - [ ] Sending back works.
- **Test plan:** unit (speaker path), manual script (send a scene to a second speaker).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` handles sound output at commit 37105ab and no rule covers a speaker in another room.
- **Arabic and RTL:** Direction independent.

### AMB-37101 A speaker that drops off mid scene

- **Parent / sub-features:** child of AMB-37100, children AMB-37101.1 (the drop), AMB-37101.2 (the user), AMB-37101.3 (limits)
- **What it does:** Says plainly when a speaker drops off, and never leaves the user thinking the scene still plays there.
- **Rules and edge cases:**
  - 1. A speaker that drops off is named plainly, on the rule in AMB-34100.
  - 2. The app never pretends a scene still plays on a dropped speaker, on the rule in AMB-37104.
  - 3. A user who looks sees the session paused with its reason, on the rule in AMB-37101.
  - 4. The app never changes the scene's own place for the drop, on the rule in AMB-37101.
  - 5. A user who picks the phone instead hears the scene there, on the rule in AMB-37100.
  - 6. The app never counts the drop as a finished session, on the rule in AMB-37104.
  - 7. A user whose speaker comes back sees it offered again, on the rule in AMB-37101.
- **Data:** the scene's own state.
- **API and events:** none.
- **UI:** the session screen; states: speaker gone.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37100.
- **Acceptance:**
  - [ ] Drop named.
  - [ ] Nothing pretended.
  - [ ] Reason shown.
  - [ ] Phone option works.
  - [ ] Speaker offered again.
- **Test plan:** unit (drop path), manual script (unplug a speaker mid scene).
- **Sources:** our design.
- **Baseline:** no rule covers a speaker that drops off mid scene at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-37102 A scene a second person in that room turns down

- **Parent / sub-features:** child of AMB-37100, children AMB-37102.1 (the other person), AMB-37102.2 (the user), AMB-37102.3 (limits)
- **What it does:** Lets someone in the other room turn the scene down on the speaker, and never lets them change the user's own scene.
- **Rules and edge cases:**
  - 1. A person in the other room turns the volume down there, on the rule in AMB-34100.
  - 2. The app never lets them change the user's own scene, on the rule in AMB-37104.
  - 3. A user who looks sees the volume changed by someone else, on the rule in AMB-37102.
  - 4. The app never changes the scene's own layers for their change, on the rule in AMB-37102.
  - 5. A user who listens there hears the lower level, on the rule in AMB-37100.
  - 6. The app never counts their change as the user's own, on the rule in AMB-37104.
  - 7. A user who wants it back sets the level again, on the rule in AMB-37102.
- **Data:** the scene's own sound.
- **API and events:** none.
- **UI:** the session screen; states: changed elsewhere.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37100.
- **Acceptance:**
  - [ ] Their change works.
  - [ ] Scene untouched.
  - [ ] Change named.
  - [ ] Level heard.
  - [ ] Setting it back works.
- **Test plan:** unit (other person path), manual script (turn the speaker down from the other room).
- **Sources:** our design.
- **Baseline:** no rule covers a second person turning the scene down at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37103 A scene the user sends to two speakers at once

- **Parent / sub-features:** child of AMB-37100, children AMB-37103.1 (the pair), AMB-37103.2 (the user), AMB-37103.3 (limits)
- **What it does:** Plays a scene on two speakers in step, and never lets one run ahead of the other.
- **Rules and edge cases:**
  - 1. Two speakers play a scene in step, on the rule in AMB-34100.
  - 2. The app never lets one speaker run ahead of the other, on the rule in AMB-37104.
  - 3. A user who sends it sees both speakers named, on the rule in AMB-37103.
  - 4. The app never changes the scene's own layers for the pair, on the rule in AMB-37103.
  - 5. A user who walks between them hears one scene, on the rule in AMB-37100.
  - 6. The app never counts the pair as two sessions, on the rule in AMB-37104.
  - 7. A user who sends it to one only sees the other stop, on the rule in AMB-37103.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the session screen; states: two speakers.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37100.
- **Acceptance:**
  - [ ] In step.
  - [ ] Nothing ahead.
  - [ ] Both named.
  - [ ] One scene heard.
  - [ ] One speaker works.
- **Test plan:** unit (pair path), manual script (send a scene to two speakers in two rooms).
- **Sources:** our design.
- **Baseline:** no rule covers a scene sent to two speakers at once at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-37104 What a speaker in another room never changes

- **Parent / sub-features:** child of AMB-37100, children AMB-37104.1 (the limits), AMB-37104.2 (the user), AMB-37104.3 (limits)
- **What it does:** Keeps a speaker a place the sound goes, and never a change to the scene, the session or the user's own settings.
- **Rules and edge cases:**
  - 1. A speaker never changes the scene's own layers, on the rule in AMB-37104.
  - 2. A speaker never changes the session's own length, on the rule in AMB-37104.
  - 3. A speaker never changes the user's own volume, on the rule in AMB-37104.
  - 4. A speaker never changes the user's own history of sessions, on the rule in AMB-37104.
  - 5. A speaker never changes another device's own session, on the rule in AMB-37104.
  - 6. A speaker never changes the phone's own sound settings, on the rule in AMB-37104.
  - 7. A speaker never changes the user's own reminders, on the rule in AMB-37104.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any speaker.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for sound output.
- **Dependencies:** AMB-37100.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Length kept.
  - [ ] Volume kept.
  - [ ] History kept.
  - [ ] Reminders kept.
- **Test plan:** unit (no stored change), manual script (send a scene to a speaker and compare the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a speaker in another room never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
