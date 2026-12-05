# 08.204 Ambient focus: a session on a device set to silent

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Audio focus is AMB-2000, the volume keys are AMB-2004, and the app's own notifications are AMB-18700.

### AMB-20400 A session on a device set to silent

- **Parent / sub-features:** child of AMB-2000, children AMB-20400.1 (the silent device), AMB-20400.2 (the user), AMB-20400.3 (limits)
- **What it does:** Keeps a session's clock right on a device set to silent, and never tells the user the scene is playing when they cannot hear it.
- **Rules and edge cases:**
  - 1. A session on a silent device keeps its clock running and the app never pauses it because nothing can be heard.
  - 2. The app never turns the device's own silent setting off to play a scene.
  - 3. The app never says the scene is playing when the device's own setting keeps it quiet.
  - 4. The session's record holds the time the user focused and the app never marks it as silent.
  - 5. The app never ends a session because the device is silent, on the rule in AMB-17800.
  - 6. The app never asks the user to turn the sound on.
  - 7. A device that leaves silent mode plays the scene from where the session has reached and the app never restarts it, on the rule in AMB-19501.
- **Data:** the session's own spent time.
- **API and events:** none.
- **UI:** the session screen; states: audible, silent.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the clock; `apps/web/src/lib/audio-engine.ts` for playback.
- **Dependencies:** AMB-2000.
- **Acceptance:**
  - [ ] Clock keeps running.
  - [ ] Device setting untouched.
  - [ ] Nothing claimed.
  - [ ] Record right.
  - [ ] Nothing asked.
- **Test plan:** unit (session on a silent device), manual script (run a session with the device on silent).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the clock at commit 37105ab and no rule covers a device set to silent.
- **Arabic and RTL:** Direction independent.

### AMB-20401 The app's own chime on a silent device

- **Parent / sub-features:** child of AMB-20400, children AMB-20401.1 (the chime), AMB-20401.2 (the user), AMB-20401.3 (limits)
- **What it does:** Keeps the app's own sounds from playing on a device set to silent, while the session's own clock runs on.
- **Rules and edge cases:**
  - 1. The app's own chime at the end of a session is silent on a silent device and the app never forces it through.
  - 2. The session's end is still shown on screen and the app never depends on the chime to say the session is over, on the rule in AMB-9200.
  - 3. The app never plays a chime for a reminder on a silent device, on the rule in AMB-18700.
  - 4. The app never asks for the device's own sound permission to play a chime.
  - 5. The app never plays a chime a second time when the device leaves silent mode.
  - 6. The app never uses a vibration in place of a chime on its own.
  - 7. A chime the user turned off stays off whether the device is silent or not.
- **Data:** none.
- **API and events:** none.
- **UI:** the end of a session; states: silent device, audible.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the app's own sounds; `apps/web/src/lib/use-global-timer.tsx` for the session's end.
- **Dependencies:** AMB-20400.
- **Acceptance:**
  - [ ] Chime silent.
  - [ ] End shown on screen.
  - [ ] Nothing asked.
  - [ ] No repeat chime.
  - [ ] Off stays off.
- **Test plan:** unit (chime on a silent device), manual script (end a session with the device on silent).
- **Sources:** our design.
- **Baseline:** no rule covers the app's own chime on a silent device at commit 37105ab; sounds play through `apps/web/src/lib/audio-engine.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-20402 A scene the user cannot hear

- **Parent / sub-features:** child of AMB-20400, children AMB-20402.1 (the scene), AMB-20402.2 (the user), AMB-20402.3 (limits)
- **What it does:** Says once, where the user starts a session, that the device's own setting can keep a scene quiet, and never says it again.
- **Rules and edge cases:**
  - 1. The app says once that a device's own silent setting can keep a scene quiet and the app never repeats the line at every session.
  - 2. The line sits where the user starts a session and the app never shows it inside the scene itself.
  - 3. The app never shows the line to a user whose scene plays.
  - 4. The app never guesses whether the device is silent and never reads the device's own setting.
  - 5. The app never shows the line in a session's own record.
  - 6. The app never turns the line into a warning or a fix button.
  - 7. A user who has seen the line never sees it again, on any device.
- **Data:** none.
- **API and events:** none.
- **UI:** the start screen; states: line shown once.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for playback; the start screen in `apps/web/src/components`.
- **Dependencies:** AMB-20400.
- **Acceptance:**
  - [ ] Said once.
  - [ ] Not in the scene.
  - [ ] Not in the record.
  - [ ] No warning.
  - [ ] Never again.
- **Test plan:** unit (line shown once), manual script (start two sessions on a silent device).
- **Sources:** our design.
- **Baseline:** no rule covers a line about a silent device at commit 37105ab.
- **Arabic and RTL:** The line follows the app's own direction.

### AMB-20403 A device whose silent switch the app cannot read

- **Parent / sub-features:** child of AMB-20400, children AMB-20403.1 (the switch), AMB-20403.2 (the user), AMB-20403.3 (limits)
- **What it does:** Keeps the app working on a device that does not tell it about its own silent switch, and never claims to know whether the scene is audible.
- **Rules and edge cases:**
  - 1. A device that does not report its own silent setting plays the scene as the device allows and the app never assumes either state.
  - 2. The app never says the scene is audible and never says it is silent.
  - 3. The app never asks the user to check the device's own switch.
  - 4. A session on such a device records its time the same way as any other, on the rule in AMB-20400.
  - 5. The app never reads the device's own hardware setting by another name to find out.
  - 6. The app never changes the scene's volume to work around a setting it cannot see.
  - 7. The app never shows a different screen on such a device.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: unknown setting.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for playback.
- **Dependencies:** AMB-20400.
- **Acceptance:**
  - [ ] Plays as the device allows.
  - [ ] Nothing claimed.
  - [ ] Nothing asked.
  - [ ] Record the same.
  - [ ] Volume untouched.
- **Test plan:** unit (no silent setting reported), manual script (run a session on a device that does not report its switch).
- **Sources:** our design.
- **Baseline:** no rule covers a device that does not report its silent switch at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-20404 The volume key on a silent device

- **Parent / sub-features:** child of AMB-20400, children AMB-20404.1 (the key), AMB-20404.2 (the user), AMB-20404.3 (limits)
- **What it does:** Keeps the device's volume keys working as the device means them on a silent device, and never turns the scene's own volume into the device's.
- **Rules and edge cases:**
  - 1. A volume key pressed on a silent device changes the device's own volume and the app never takes that press for the scene's own setting, on the rule in AMB-2004.
  - 2. The app never raises the device's volume on its own when a session starts.
  - 3. The app never shows the scene's volume as changed when only the device's own changed.
  - 4. The scene keeps its own volume for the next session whatever the key did.
  - 5. The app never blocks the volume key during a session.
  - 6. A key that raises the device's volume while the device is silent plays nothing and the app never says so.
  - 7. The app never records a key press, on the rule in AMB-20400.
- **Data:** the scene's own volume setting.
- **API and events:** none.
- **UI:** the session screen; states: key pressed, not pressed.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the device's own volume; `packages/core/src/focus-soundscape.ts` for the scene's.
- **Dependencies:** AMB-20400, AMB-2004.
- **Acceptance:**
  - [ ] Device volume changed only.
  - [ ] Nothing raised on its own.
  - [ ] Scene setting kept.
  - [ ] Key never blocked.
  - [ ] Nothing recorded.
- **Test plan:** unit (key handling), manual script (press the volume key during a session on a silent device).
- **Sources:** our design.
- **Baseline:** no rule covers the volume key on a silent device at commit 37105ab; the volume keys are AMB-2004.
- **Arabic and RTL:** Direction independent.
