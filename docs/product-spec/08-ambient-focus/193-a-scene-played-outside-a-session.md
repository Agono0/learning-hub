# 08.193 Ambient focus: a scene played outside a session

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What the first play does is AMB-5900 and a session that survives a restart is AMB-4700. Scenes play through `apps/web/src/lib/audio-engine.ts`.

### AMB-19300 A scene played outside a session

- **Parent / sub-features:** child of AMB-5900, children AMB-19300.1 (the scene), AMB-19300.2 (the user), AMB-19300.3 (limits)
- **What it does:** Lets a user hear a scene before or after a session without recording anything.
- **Rules and edge cases:**
  - 1. A scene the user plays outside a session leaves no session record and the app never counts it as one, on the rule in AMB-4000.
  - 2. The app plays the scene at the user's own volume.
  - 3. The app never marks a habit day for a scene played outside a session, on the rule in AMB-13200.
  - 4. The app never starts a timer for it.
  - 5. The app never shows a line about a preview.
  - 6. The app keeps the scene's own place in the list.
  - 7. A user who starts a session while a scene plays keeps the same sound and starts the timer.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list; states: playing outside a session.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-5900, AMB-4000, AMB-13200.
- **Acceptance:**
  - [ ] No record made.
  - [ ] Own volume used.
  - [ ] No day marked.
  - [ ] No timer started.
  - [ ] Session keeps the sound.
- **Test plan:** unit (scene without a session), manual script (play a scene and check the record).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` plays a scene at commit 37105ab and no rule covers a scene played outside a session.
- **Arabic and RTL:** Direction independent.

### AMB-19301 A scene left playing when the user puts the phone away

- **Parent / sub-features:** child of AMB-19300, children AMB-19301.1 (the leaving), AMB-19301.2 (the sound), AMB-19301.3 (limits)
- **What it does:** Keeps a scene played outside a session from running on for hours unseen.
- **Rules and edge cases:**
  - 1. A scene played outside a session stops when the user leaves the app and the app never keeps it playing.
  - 2. The app stops the sound when the device's own screen turns off.
  - 3. The app never starts the sound again on its own.
  - 4. The app never shows a line about a scene that stopped.
  - 5. The app keeps the user's own volume for the next play.
  - 6. The app never keeps a scene playing after a session it was played in ends.
  - 7. A user who comes back finds the scene stopped and ready to play again.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list; states: stopped.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-19300.
- **Acceptance:**
  - [ ] Stops on leaving.
  - [ ] Stops when the screen turns off.
  - [ ] No restart alone.
  - [ ] Volume kept.
  - [ ] Ready to play again.
- **Test plan:** unit (scene stop), manual script (play a scene and close the app).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a scene left playing after the user leaves at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-19302 A scene played outside a session on two devices

- **Parent / sub-features:** child of AMB-19300, children AMB-19302.1 (the second device), AMB-19302.2 (the sound), AMB-19302.3 (limits)
- **What it does:** Keeps two devices from playing the same scene at once without the user knowing.
- **Rules and edge cases:**
  - 1. A scene played on one device stays on that device and the app never starts it on another.
  - 2. The app keeps each device's own volume apart.
  - 3. The app never stops one device's scene for the other's.
  - 4. The app never shows a line about another device.
  - 5. The app keeps the scene's own place in each device's list.
  - 6. A user who starts a session on one device leaves the other device's scene as it was, on the rule in AMB-5600.
  - 7. A device that is offline keeps its own scene playing until the user stops it.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list; states: two devices.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-19300, AMB-5600.
- **Acceptance:**
  - [ ] Sound stays on its device.
  - [ ] Volumes apart.
  - [ ] No stopping across devices.
  - [ ] Place kept.
  - [ ] Offline device keeps playing.
- **Test plan:** unit (two devices), manual script (play a scene on two devices at once).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a scene played on two devices outside a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-19303 A scene played outside a session with no network

- **Parent / sub-features:** child of AMB-19300, children AMB-19303.1 (the network), AMB-19303.2 (the scene), AMB-19303.3 (limits)
- **What it does:** Keeps a scene the user already has playable with no connection.
- **Rules and edge cases:**
  - 1. A scene whose sound is on the device plays with no network and the app never holds it for a connection, on the rule in AMB-18500.
  - 2. A scene whose sound is not on the device shows one line and the app never shows a broken control, on the rule in AMB-18502.
  - 3. The app never downloads the sound while the user listens to another.
  - 4. The app never shows a line about a network.
  - 5. The app keeps the user's own volume for the scene.
  - 6. The app never starts a session on a scene with no sound.
  - 7. A user who opens the app on a network later finds the scene ready.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene list; states: offline.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-19300, AMB-18500, AMB-18502.
- **Acceptance:**
  - [ ] Local sound plays.
  - [ ] One line for a missing sound.
  - [ ] No download while listening.
  - [ ] Volume kept.
  - [ ] Scene ready later.
- **Test plan:** unit (offline play), manual script (play a scene with the network off).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a scene played with no network outside a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-19304 What a scene outside a session never does

- **Parent / sub-features:** child of AMB-19300, children AMB-19304.1 (no record), AMB-19304.2 (no report), AMB-19304.3 (limits)
- **What it does:** Keeps a scene played outside a session from marking a day, counting as a session or reaching anyone.
- **Rules and edge cases:**
  - 1. A scene played outside a session never marks a habit day or a streak, on the rule in AMB-11900.
  - 2. The app never counts it as a session or as a break, on the rule in AMB-11200.
  - 3. The app never reports how long a user listened outside a session.
  - 4. The app never tells a focus partner that a user is listening, on the rule in AMB-3600.
  - 5. The app never starts a session on its own when a scene plays.
  - 6. The app never keeps the scene playing after the user asks it to stop.
  - 7. The help states in one sentence that a scene can be heard without a session and leaves no record.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-19300, AMB-11900, AMB-3600.
- **Acceptance:**
  - [ ] No day marked.
  - [ ] Not counted as a session.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (play a scene and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a scene outside a session may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
