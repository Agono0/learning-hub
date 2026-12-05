# 08.62 Ambient focus: scene audio in a car

Repo checked at commit 41e4bca9. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `audio-graph.ts` and the volume safety code. Everything below is our design unless a Sources line says otherwise. Headphone buttons are AMB-5500s and volume safety is AMB-2400s; this covers the phone connected to a car system.

### AMB-6000 What the app does when the car takes over the audio

- **Parent / sub-features:** child of AMB-2000, children AMB-6000.1 (output), AMB-6000.2 (session), AMB-6000.3 (limits)
- **What it does:** Keeps a session sane when the phone hands its audio to a car, since the volume and the room are not what the app assumed.
- **Rules and edge cases:**
  - 1. A car connection is treated as a new output, and the session keeps running with its elapsed time.
  - 2. The scene's level is set from the volume safety limit for a new output, not from the phone speaker's level (AMB-2400 rule 3).
  - 3. The session screen states that the output changed and that the level was set for it, in one line.
  - 4. The app never raises the level on its own to overcome road noise.
  - 5. Where the car takes the audio and the phone stops playing, the session keeps counting and the gap is reported as AMB-5701 describes.
  - 6. A test asserts a car connection applies the safety limit and that the session keeps its elapsed time.
  - 7. A test asserts no automatic level raise.
- **Data:** output device, session state.
- **API and events:** none.
- **UI:** an output line.
- **Repo placement:** audio engine, focus session.
- **Dependencies:** AMB-2000, AMB-2400.
- **Acceptance:**
  - [ ] Treated as a new output.
  - [ ] Safety limit applied.
  - [ ] Session keeps running.
  - [ ] Never raises the level.
- **Test plan:** unit (output change), manual check in a car.
- **Sources:** our design.
- **Baseline:** `[ ]` no car output rule.
- **Arabic and RTL:** The line is translated.

### AMB-6001 A call over the car system

- **Parent / sub-features:** child of AMB-6000, children AMB-6001.1 (pause), AMB-6001.2 (after), AMB-6001.3 (limits)
- **What it does:** Keeps a hands free call from being mixed into the scene or counted as focus time.
- **Rules and edge cases:**
  - 1. A call over the car system pauses the scene and the timer, as AMB-5502 rule 1 describes for any call.
  - 2. The scene never plays under a call, since the person on the other end would hear it.
  - 3. After the call, the session stays paused until the user resumes it.
  - 4. Where the car resumes media automatically after a call, the app still shows the paused state and the sound starts only on the user's resume.
  - 5. A test asserts the scene does not play during a call.
  - 6. A test asserts the session stays paused after the call ends.
  - 7. A test asserts an automatic media resume does not restart the soundscape without a user action.
- **Data:** call state, session state.
- **API and events:** none.
- **UI:** the paused session.
- **Repo placement:** focus session.
- **Dependencies:** AMB-6000, AMB-5502.
- **Acceptance:**
  - [ ] Paused by a call.
  - [ ] Never plays under a call.
  - [ ] Stays paused after.
  - [ ] Auto resume does not restart sound.
- **Test plan:** unit (call path), manual car check.
- **Sources:** our design.
- **Baseline:** `[ ]` no car call rule.
- **Arabic and RTL:** Not applicable.

### AMB-6002 The car's own volume and the app's level

- **Parent / sub-features:** child of AMB-6000, children AMB-6002.1 (two levels), AMB-6002.2 (limits), AMB-6002.3 (wording)
- **What it does:** Keeps the app from fighting the car's volume knob, which the user can see and reach.
- **Rules and edge cases:**
  - 1. The car's volume and the app's own level are separate, and the app never changes the car's volume.
  - 2. The app's level starts at the safety limit on a new output and is then the user's to change in the app.
  - 3. The session screen states the app's level as a number, so a user can tell the two apart.
  - 4. No copy says the app sets the car's volume or matches it to the phone.
  - 5. The app never asks the user to turn the car's volume up or down.
  - 6. A test asserts the app never writes the system volume.
  - 7. A test asserts no string refers to setting the car's volume.
- **Data:** app level, output device.
- **API and events:** none.
- **UI:** the level control.
- **Repo placement:** audio engine.
- **Dependencies:** AMB-6000.
- **Acceptance:**
  - [ ] Two levels kept separate.
  - [ ] App never changes system volume.
  - [ ] Level shown as a number.
  - [ ] No matching claim.
- **Test plan:** unit (no system volume write), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule separating the two levels.
- **Arabic and RTL:** Numbers use locale digits.

### AMB-6003 A session started from the car screen

- **Parent / sub-features:** child of AMB-6000, children AMB-6003.1 (controls), AMB-6003.2 (safety), AMB-6003.3 (limits)
- **What it does:** Keeps a session started from a car screen possible and safe, since the driver is not looking at the phone.
- **Rules and edge cases:**
  - 1. Where the platform offers the app on a car screen, one action starts the last scene used, and the app states which scene that is.
  - 2. Nothing is typed, chosen from a list or scrolled on a car screen, and the scene choice is the last one used.
  - 3. A session started from a car screen applies the safety limit for the car output.
  - 4. No task, note or reflection can be entered from a car screen, since those need reading and typing.
  - 5. Where the platform does not offer the app on a car screen, nothing about the app appears there and the app makes no claim that it does.
  - 6. A test asserts one action starts the last scene and that no typing surface exists.
  - 7. A test asserts the safety limit applies.
- **Data:** last scene used.
- **API and events:** none.
- **UI:** one action on a car screen.
- **Repo placement:** focus session.
- **Dependencies:** AMB-6000.
- **Acceptance:**
  - [ ] One action, last scene.
  - [ ] No typing or lists.
  - [ ] Safety limit applied.
  - [ ] No claim where unsupported.
- **Test plan:** unit (start path), manual car check.
- **Sources:** our design.
- **Baseline:** `[ ]` no car screen rule.
- **Arabic and RTL:** The scene name renders in its own direction.

### AMB-6004 What car support does not promise

- **Parent / sub-features:** child of AMB-6000, children AMB-6004.1 (no integration claim), AMB-6004.2 (wording), AMB-6004.3 (limits)
- **What it does:** States that car support depends on the phone and the car, and that the app makes no claim about safety while driving.
- **Rules and edge cases:**
  - 1. No copy claims a partnership with a car maker or a car platform.
  - 2. No copy claims the app is safe to use while driving, and the help states that a session should be started before driving.
  - 3. No copy promises that a car screen shows the app.
  - 4. There is no in car mode setting, no simplified car layout inside the app and no driving detection.
  - 5. No copy claims the scene helps with tiredness or keeps a driver alert.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no partnership, driving safety or alertness claim exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-6000.
- **Acceptance:**
  - [ ] No partnership claim.
  - [ ] No driving safety claim.
  - [ ] No car screen promise.
  - [ ] No alertness claim.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
