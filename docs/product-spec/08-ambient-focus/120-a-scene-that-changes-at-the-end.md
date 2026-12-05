# 08.120 Ambient focus: a scene that changes at the end of a session

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Scenes come from `packages/core/src/focus-soundscape.ts` and the sound runs through `apps/web/src/lib/audio-engine.ts`. A session's end is AMB-5000 and its chime is AMB-11100.

### AMB-12000 A scene that keeps playing after a session ends

- **Parent / sub-features:** child of AMB-5000, children AMB-12000.1 (the sound), AMB-12000.2 (the screen), AMB-12000.3 (limits)
- **What it does:** Stops a session's scene when the session ends, so the app is not playing to an empty room.
- **Rules and edge cases:**
  - 1. A session's scene stops when the session ends and the app never keeps it playing.
  - 2. The app never fades a scene out over more than a moment.
  - 3. A break's scene keeps playing while the break runs, on the rule in AMB-11200, and the app never treats a break as a session end.
  - 4. The app never restarts the scene when the session's record is opened later.
  - 5. The app never keeps a scene's sound in memory after it stops.
  - 6. A user who starts a new session hears the scene they chose and the app never carries the old one over silently.
  - 7. The app never stops another app's sound when a session ends.
- **Data:** sessions, scenes.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Scene stops at the end.
  - [ ] Short fade only.
  - [ ] Break unaffected.
  - [ ] Nothing kept in memory.
  - [ ] New session uses the chosen scene.
- **Test plan:** unit (scene state after an end), device check of the sound.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` carries `stopSpeaking` and the scene's own stop path at commit 37105ab, and no rule ties it to a session's end.
- **Arabic and RTL:** Direction independent.

### AMB-12001 A chime and a scene at the same moment

- **Parent / sub-features:** child of AMB-12000, children AMB-12001.1 (the order), AMB-12001.2 (the chime), AMB-12001.3 (limits)
- **What it does:** Lets the chime finish after the scene stops, without the two running over each other.
- **Rules and edge cases:**
  - 1. A session's scene stops before its chime starts and the app never plays both at once.
  - 2. The chime plays once and the app never repeats it, on the rule in AMB-11100.
  - 3. The app never shortens the chime to fit the scene's fade.
  - 4. A user who ends a session by hand hears the same order, on the rule in AMB-11200.
  - 5. The app never plays a chime when a session ends while the device is locked, on the rule in AMB-11500.
  - 6. The app never queues a second chime behind the first.
  - 7. The app never plays a chime for a session that was not running.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-12000.
- **Acceptance:**
  - [ ] Scene stops first.
  - [ ] One chime.
  - [ ] Chime not shortened.
  - [ ] Same order on a hand end.
  - [ ] No queued chime.
- **Test plan:** unit (order of stop and chime), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` carries `playChime` at commit 37105ab and nothing orders it against a scene's stop.
- **Arabic and RTL:** Direction independent.

### AMB-12002 A scene that was changed near the end

- **Parent / sub-features:** child of AMB-12000, children AMB-12002.1 (the record), AMB-12002.2 (the next session), AMB-12002.3 (limits)
- **What it does:** Keeps the record's scene name and the next session's scene from being the same thing by accident.
- **Rules and edge cases:**
  - 1. The record shows the scene the session ended with, on the rule in AMB-11602.
  - 2. The next session starts with the scene the user last chose and the app never starts with the record's scene.
  - 3. The app never changes a record's scene name after the session ends.
  - 4. A user who changes the scene after a session ends does so for the next one and the app says nothing about it.
  - 5. The app never keeps two scene names for one session.
  - 6. The app never shows a scene's name in a day's total line, on the rule in AMB-11402.
  - 7. The app never renames a scene in a record when the app's own name for it changes later.
- **Data:** sessions, scenes.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session record.
- **Dependencies:** AMB-12000.
- **Acceptance:**
  - [ ] Record keeps its scene.
  - [ ] Next session uses the last chosen scene.
  - [ ] No renaming after the end.
  - [ ] One name per session.
  - [ ] Not in a total line.
- **Test plan:** unit (record and next session's scene).
- **Sources:** our design.
- **Baseline:** `[ ]` `SOUNDSCAPE_CATALOG` in `packages/core/src/focus-soundscape.ts` carries each scene's name at commit 37105ab and no rule keeps a session's own.
- **Arabic and RTL:** The name follows the device's language.

### AMB-12003 A scene on a device that goes quiet

- **Parent / sub-features:** child of AMB-12000, children AMB-12003.1 (the silence), AMB-12003.2 (the end), AMB-12003.3 (limits)
- **What it does:** Keeps a session whole when the device's own sound stops, and does not read it as a session end.
- **Rules and edge cases:**
  - 1. A device that goes silent leaves the session running and the app never ends it for the silence.
  - 2. The session's time keeps counting, on the rule in AMB-11700.
  - 3. The app never shows a line about the device's sound.
  - 4. The app never restarts the scene when the sound comes back.
  - 5. The app never asks the user to turn the sound up.
  - 6. A session that ends in silence records as it would have, and the app says nothing about the missing sound.
  - 7. The app never treats a silent device as the silent scene, on the rule in AMB-11600.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-12000.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Time keeps counting.
  - [ ] No line about sound.
  - [ ] Scene not restarted.
  - [ ] Not read as the silent scene.
- **Test plan:** unit (session with no audio output), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a device that goes silent at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12004 What the end of a session never does

- **Parent / sub-features:** child of AMB-12000, children AMB-12004.1 (no scene choice), AMB-12004.2 (no counts), AMB-12004.3 (limits)
- **What it does:** Keeps a session's end from changing the user's own choices.
- **Rules and edge cases:**
  - 1. A session's end never changes the scene a user chose for the next one.
  - 2. The app never picks a scene at the end of a session and never suggests one.
  - 3. The app never counts scenes by how often they were used.
  - 4. The app never shows a line about a scene at the end of a session.
  - 5. The app never sends a message about a session's end.
  - 6. The app never keeps the last scene's volume for the next one beyond the user's own setting, on the rule in AMB-9600.
  - 7. The help states in one sentence that a session's scene stops when the session ends.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-12000.
- **Acceptance:**
  - [ ] Next scene unchanged.
  - [ ] No suggestion.
  - [ ] No counts.
  - [ ] No messages.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (chosen scene after an end).
- **Sources:** our design.
- **Baseline:** `[ ]` no end of session rule exists for a scene at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
