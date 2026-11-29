# 08.57 Ambient focus: headphone and media buttons during a session

Repo checked at commit a51a9b1e. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `audio-graph.ts` and `packages/core/src/focus-soundscape.ts`. Everything below is our design unless a Sources line says otherwise. System volume keys are AMB-2004; this covers the buttons on headphones and the platform's media controls.

### AMB-5500 What a headphone button does

- **Parent / sub-features:** child of AMB-2004, children AMB-5500.1 (actions), AMB-5500.2 (scope), AMB-5500.3 (limits)
- **What it does:** Maps the buttons a user has on their headphones to the two things they would want during a session, and nothing else.
- **Rules and edge cases:**
  - 1. A single press pauses a running session, and a second press resumes it.
  - 2. A double press does nothing, since it usually means skip track and there are no tracks here.
  - 3. A long press does nothing, since it usually invokes a voice assistant and the app does not take that over.
  - 4. Volume buttons change the device's volume and never the app's own level, which is separate (AMB-4500 rule 4).
  - 5. A press while no session is running does nothing at all, and never starts one.
  - 6. The mapping applies only while a session is running and only through the platform's media session, so no button is intercepted when the app is not playing.
  - 7. A test asserts a single press toggles pause and a double press leaves state unchanged.
- **Data:** media session state.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** audio engine, focus session.
- **Dependencies:** AMB-2004.
- **Acceptance:**
  - [ ] Single press toggles pause.
  - [ ] Double and long press do nothing.
  - [ ] Volume keys change device volume only.
  - [ ] Nothing happens with no session.
- **Test plan:** unit (press mapping), manual check with headphones.
- **Sources:** our design.
- **Baseline:** `[ ]` no media button mapping.
- **Arabic and RTL:** Not applicable.

### AMB-5501 The platform's media controls

- **Parent / sub-features:** child of AMB-5500, children AMB-5501.1 (shown), AMB-5501.2 (state), AMB-5501.3 (limits)
- **What it does:** Keeps the platform's now playing surface honest about what is playing, since it is visible outside the app.
- **Rules and edge cases:**
  - 1. The now playing surface shows the scene name and the app's name, and nothing about the session's task or notes.
  - 2. It shows pause or resume as its only transport action, with no next or previous.
  - 3. The progress shown is the session's elapsed time against its planned length, and it never implies a track.
  - 4. Ending a session clears the now playing surface rather than leaving a paused item behind.
  - 5. A session note or task title never appears there, since a lock screen is visible to anyone nearby (AMB-2201 is the shared screen equivalent).
  - 6. A test asserts the now playing metadata contains the scene name and no note or task text.
  - 7. A test asserts the surface is cleared on session end.
- **Data:** media metadata.
- **API and events:** none.
- **UI:** the platform's now playing surface.
- **Repo placement:** audio engine, focus session.
- **Dependencies:** AMB-5500.
- **Acceptance:**
  - [ ] Scene name and app name only.
  - [ ] Pause or resume only.
  - [ ] Elapsed against planned, no track implication.
  - [ ] Cleared on end.
- **Test plan:** unit (metadata contents), manual check on a lock screen.
- **Sources:** our design.
- **Baseline:** `[ ]` no metadata rules.
- **Arabic and RTL:** The scene name renders in its own direction.

### AMB-5502 A call arrives during a session

- **Parent / sub-features:** child of AMB-5500, children AMB-5502.1 (pause), AMB-5502.2 (resume), AMB-5502.3 (limits)
- **What it does:** Keeps a phone call from being drowned out or from ending a session, since a call is not the user's choice.
- **Rules and edge cases:**
  - 1. A call pauses the soundscape and the session timer, and the session screen states that a call paused it.
  - 2. The pause is treated as a pause for time accounting (AMB-4000 rule 2), so call time is not focused time.
  - 3. The session resumes only when the user resumes it, never automatically when the call ends.
  - 4. The scene's state is kept, and sound fades in over 300 milliseconds on resume.
  - 5. If the call ends and the app is in the background, the session stays paused and says so on return.
  - 6. No copy says the session continues during a call.
  - 7. A test asserts call time is excluded and resume is manual.
- **Data:** pause reason.
- **API and events:** none.
- **UI:** a call pause line.
- **Repo placement:** focus session, audio engine.
- **Dependencies:** AMB-5500, AMB-2003.
- **Acceptance:**
  - [ ] Paused by a call.
  - [ ] Call time excluded.
  - [ ] Manual resume only.
  - [ ] Fade in on resume.
- **Test plan:** unit (pause reason), manual call check.
- **Sources:** our design.
- **Baseline:** `[ ]` no call handling rule.
- **Arabic and RTL:** The line is translated.

### AMB-5503 Bluetooth headphones connecting and disconnecting

- **Parent / sub-features:** child of AMB-5500, children AMB-5503.1 (connect), AMB-5503.2 (disconnect), AMB-5503.3 (limits)
- **What it does:** Keeps the sound where the user expects it when a headset comes or goes mid session.
- **Rules and edge cases:**
  - 1. Connecting a headset during a session moves the sound to it, and the session screen states the output changed.
  - 2. Disconnecting a headset during a session keeps playing through the device speaker, unless the device is on silent (AMB-4501 rule 1).
  - 3. The app never pauses a session because a headset disconnected, since the user may be switching devices deliberately.
  - 4. The output change is recorded in the session's diagnostics only, not in the session record.
  - 5. A rapid connect and disconnect does not restart the soundscape or reset the timer.
  - 6. No copy says the app chooses an output for you.
  - 7. A test asserts a disconnect keeps the session running and moves the sound.
- **Data:** output device state.
- **API and events:** none.
- **UI:** an output change line.
- **Repo placement:** audio engine.
- **Dependencies:** AMB-5500, AMB-2001.
- **Acceptance:**
  - [ ] Connect moves the sound.
  - [ ] Disconnect falls back to the speaker.
  - [ ] Never pauses for a disconnect.
  - [ ] No restart on rapid changes.
- **Test plan:** unit (output change), manual headset check.
- **Sources:** our design.
- **Baseline:** `[ ]` no output change rules.
- **Arabic and RTL:** The line is translated.

### AMB-5504 What button handling does not promise

- **Parent / sub-features:** child of AMB-5500, children AMB-5504.1 (no promises), AMB-5504.2 (wording), AMB-5504.3 (limits)
- **What it does:** States that button behaviour depends on the device and the platform, since the app cannot control every headset.
- **Rules and edge cases:**
  - 1. No copy promises that every headset's buttons work, since a device may send nothing to the app.
  - 2. No copy promises that a press is instant, since the platform routes it.
  - 3. The help states that single press pauses and that other presses are left to the device, in one sentence.
  - 4. No copy offers to remap a headset button.
  - 5. No copy says the app controls the lock screen's buttons.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no string promises button support on all devices.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-5500.
- **Acceptance:**
  - [ ] No all devices promise.
  - [ ] No instant promise.
  - [ ] Mapping stated in one sentence.
  - [ ] No remapping offer.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
