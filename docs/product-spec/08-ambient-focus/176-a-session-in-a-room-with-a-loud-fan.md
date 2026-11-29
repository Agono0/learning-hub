# 08.176 Ambient focus: a session in a room with a loud fan

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Setting a scene's volume is AMB-9600 and the silent scene is AMB-11600. Volume is applied in `apps/web/src/lib/audio-engine.ts`.

### AMB-17600 A session in a room with a loud fan

- **Parent / sub-features:** child of AMB-9600, children AMB-17600.1 (the room), AMB-17600.2 (the volume), AMB-17600.3 (limits)
- **What it does:** Keeps a user's own volume when the room around them is loud.
- **Rules and edge cases:**
  - 1. A session in a loud room plays at the user's own volume and the app never raises it to cover the noise.
  - 2. The app never listens to the room and the app never measures how loud it is.
  - 3. The app never suggests a higher volume in a line.
  - 4. The app keeps the scene's own sound unchanged by the room.
  - 5. The app records the session and its length as usual, on the rule in AMB-4000.
  - 6. The app never shows a line about noise.
  - 7. The app keeps the user's volume for the next session where they set it.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: playing.
- **Repo placement:** web audio `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-9600, AMB-4000.
- **Acceptance:**
  - [ ] Own volume used.
  - [ ] Room never measured.
  - [ ] No volume suggestion.
  - [ ] Session recorded.
  - [ ] Volume kept for the next session.
- **Test plan:** unit (volume applied as set), manual script (run a session beside a fan and check the volume).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` applies a scene's volume at commit 37105ab and no rule covers a loud room.
- **Arabic and RTL:** Direction independent.

### AMB-17601 A session where the user turns the volume all the way down

- **Parent / sub-features:** child of AMB-17600, children AMB-17601.1 (the volume), AMB-17601.2 (the session), AMB-17601.3 (limits)
- **What it does:** Keeps a session silent when the user sets the volume to nothing.
- **Rules and edge cases:**
  - 1. A session whose volume the user sets to nothing runs silent and the app never ends it.
  - 2. The app never raises the volume back after a session ends.
  - 3. The app keeps the session's own length and record, on the rule in AMB-13600.
  - 4. The app never plays the end chime louder than the user's setting, on the rule in AMB-11100.
  - 5. The app never shows a line about a silent session.
  - 6. The app keeps the user's habit day marked, on the rule in AMB-13200.
  - 7. A user who raises the volume during a session hears the scene at once.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: silent, sound.
- **Repo placement:** web audio `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-17600, AMB-13600, AMB-11100.
- **Acceptance:**
  - [ ] Session runs silent.
  - [ ] Volume not raised after.
  - [ ] Record kept.
  - [ ] Chime follows the setting.
  - [ ] Raising the volume works at once.
- **Test plan:** unit (zero volume), manual script (run a session with the volume at zero and raise it mid session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a volume set to nothing at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17602 A room where someone else is talking

- **Parent / sub-features:** child of AMB-17600, children AMB-17602.1 (the voices), AMB-17602.2 (the session), AMB-17602.3 (limits)
- **What it does:** Keeps the app from reacting to voices it hears in the room.
- **Rules and edge cases:**
  - 1. A session where people talk in the room keeps its own scene and the app never pauses for a voice.
  - 2. The app never opens the microphone during a session.
  - 3. The app never asks for a microphone permission for a session.
  - 4. The app never shows a line about voices in the room.
  - 5. The app keeps the session's own length.
  - 6. The app never shows the user's session to anyone else in the room.
  - 7. A phone call that interrupts the sound follows the rule in AMB-11800 and the app never ends the session for it.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: playing.
- **Repo placement:** web audio `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-17600, AMB-11800.
- **Acceptance:**
  - [ ] Scene kept.
  - [ ] No microphone.
  - [ ] No permission asked.
  - [ ] Length kept.
  - [ ] Session not ended by a call.
- **Test plan:** unit (no microphone use), manual script (run a session while people talk nearby).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers voices in the room at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17603 A session where the user wears headphones

- **Parent / sub-features:** child of AMB-17600, children AMB-17603.1 (the headphones), AMB-17603.2 (the volume), AMB-17603.3 (limits)
- **What it does:** Keeps the scene's sound at the user's volume when headphones are connected or removed.
- **Rules and edge cases:**
  - 1. A session with headphones connected plays at the user's own volume and the app never raises it for headphones.
  - 2. Headphones removed mid session keep the session running and the app never pauses it.
  - 3. The app keeps the scene's own sound and its place in it.
  - 4. The app never changes the device's own headphone volume.
  - 5. The app never shows a line about headphones.
  - 6. The app keeps the session's own length through the change.
  - 7. A session on a device with no headphones plays through its own speaker on the same rule, on the rule in AMB-17300.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: headphones, speaker.
- **Repo placement:** web audio `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-17600, AMB-17300.
- **Acceptance:**
  - [ ] Own volume used.
  - [ ] Session kept on removal.
  - [ ] Scene place kept.
  - [ ] Device volume untouched.
  - [ ] No line shown.
- **Test plan:** unit (output change), manual script (run a session and unplug headphones).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a change of output during a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17604 What a loud room never makes the app do

- **Parent / sub-features:** child of AMB-17600, children AMB-17604.1 (no measuring), AMB-17604.2 (no report), AMB-17604.3 (limits)
- **What it does:** Keeps the app from listening, adjusting or reporting on the room.
- **Rules and edge cases:**
  - 1. A room's noise never makes the app change the user's volume or the app's own settings.
  - 2. The app never listens through a microphone and the app never stores a sound from the room.
  - 3. The app never reports where a user runs sessions or how loud it was there.
  - 4. The app never tells a focus partner that a user's room was loud, on the rule in AMB-3600.
  - 5. The app never plays a louder scene to cover a room.
  - 6. The app never asks the user to move somewhere quieter.
  - 7. The help states in one sentence that the app does not listen to the room.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-17600, AMB-3600.
- **Acceptance:**
  - [ ] Volume unchanged.
  - [ ] No listening.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (run a session in a noisy room and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a loud room may not make the app do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
