# 08.224 Ambient focus: a scene whose sound the user records over a chime

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene built from the user's own recording is AMB-19900, the chime at the end of a session is AMB-11100, and sounds are held by `packages/db/src/repos/audio.ts`.

### AMB-22400 A scene whose sound the user records over a chime

- **Parent / sub-features:** child of AMB-19900, children AMB-22400.1 (the recording), AMB-22400.2 (the user), AMB-22400.3 (limits)
- **What it does:** Lets a user record a sound while a chime is playing, and never lets the chime end up inside their recording by mistake.
- **Rules and edge cases:**
  - 1. A recording made while a chime plays holds only what the microphone heard and the app never mixes the chime into it, on the rule in AMB-19900.
  - 2. The app never records the app's own sound into the user's own recording.
  - 3. The app says once that a chime was playing and never repeats the line, on the rule in AMB-22402.
  - 4. The app never stops the chime to make the recording clean without the user asking.
  - 5. A user who records during a session keeps the session running, on the rule in AMB-19700.
  - 6. The app never counts the recording as part of the scene it was recorded beside, on the rule in AMB-20900.
  - 7. The app never sends the recording anywhere, on the rule in AMB-19904.
- **Data:** the user's own recording.
- **API and events:** none.
- **UI:** the recorder; states: recording beside a chime.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the recording; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-19900.
- **Acceptance:**
  - [ ] Only the microphone recorded.
  - [ ] App sound left out.
  - [ ] Said once.
  - [ ] Chime keeps playing.
  - [ ] Nothing sent.
- **Test plan:** unit (recording path), manual script (record while a session ends and listen to the result).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds a recording at commit 37105ab and no rule covers recording over a chime.
- **Arabic and RTL:** Direction independent.

### AMB-22401 A recording that runs over the chime's own length

- **Parent / sub-features:** child of AMB-22400, children AMB-22401.1 (the length), AMB-22401.2 (the user), AMB-22401.3 (limits)
- **What it does:** Keeps a recording that is longer than a chime from being cut, and never trims its own start or end without the user asking.
- **Rules and edge cases:**
  - 1. A recording longer than the chime keeps its own length and the app never trims it to the chime's, on the rule in AMB-22400.
  - 2. The app never cuts the recording when the chime ends.
  - 3. A user who stops the recording early keeps what they recorded, on the rule in AMB-19900.
  - 4. The app never pads a short recording with silence to match the chime.
  - 5. A recording that fills the app's own room for recordings stops and says so once, on the rule in AMB-19904.
  - 6. The app never shortens a recording to fit a layer's own length, on the rule in AMB-19503.
  - 7. The app never keeps a copy of the recording at two lengths.
- **Data:** the user's own recording.
- **API and events:** none.
- **UI:** the recorder; states: stopped, full.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the recording.
- **Dependencies:** AMB-22400.
- **Acceptance:**
  - [ ] Length kept.
  - [ ] Not cut at the chime.
  - [ ] No padding.
  - [ ] Full room said once.
  - [ ] One copy.
- **Test plan:** unit (recording length), manual script (record for longer than the chime plays).
- **Sources:** our design.
- **Baseline:** no rule covers a recording longer than a chime at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22402 A chime the user keeps beside a recording

- **Parent / sub-features:** child of AMB-22400, children AMB-22402.1 (the chime), AMB-22402.2 (the user), AMB-22402.3 (limits)
- **What it does:** Keeps the app's own chime playing at the end of a session that uses the user's recording, and never lets the recording take its place.
- **Rules and edge cases:**
  - 1. A session with the user's own recording still plays the app's chime at its end, on the rule in AMB-11100.
  - 2. The app never treats the recording as the chime.
  - 3. The app never plays the recording again in place of the chime.
  - 4. A user who turned the chime off ends in silence and the app never plays the recording instead, on the rule in AMB-21900.
  - 5. The app never mixes the chime into the recording at the session's end, on the rule in AMB-22400.
  - 6. The app never changes the chime's own sound for a scene that holds a recording.
  - 7. The app never shows the user a line about the two sounds.
- **Data:** the scene's own chime setting.
- **API and events:** none.
- **UI:** the session screen; states: chime with a recording.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the chime setting; `apps/web/src/lib/audio-engine.ts` for the chime.
- **Dependencies:** AMB-22400.
- **Acceptance:**
  - [ ] Chime plays.
  - [ ] Recording not used as a chime.
  - [ ] Silent setting respected.
  - [ ] Nothing mixed.
  - [ ] Nothing said.
- **Test plan:** unit (chime path), manual script (end a session that uses the user's own recording).
- **Sources:** our design.
- **Baseline:** no rule covers a chime beside a user's own recording at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22403 A recording that fails

- **Parent / sub-features:** child of AMB-22400, children AMB-22403.1 (the failure), AMB-22403.2 (the user), AMB-22403.3 (limits)
- **What it does:** Keeps a failed recording from taking the chime or the session with it, and says so in one line.
- **Rules and edge cases:**
  - 1. A recording the app cannot keep leaves the session running and the chime playing, on the rule in AMB-19700.
  - 2. The app says so once and never repeats the line, on the rule in AMB-22400.
  - 3. The app never keeps half a recording.
  - 4. A user can try again and the app fills the same place in the scene, on the rule in AMB-20902.
  - 5. The app never stops the chime because a recording failed.
  - 6. The app never sends a failed recording anywhere to try again.
  - 7. The scene's own settings stay as they were through the failure.
- **Data:** the user's own recording.
- **API and events:** none.
- **UI:** the recorder; states: failed.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the recording; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-22400.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Chime plays.
  - [ ] Said once.
  - [ ] Nothing partial.
  - [ ] Nothing sent.
- **Test plan:** unit (recording fails), manual script (record with no room on the device during a session).
- **Sources:** our design.
- **Baseline:** no rule covers a failed recording beside a chime at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22404 What a recording over a chime never changes

- **Parent / sub-features:** child of AMB-22400, children AMB-22404.1 (the limits), AMB-22404.2 (the user), AMB-22404.3 (limits)
- **What it does:** Keeps a recording the user's own sound, and never a change to the app's chime or to a session's own record.
- **Rules and edge cases:**
  - 1. A recording never changes the app's own chime, on the rule in AMB-11104.
  - 2. A recording never changes a session's own length or its own end, on the rule in AMB-19700.
  - 3. A recording never changes what a session's own record holds, on the rule in AMB-19704.
  - 4. A recording never changes a scene's own layers beyond the one it fills, on the rule in AMB-20900.
  - 5. A recording never reaches another user, on the rule in AMB-16700.
  - 6. A recording never changes the app's own volume, on the rule in AMB-21200.
  - 7. A recording never survives the user deleting it while a scene uses it, on the rule in AMB-19903.
- **Data:** the user's own recording.
- **API and events:** none.
- **UI:** the recorder; states: any recording.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the recording; `packages/core/src/focus-soundscape.ts` for the scene.
- **Dependencies:** AMB-22400.
- **Acceptance:**
  - [ ] Chime untouched.
  - [ ] Session unchanged.
  - [ ] Record clean.
  - [ ] One layer filled.
  - [ ] Nothing shared.
- **Test plan:** unit (no other effect), manual script (record a sound, end a session, read the record).
- **Sources:** our design.
- **Baseline:** no rule covers what a recording over a chime never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
