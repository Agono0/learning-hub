# 08.157 Ambient focus: a scene edited while it plays

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene switched mid-session is AMB-8900 and scene volume is AMB-8000. Scenes are read through `packages/core/src/focus-soundscape.ts`.

### AMB-15700 A scene edited while it plays

- **Parent / sub-features:** child of AMB-8900, children AMB-15700.1 (the edit), AMB-15700.2 (the session), AMB-15700.3 (limits)
- **What it does:** Keeps a running session's sound steady when the user edits the scene it is playing.
- **Rules and edge cases:**
  - 1. An edit to a scene that is playing does not change the session's sound and the app never swaps in the new version mid-way.
  - 2. The app shows the edited scene the next time it starts and the app never keeps the old one after that.
  - 3. The app never restarts the scene's sound for an edit.
  - 4. The app keeps the session's record under the scene's name and the app never records it under two names.
  - 5. The app never counts an edit as a new scene, on the rule in AMB-13300.
  - 6. The app never shows a line about a scene that was edited.
  - 7. The app keeps the user's volume through the edit and the app never resets it, on the rule in AMB-8000.
- **Data:** scenes read once at the session's start.
- **API and events:** the scene write does not touch a running session.
- **UI:** the session screen and the scene editor; states: playing, edited.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`, session runtime (path unknown at 37105ab).
- **Dependencies:** AMB-8900, AMB-8000, AMB-13300.
- **Acceptance:**
  - [ ] Sound unchanged mid-session.
  - [ ] Edit used next time.
  - [ ] No restart.
  - [ ] One name in the record.
  - [ ] Volume kept.
- **Test plan:** unit (edit a playing scene), manual script (edit a scene during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds the scene shape at commit 37105ab and no rule covers editing a scene that is playing.
- **Arabic and RTL:** Direction independent.

### AMB-15701 A scene whose sound file was removed while it plays

- **Parent / sub-features:** child of AMB-15700, children AMB-15701.1 (the file), AMB-15701.2 (the session), AMB-15701.3 (limits)
- **What it does:** Keeps a session going when the sound it is playing disappears from the device.
- **Rules and edge cases:**
  - 1. A session whose sound file is removed keeps running and the app never ends it.
  - 2. The app plays what is still in memory for the rest of the session and the app never stops the sound abruptly.
  - 3. The app never plays a substitute sound from another scene.
  - 4. The app keeps the session's record and the app never marks it as failed.
  - 5. The app never shows an error screen and the app says nothing to the user, on the rule in AMB-13400.
  - 6. The scene shows as missing the next time the user opens it, on the rule in AMB-10700.
  - 7. The app never counts the silence at the end as a break.
- **Data:** the session row unchanged.
- **API and events:** none.
- **UI:** the session screen; states: playing, file gone.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`, audio engine (path unknown).
- **Dependencies:** AMB-15700, AMB-13400, AMB-10700.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] No abrupt stop.
  - [ ] No substitute sound.
  - [ ] Record kept whole.
  - [ ] Scene shows as missing next time.
- **Test plan:** unit (file removed mid-session), manual script (remove a pack file during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a sound file removed mid-session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15702 A scene edited on another device while it plays here

- **Parent / sub-features:** child of AMB-15700, children AMB-15702.1 (the other device), AMB-15702.2 (this session), AMB-15702.3 (limits)
- **What it does:** Keeps this session's sound steady when the same scene is edited on another device.
- **Rules and edge cases:**
  - 1. An edit on another device does not change this session's sound and the app never reloads the scene mid-way.
  - 2. The app shows the edit here the next time the scene starts and the app never asks the user to reload.
  - 3. The app never ends this session because another device edited its scene.
  - 4. The app keeps this device's own volume and the app never takes the other device's volume, on the rule in AMB-8000.
  - 5. The app never shows a line about another device.
  - 6. Two devices editing the same scene leave the later edit and the app never keeps both.
  - 7. The app keeps this session's record under the scene's name and the app never renames it.
- **Data:** scenes read at the session's start.
- **API and events:** the scene write carries the device's own time.
- **UI:** the session screen; states: playing, edited elsewhere.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`, db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-15700, AMB-5800, AMB-8000.
- **Acceptance:**
  - [ ] Sound unchanged here.
  - [ ] Edit used next time.
  - [ ] Session not ended.
  - [ ] Own volume kept.
  - [ ] Later edit wins.
- **Test plan:** unit (remote edit), manual script (edit a scene on a second device during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a scene edited on another device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15703 A scene edited while the app is closed

- **Parent / sub-features:** child of AMB-15700, children AMB-15703.1 (the next start), AMB-15703.2 (the record), AMB-15703.3 (limits)
- **What it does:** Keeps a session's record right when its scene was edited between sessions.
- **Rules and edge cases:**
  - 1. A scene edited while the app was closed plays its new version at the next session and the app never plays the old one.
  - 2. The app keeps earlier sessions' records as they were and the app never rewrites them with the new scene.
  - 3. The app never shows two versions of one scene in the list, on the rule in AMB-13300.
  - 4. The app never keeps a session waiting for a scene to download at its start.
  - 5. The app never shows a line about a scene that changed while the app was closed.
  - 6. The app keeps the user's chosen length for the scene and the app never resets it, on the rule in AMB-8700.
  - 7. A scene edited to need a sound the device does not have shows as missing, on the rule in AMB-10700.
- **Data:** scenes read at the app's start.
- **API and events:** none.
- **UI:** the scene list and the session screen; states: old session, new version.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-15700, AMB-13300, AMB-10700.
- **Acceptance:**
  - [ ] New version plays.
  - [ ] Old records unchanged.
  - [ ] One entry in the list.
  - [ ] No line shown.
  - [ ] Chosen length kept.
- **Test plan:** unit (edit while closed), manual script (edit a scene, close the app, run it).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a scene edited while the app is closed at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-15704 What an edit to a playing scene never does

- **Parent / sub-features:** child of AMB-15700, children AMB-15704.1 (no restart), AMB-15704.2 (no report), AMB-15704.3 (limits)
- **What it does:** Keeps an edit from restarting a session, splitting its record or reaching the user as a message.
- **Rules and edge cases:**
  - 1. An edit never restarts a running session and the app never resets its timer.
  - 2. The app never splits a session's record because its scene was edited.
  - 3. The app never reports an edit and never counts edits to scenes.
  - 4. The app never tells another person that a scene was edited.
  - 5. The app never applies an edit to a session that already ended.
  - 6. The app never shows a line asking the user to restart the session for an edit.
  - 7. The help states in one sentence that an edit applies to the next session.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-15700, AMB-4200.
- **Acceptance:**
  - [ ] No restart.
  - [ ] Record not split.
  - [ ] Nothing reported.
  - [ ] Nobody told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (edit a scene mid-session, read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what an edit may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
