# 08.89 Ambient focus: changing the scene during a session

Repo checked at commit a3ac3012. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts` and `SoundscapeBar.tsx`. Everything below is our design unless a Sources line says otherwise. Scene level is AMB-7800s and scenes are AMB-5000s; this covers a switch while the timer runs.

### AMB-8700 Switching the scene mid session

- **Parent / sub-features:** child of AMB-4700, children AMB-8700.1 (switch), AMB-8700.2 (level), AMB-8700.3 (limits)
- **What it does:** Lets a user change what they hear without ending the session they started.
- **Rules and edge cases:**
  - 1. The scene can be changed while a session runs, and the timer keeps counting through the change.
  - 2. The new scene starts at its own saved level, and the level of the scene that was playing is kept for later.
  - 3. The change never restarts the session and never adds or drops minutes.
  - 4. The app never changes the scene on its own during a session.
  - 5. A test asserts the timer keeps counting.
  - 6. A test asserts the new scene's own level.
  - 7. A test asserts no automatic change.
- **Data:** scene, scene level, session state.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** audio engine, session screen.
- **Dependencies:** AMB-4700.
- **Acceptance:**
  - [ ] Switchable.
  - [ ] Timer unaffected.
  - [ ] Own levels kept.
  - [ ] Never automatic.
- **Test plan:** unit (switch), integration (session).
- **Sources:** our design.
- **Baseline:** `[ ]` no switch rule.
- **Arabic and RTL:** The control mirrors.

### AMB-8701 A switch while the audio is elsewhere

- **Parent / sub-features:** child of AMB-8700, children AMB-8701.1 (queued), AMB-8701.2 (message), AMB-8701.3 (limits)
- **What it does:** Keeps a switch made during an interruption from being lost or applied at the wrong moment.
- **Rules and edge cases:**
  - 1. A scene chosen while another app holds the audio is remembered and plays when the audio returns.
  - 2. The screen states that the scene will play when the audio returns, in one line.
  - 3. The app never plays two scenes at once and never starts the new one over the old one.
  - 4. The app never drops the chosen scene because the audio was elsewhere.
  - 5. A test asserts the chosen scene plays on return.
  - 6. A test asserts the line.
  - 7. A test asserts no overlap of two scenes.
- **Data:** scene, audio state.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** audio engine.
- **Dependencies:** AMB-8700.
- **Acceptance:**
  - [ ] Choice kept.
  - [ ] Line shown.
  - [ ] Never two at once.
  - [ ] Never dropped.
- **Test plan:** integration (interruption then switch), unit (no overlap).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for an interruption.
- **Arabic and RTL:** The line is translated.

### AMB-8702 The record of a session with two scenes

- **Parent / sub-features:** child of AMB-8700, children AMB-8702.1 (record), AMB-8702.2 (one entry), AMB-8702.3 (limits)
- **What it does:** Keeps the record honest about what played, without turning it into a playlist.
- **Rules and edge cases:**
  - 1. The record names the scene that played longest during the session.
  - 2. The record never lists every scene played and never splits the session into parts.
  - 3. The session stays one record with one length, whatever scenes played.
  - 4. The app never counts a scene change as a new session.
  - 5. A test asserts the longest scene is named.
  - 6. A test asserts one record.
  - 7. A test asserts no split path exists.
- **Data:** session record.
- **API and events:** none.
- **UI:** the record view.
- **Repo placement:** session code.
- **Dependencies:** AMB-8700.
- **Acceptance:**
  - [ ] Longest scene named.
  - [ ] One record.
  - [ ] No scene list.
  - [ ] No split.
- **Test plan:** unit (record), integration (two scenes).
- **Sources:** our design.
- **Baseline:** `[ ]` record rule unstated.
- **Arabic and RTL:** Scene names render in their own direction.

### AMB-8703 Switching to a scene that will not play

- **Parent / sub-features:** child of AMB-8700, children AMB-8703.1 (refused), AMB-8703.2 (old), AMB-8703.3 (limits)
- **What it does:** Keeps a broken scene from silencing a session that was fine.
- **Rules and edge cases:**
  - 1. A scene that cannot play is refused with one line stating it, and the current scene keeps playing.
  - 2. The session is never left silent by a failed switch.
  - 3. The broken scene is marked in the scene list (AMB-8103).
  - 4. The app never falls back to another scene on its own.
  - 5. A test asserts the refusal and that the old scene plays.
  - 6. A test asserts no silence.
  - 7. A test asserts no fallback.
- **Data:** scene state.
- **API and events:** none.
- **UI:** the session screen and scene list.
- **Repo placement:** audio engine.
- **Dependencies:** AMB-8700.
- **Acceptance:**
  - [ ] Refused with a line.
  - [ ] Old scene plays.
  - [ ] Never silent.
  - [ ] No fallback.
- **Test plan:** unit (refusal), integration (broken scene).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a broken switch.
- **Arabic and RTL:** The line is translated.

### AMB-8704 What a scene switch does not promise

- **Parent / sub-features:** child of AMB-8700, children AMB-8704.1 (no mix), AMB-8704.2 (wording), AMB-8704.3 (limits)
- **What it does:** Keeps the switch from becoming a mixer or a playlist.
- **Rules and edge cases:**
  - 1. There is no mixing of two scenes, no crossfade the user can set and no playlist.
  - 2. The app never schedules a scene change for later and never changes it on a timer.
  - 3. No copy calls a scene a track, a station or a mix.
  - 4. The help states that a scene can be changed while a session runs, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no mix or playlist path exists.
  - 7. A test asserts no scheduled change path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-8700.
- **Acceptance:**
  - [ ] No mixing.
  - [ ] No playlist.
  - [ ] No scheduled change.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
