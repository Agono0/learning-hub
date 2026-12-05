# 08.80 Ambient focus: the volume a scene plays at

Repo checked at commit f2fe2bf1. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `audio-graph.ts` and `SoundscapeBar.tsx`. Everything below is our design unless a Sources line says otherwise. The audio engine is AMB-4700 and scenes are AMB-5000s; this covers how loud a scene is.

### AMB-7800 Setting a scene's level

- **Parent / sub-features:** child of AMB-4700, children AMB-7800.1 (control), AMB-7800.2 (range), AMB-7800.3 (limits)
- **What it does:** Lets a user set how loud a scene is without touching the device's own volume.
- **Rules and edge cases:**
  - 1. The session screen holds one level control for the scene, and the device's volume keys keep working as they always do.
  - 2. The control moves in steps a user can hear, and the lowest step is silence.
  - 3. The level applies to the running session at once, without a restart.
  - 4. The app never sets the device's system volume, and it never raises it.
  - 5. A test asserts the level applies without a restart.
  - 6. A test asserts the lowest step is silent.
  - 7. A test asserts no system volume call exists.
- **Data:** scene level.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** audio engine, session screen.
- **Dependencies:** AMB-4700.
- **Acceptance:**
  - [ ] One level control.
  - [ ] Applies at once.
  - [ ] Silence at the bottom.
  - [ ] System volume untouched.
- **Test plan:** unit (level apply), integration (session).
- **Sources:** our design.
- **Baseline:** `[ ]` no per scene level is saved; the engine is where it would live.
- **Arabic and RTL:** The control mirrors; its label is translated.

### AMB-7801 The level a scene remembers

- **Parent / sub-features:** child of AMB-7800, children AMB-7801.1 (per scene), AMB-7801.2 (reset), AMB-7801.3 (limits)
- **What it does:** Keeps one scene's level from changing another's, since a quiet rain and a loud street are different things.
- **Rules and edge cases:**
  - 1. Each scene keeps its own level, and changing one never changes another.
  - 2. A scene's level is kept between sessions and across restarts.
  - 3. A scene that is removed loses its level, and reinstalling it starts at the default.
  - 4. The app never applies one scene's level to another and never stores a single global level in its place.
  - 5. A test asserts two scenes keep separate levels.
  - 6. A test asserts a level survives a restart.
  - 7. A test asserts a reinstalled scene starts at the default.
- **Data:** scene level per scene.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** audio engine, settings.
- **Dependencies:** AMB-7800.
- **Acceptance:**
  - [ ] Per scene.
  - [ ] Kept across restarts.
  - [ ] Lost with the scene.
  - [ ] Never global.
- **Test plan:** unit (per scene), integration (restart).
- **Sources:** our design.
- **Baseline:** `[ ]` no saved level.
- **Arabic and RTL:** Not applicable.

### AMB-7802 Muting a session

- **Parent / sub-features:** child of AMB-7800, children AMB-7802.1 (mute), AMB-7802.2 (timer), AMB-7802.3 (limits)
- **What it does:** Lets a user silence a session without ending it, since a quiet session is still a session.
- **Rules and edge cases:**
  - 1. Mute silences the scene and the session keeps running and keeps recording.
  - 2. Unmuting returns the scene to the level it had before, not to a default.
  - 3. Mute is remembered per session only, and a new session starts unmuted at the scene's level.
  - 4. The app never counts a muted session as a break and never pauses the timer for mute.
  - 5. A test asserts the timer runs while muted.
  - 6. A test asserts unmute restores the earlier level.
  - 7. A test asserts a new session starts unmuted.
- **Data:** mute state, scene level.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** audio engine, session screen.
- **Dependencies:** AMB-7800.
- **Acceptance:**
  - [ ] Mute keeps the session.
  - [ ] Level restored on unmute.
  - [ ] Not remembered across sessions.
  - [ ] Timer unaffected.
- **Test plan:** unit (mute), integration (record).
- **Sources:** our design.
- **Baseline:** `[ ]` no mute rule.
- **Arabic and RTL:** The label is translated.

### AMB-7803 A scene with several sounds in it

- **Parent / sub-features:** child of AMB-7800, children AMB-7803.1 (one control), AMB-7803.2 (balance), AMB-7803.3 (limits)
- **What it does:** Keeps a layered scene from needing a mixer, since a user asked for a scene and not for a studio.
- **Rules and edge cases:**
  - 1. A scene made of several sounds is set with the one level control, and there is no per sound control.
  - 2. The balance between the sounds is fixed by the scene and is not adjustable.
  - 3. A scene that is only one sound behaves the same way.
  - 4. The app never offers a channel strip, a mix, an equaliser or a per sound slider.
  - 5. A test asserts one control for a layered scene.
  - 6. A test asserts no per sound control is rendered.
  - 7. A test asserts the balance is not adjustable.
- **Data:** scene level.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** audio engine.
- **Dependencies:** AMB-7800.
- **Acceptance:**
  - [ ] One control.
  - [ ] Fixed balance.
  - [ ] Single sound scenes same.
  - [ ] No mixer.
- **Test plan:** unit (layered scene), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no layered scene rules.
- **Arabic and RTL:** Not applicable.

### AMB-7804 What the level does not promise

- **Parent / sub-features:** child of AMB-7800, children AMB-7804.1 (no loudness claim), AMB-7804.2 (wording), AMB-7804.3 (limits)
- **What it does:** Keeps the app from making claims about loudness, hearing or sound quality.
- **Rules and edge cases:**
  - 1. No copy promises a safe volume, a recommended level or protection for hearing.
  - 2. No copy promises a sound quality, a bit rate or a studio grade recording.
  - 3. The app never measures how loud the room is and never adjusts the level to match it.
  - 4. The help states that the level control changes the scene and not the device, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no hearing safety string exists.
  - 7. A test asserts no automatic level path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-7800.
- **Acceptance:**
  - [ ] No safety claim.
  - [ ] No quality claim.
  - [ ] No room measurement.
  - [ ] Scope stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
