# 08.202 Ambient focus: a session on a metered connection

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene's layers are described in `packages/core/src/focus-soundscape.ts` and a scene download that stops is AMB-8100. A session with no network is AMB-18500.

### AMB-20200 A session on a metered connection

- **Parent / sub-features:** child of AMB-18500, children AMB-20200.1 (the data), AMB-20200.2 (the user), AMB-20200.3 (limits)
- **What it does:** Plays a scene the device already holds without using the user's data, and never downloads anything in the middle of a session.
- **Rules and edge cases:**
  - 1. A session plays from the sounds the device already holds and the app never fetches a sound while the session runs.
  - 2. The app never downloads a scene the user has not asked for while a session is running.
  - 3. A scene whose sounds are not on the device says so before the session starts and the app never starts a session it cannot fill, on the rule in AMB-8100.
  - 4. The app never treats a metered connection as a reason to change the scene's sounds.
  - 5. The app never uses the user's data to send a session's record while the session runs and waits until it is over.
  - 6. The app never says how much data a session used, because it does not measure it.
  - 7. A device that switches from a metered connection to another keeps the session running and the app never restarts it.
- **Data:** none about the connection.
- **API and events:** none.
- **UI:** the session screen; states: sounds on the device, sounds missing.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's sounds; `apps/web/src/lib/audio-engine.ts` for playback.
- **Dependencies:** AMB-18500.
- **Acceptance:**
  - [ ] Plays from the device.
  - [ ] No download mid session.
  - [ ] Missing sounds stated.
  - [ ] Record sent after.
  - [ ] No data figure.
- **Test plan:** unit (no fetch during a session), manual script (run a session on a metered connection with the network logged).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` plays the scene at commit 37105ab and no rule covers a metered connection.
- **Arabic and RTL:** Direction independent.

### AMB-20201 A scene that has to download first

- **Parent / sub-features:** child of AMB-20200, children AMB-20201.1 (the download), AMB-20201.2 (the user), AMB-20201.3 (limits)
- **What it does:** Says what a scene needs before it plays, and never starts a session that would wait on a download.
- **Rules and edge cases:**
  - 1. A scene whose sounds are missing says how many it needs and the app never lists every file's size.
  - 2. The user can download the scene before starting and the app never downloads it on its own.
  - 3. The app never starts the session and plays a partial scene while the rest downloads.
  - 4. A download that fails leaves the scene as it was and the app says so once, on the rule in AMB-8100.
  - 5. The app never keeps the user waiting on a screen with no sign of what is happening.
  - 6. A scene the user downloads on one device is not counted as downloaded on another.
  - 7. The app never downloads a scene in the background for a session the user has not started.
- **Data:** which sounds the device holds.
- **API and events:** none.
- **UI:** the scene's own page; states: ready, needs a download.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene's sounds; `apps/web/src/lib/audio-engine.ts` for playback.
- **Dependencies:** AMB-20200.
- **Acceptance:**
  - [ ] Need stated.
  - [ ] Only on request.
  - [ ] No partial play.
  - [ ] Failure said once.
  - [ ] No background download.
- **Test plan:** unit (missing sounds check), manual script (start a scene whose sounds are not on the device).
- **Sources:** our design.
- **Baseline:** no rule covers a scene that has to download first at commit 37105ab; the scene is in `packages/core/src/focus-soundscape.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-20202 A session that keeps playing after the connection drops

- **Parent / sub-features:** child of AMB-20200, children AMB-20202.1 (the drop), AMB-20202.2 (the listener), AMB-20202.3 (limits)
- **What it does:** Keeps a session's scene playing when the connection goes, and keeps the session's clock counting.
- **Rules and edge cases:**
  - 1. A session keeps playing from the device when the connection drops and the app never stops the scene.
  - 2. The session's clock keeps counting through the drop and the app never pauses it, on the rule in AMB-19700.
  - 3. The app never shows a message about the connection during a session.
  - 4. The app never sends the session's record twice because the connection returned.
  - 5. A scene the device holds plays the same without a connection and the app never changes its volume.
  - 6. The app never ends a session because the connection went and never marks it as incomplete.
  - 7. A session that ends with no connection keeps its record on the device and sends it later, on the rule in AMB-20200.
- **Data:** the session's own record.
- **API and events:** none.
- **UI:** the session screen; states: connected, dropped.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for playback; db repo `packages/db/src/repos/focus-extras.ts` for the record.
- **Dependencies:** AMB-20200, AMB-19700.
- **Acceptance:**
  - [ ] Scene keeps playing.
  - [ ] Clock keeps counting.
  - [ ] Nothing shown.
  - [ ] Record sent once.
  - [ ] Nothing marked incomplete.
- **Test plan:** unit (playback with no network), manual script (drop the connection mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a connection that drops mid session at commit 37105ab; the record is in `packages/db/src/repos/focus-extras.ts`.
- **Arabic and RTL:** Direction independent.

### AMB-20203 What a session sends while it runs

- **Parent / sub-features:** child of AMB-20200, children AMB-20203.1 (the send), AMB-20203.2 (the user), AMB-20203.3 (limits)
- **What it does:** Keeps a running session from sending anything the app does not need, and never sends the user's own notes before the session ends.
- **Rules and edge cases:**
  - 1. A running session sends nothing but the session's own state and the app never sends the user's notes before it ends.
  - 2. The app never sends a scene's sounds from the device while a session runs.
  - 3. The app never sends the user's own recordings anywhere, on the rule in AMB-19900.
  - 4. The app never sends a session's own record before the session is over.
  - 5. The app never sends anything about the device or the connection.
  - 6. The app never keeps a log of what it sent and shows none to the user.
  - 7. A session that ends sends its record once and the app never sends it again on the next launch, on the rule in AMB-20202.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** none; the session runs.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts` for the record; `apps/web/src/lib/audio-engine.ts` for playback.
- **Dependencies:** AMB-20200.
- **Acceptance:**
  - [ ] Only session state sent.
  - [ ] Notes sent after.
  - [ ] Record after the session.
  - [ ] Nothing about the device.
  - [ ] Sent once.
- **Test plan:** unit (what the session sends), manual script (watch the network during a session).
- **Sources:** our design.
- **Baseline:** no rule covers what a running session sends at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-20204 A user who sets the app to use no data

- **Parent / sub-features:** child of AMB-20200, children AMB-20204.1 (the setting), AMB-20204.2 (the user), AMB-20204.3 (limits)
- **What it does:** Keeps a session working when the user turns the app's own data use off, and says what will wait.
- **Rules and edge cases:**
  - 1. A session runs with the app's data use off and the app never refuses to start one.
  - 2. The app says once which things wait until data is allowed, such as a session's record.
  - 3. The app never sends anything while the setting is off, including a record from a finished session.
  - 4. A record that waits is kept on the device and sent when the user allows data again, on the rule in AMB-20202.
  - 5. The app never asks the user to allow data to start a session.
  - 6. The app never treats the setting as a change to the scene's own sounds.
  - 7. A session's record that waits is not lost when the app closes and the app never drops it.
- **Data:** the user's own setting and the records that wait.
- **API and events:** none.
- **UI:** the app's own settings; states: data allowed, data off.
- **Repo placement:** db repo `packages/db/src/repos/focus-extras.ts` for the waiting record; `apps/web/src/lib/use-global-timer.tsx` for the session.
- **Dependencies:** AMB-20200, AMB-20202.
- **Acceptance:**
  - [ ] Session runs.
  - [ ] Said once.
  - [ ] Nothing sent.
  - [ ] Records kept and sent later.
  - [ ] Nothing lost.
- **Test plan:** unit (send blocked by the setting), manual script (turn data off, run a session, allow data again).
- **Sources:** our design.
- **Baseline:** no rule covers the app's own data setting at commit 37105ab; the record is in `packages/db/src/repos/focus-extras.ts`.
- **Arabic and RTL:** Direction independent.
