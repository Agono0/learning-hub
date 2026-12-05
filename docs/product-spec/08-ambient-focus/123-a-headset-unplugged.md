# 08.123 Ambient focus: a headset unplugged

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's sound runs through `apps/web/src/lib/audio-engine.ts` and the scene's own graph through `apps/web/src/lib/audio-graph.ts`. A scene's volume is AMB-9600 and the chime is AMB-11100.

### AMB-12300 A session that moves from a headset to the phone's speaker

- **Parent / sub-features:** child of AMB-9600, children AMB-12300.1 (the sound), AMB-12300.2 (the volume), AMB-12300.3 (limits)
- **What it does:** Keeps a session's sound going when the device switches from a headset to its own speaker, at the phone's own level.
- **Rules and edge cases:**
  - 1. A session keeps playing when a headset is unplugged and the app never stops it for the switch.
  - 2. The sound goes to the phone's speaker at the phone's own level and the app never raises a scene's volume for the switch.
  - 3. The app never pauses a session for the switch and never ends one.
  - 4. A session's own volume setting stays as the user set it, on the rule in AMB-9600.
  - 5. The app never shows a line about the switch.
  - 6. The app never asks the user to plug the headset back in.
  - 7. A session's time keeps counting through the switch, on the rule in AMB-11700.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-9600.
- **Acceptance:**
  - [ ] Sound keeps going.
  - [ ] Phone's own level.
  - [ ] Session not paused.
  - [ ] Volume setting kept.
  - [ ] No line shown.
- **Test plan:** device check with a headset, unit (volume after a switch).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` drives the app's sound at commit 37105ab and carries no rule for a device switch.
- **Arabic and RTL:** Direction independent.

### AMB-12301 A chime when the headset comes out

- **Parent / sub-features:** child of AMB-12300, children AMB-12301.1 (the chime), AMB-12301.2 (the end), AMB-12301.3 (limits)
- **What it does:** Keeps the chime from sounding louder than the user expects when it moves to the speaker.
- **Rules and edge cases:**
  - 1. A chime plays at the level the device gives it and the app never raises its own level for the switch.
  - 2. The app never plays a chime twice because the sound moved.
  - 3. A session that ends during a switch plays its chime once, on the rule in AMB-12001.
  - 4. The app never delays a chime to wait for a switch.
  - 5. The app never skips a chime because the headset came out.
  - 6. The app never plays a chime to announce the switch itself.
  - 7. The app never changes the chime's own sound for the speaker.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-12300.
- **Acceptance:**
  - [ ] One chime.
  - [ ] Level not raised.
  - [ ] Not delayed.
  - [ ] Not skipped.
  - [ ] No chime for the switch.
- **Test plan:** device check of a chime during a switch.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` carries `playChime` at commit 37105ab and nothing ties it to a device switch.
- **Arabic and RTL:** Direction independent.

### AMB-12302 A session that starts with no sound output

- **Parent / sub-features:** child of AMB-12300, children AMB-12302.1 (the start), AMB-12302.2 (the words), AMB-12302.3 (limits)
- **What it does:** Starts a session when the device has no sound output at all, without a warning.
- **Rules and edge cases:**
  - 1. A device with no sound output still starts a session and the app never blocks it.
  - 2. The session keeps its own time, on the rule in AMB-11700.
  - 3. The app never shows a line about missing sound and never asks for a device.
  - 4. The app never asks for a permission to play sound at a session's start.
  - 5. A session that starts with no output records the scene the user chose, on the rule in AMB-12002.
  - 6. The app never switches to the silent scene for the user, on the rule in AMB-11802.
  - 7. The app never retries the sound on its own.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-12300.
- **Acceptance:**
  - [ ] Session starts.
  - [ ] Time counts.
  - [ ] No line about sound.
  - [ ] No permission asked.
  - [ ] Scene kept as chosen.
- **Test plan:** unit (start with no output), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a device with no sound output at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12303 A volume the user set for a headset

- **Parent / sub-features:** child of AMB-12300, children AMB-12303.1 (the setting), AMB-12303.2 (the speaker), AMB-12303.3 (limits)
- **What it does:** Keeps a scene's own volume from carrying a headset level onto the phone's speaker.
- **Rules and edge cases:**
  - 1. A scene's own volume is the app's setting and the device's level is the phone's, and the app never mixes the two.
  - 2. The app never raises the phone's own level and never asks for control of it.
  - 3. A user who set a low volume for a headset hears the same app setting on the speaker.
  - 4. The app never keeps a second volume for the speaker.
  - 5. The app never shows a volume figure, on the rule in AMB-9600.
  - 6. A user who changes the volume during a session changes it for the next one too, on the rule in AMB-12002.
  - 7. The app never resets a scene's volume when a headset comes out.
- **Data:** sessions, scenes.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-12300.
- **Acceptance:**
  - [ ] Two levels kept apart.
  - [ ] Phone's level untouched.
  - [ ] One app setting.
  - [ ] No second volume.
  - [ ] Volume not reset.
- **Test plan:** unit (scene volume across a switch), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` carries the scene's own graph at commit 37105ab and no rule separates the app's volume from the device's.
- **Arabic and RTL:** Direction independent.

### AMB-12304 What a switch never does

- **Parent / sub-features:** child of AMB-12300, children AMB-12304.1 (no permission), AMB-12304.2 (no report), AMB-12304.3 (limits)
- **What it does:** Keeps a device switch out of the app's own messages and records.
- **Rules and edge cases:**
  - 1. The app never asks for a permission to read which output a device uses.
  - 2. The app never counts switches and never reports one.
  - 3. The app never records which output a session played through.
  - 4. The app never shows a line about a headset anywhere.
  - 5. The app never changes a session's length because the output changed.
  - 6. The app never warns that a scene may be heard by others on a speaker.
  - 7. The help states in one sentence that the app plays through whatever output the device uses.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-12300.
- **Acceptance:**
  - [ ] No permission asked.
  - [ ] No counts.
  - [ ] No output recorded.
  - [ ] No warning.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the permission list.
- **Sources:** our design.
- **Baseline:** `[ ]` no output permission is asked at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
