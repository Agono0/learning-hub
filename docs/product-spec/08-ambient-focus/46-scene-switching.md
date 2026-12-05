# 08.46 Ambient focus: changing scene during a session

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts`, `audio-graph.ts` and `SoundscapeBar.tsx`. Everything below is our design unless a Sources line says otherwise.

### AMB-4400 Switching scene mid session

- **Parent / sub-features:** child of AMB-1000, children AMB-4400.1 (switch), AMB-4400.2 (transition), AMB-4400.3 (limits)
- **What it does:** Lets a user change the scene without ending the session, since a session can outlast the mood that started it.
- **Rules and edge cases:**
  - 1. The session screen has one control to switch scene, listing installed scenes only.
  - 2. Switching keeps the timer running and never resets the focused time.
  - 3. The transition crossfades over 1.5 seconds, with no gap and no sudden start (AMB-3902 rule 3).
  - 4. The switch respects the peak volume cap and the current volume.
  - 5. A switch is recorded in the session record as the scene that ran for most of the session, and the record states the switch count.
  - 6. Switching to the scene already playing does nothing and says so in one line.
  - 7. A test asserts the focused time before and after a switch is continuous.
- **Data:** scene switch events within a session.
- **API and events:** none.
- **UI:** a switch control on the session screen.
- **Repo placement:** focus session, audio engine.
- **Dependencies:** AMB-1000, AMB-4000.
- **Acceptance:**
  - [ ] One switch control, installed scenes only.
  - [ ] Timer never resets.
  - [ ] 1.5 second crossfade.
  - [ ] Switch count recorded.
- **Test plan:** unit (time continuity), manual audio check of the crossfade.
- **Sources:** our design.
- **Baseline:** `[ ]` no mid session switch.
- **Arabic and RTL:** Labels translated; the control mirrors.

### AMB-4401 Switching while paused

- **Parent / sub-features:** child of AMB-4400, children AMB-4401.1 (paused), AMB-4401.2 (resume), AMB-4401.3 (limits)
- **What it does:** Decides what happens when a scene is changed while the session is paused, since a paused session should stay quiet.
- **Rules and edge cases:**
  - 1. A switch while paused changes the scene silently and does not start sound.
  - 2. On resume the new scene fades in over 300 milliseconds.
  - 3. The paused time is not affected by the switch and stays excluded from focused time (AMB-4000 rule 2).
  - 4. The switch is recorded with its time, so history can show it happened during a pause.
  - 5. Switching while paused never resumes the session as a side effect.
  - 6. A test asserts no sound plays during a switch made while paused.
- **Data:** switch events with pause state.
- **API and events:** none.
- **UI:** the same switch control, available while paused.
- **Repo placement:** focus session, audio engine.
- **Dependencies:** AMB-4400.
- **Acceptance:**
  - [ ] Silent switch while paused.
  - [ ] Fade in on resume.
  - [ ] Paused time unaffected.
  - [ ] Never resumes as a side effect.
- **Test plan:** unit (no audio while paused), manual check of resume fade.
- **Sources:** our design.
- **Baseline:** `[ ]` no paused switch rules.
- **Arabic and RTL:** Not applicable beyond the control label.

### AMB-4402 Switching to a scene that is not installed

- **Parent / sub-features:** child of AMB-4400, children AMB-4402.1 (refusal), AMB-4402.2 (after session), AMB-4402.3 (limits)
- **What it does:** Keeps a session from stalling on a download when a user wants a scene they do not have.
- **Rules and edge cases:**
  - 1. The switch list shows installed scenes only, so a missing scene cannot be chosen mid session.
  - 2. The list has one line pointing to the scene catalog, which opens after the session ends rather than during it.
  - 3. No pack download starts during a session, for any reason.
  - 4. A user who tries to open the catalog from the session screen sees one line saying it opens after the session.
  - 5. A scene that was installed and removed during the session is absent from the list, with no explanation line.
  - 6. The session continues with its current scene in every case.
  - 7. A test asserts no download request occurs during a session.
- **Data:** installed scene list at session time.
- **API and events:** none.
- **UI:** a line pointing to the catalog after the session.
- **Repo placement:** focus session, pack loader.
- **Dependencies:** AMB-4400, AMB-3701.
- **Acceptance:**
  - [ ] Installed scenes only in the list.
  - [ ] Catalog opens after the session.
  - [ ] No download during a session.
  - [ ] Session always continues.
- **Test plan:** unit (no download), integration (open catalog from session).
- **Sources:** our design.
- **Baseline:** `[ ]` no refusal rules.
- **Arabic and RTL:** The line is translated.

### AMB-4403 Switching and a scene's own settings

- **Parent / sub-features:** child of AMB-4400, children AMB-4403.1 (volume), AMB-4403.2 (per scene), AMB-4403.3 (limits)
- **What it does:** Decides whether a scene carries its own volume when a user switches to it, since a loud scene should not arrive at full volume.
- **Rules and edge cases:**
  - 1. Volume is one value for the session, not per scene, so a switch never changes the volume the user set.
  - 2. A scene's own loudness is normalised at authoring time, so switching does not jump in loudness.
  - 3. A user can set a per scene trim of up to 6 dB down, and it applies when that scene plays.
  - 4. A trim is never applied upward, so the peak cap cannot be exceeded by a trim.
  - 5. Trims are per device and are not synced.
  - 6. A switch to a scene with a trim applies it over the same 1.5 second crossfade.
  - 7. A test asserts the session volume is unchanged by a switch.
- **Data:** per scene trim.
- **API and events:** none.
- **UI:** a trim control per scene in its settings.
- **Repo placement:** audio engine, settings.
- **Dependencies:** AMB-4400.
- **Acceptance:**
  - [ ] Session volume unchanged by a switch.
  - [ ] Trim down only, up to 6 dB.
  - [ ] Trim applied within the crossfade.
  - [ ] Trims per device.
- **Test plan:** unit (volume unchanged), manual audio check of trims.
- **Sources:** our design.
- **Baseline:** `[ ]` no trim control.
- **Arabic and RTL:** Labels translated; decibel values use locale digits.

### AMB-4404 What switching does not do

- **Parent / sub-features:** child of AMB-4400, children AMB-4404.1 (no autoplay), AMB-4404.2 (wording), AMB-4404.3 (limits)
- **What it does:** Keeps scene switching from becoming an automatic rotation or a recommendation feature.
- **Rules and edge cases:**
  - 1. Scenes never rotate automatically during a session, and no shuffle exists.
  - 2. The app never switches scene on its own, including at a pause, a resume or a timer milestone.
  - 3. No copy suggests a scene is a good next choice.
  - 4. No copy calls the switch a playlist, a mix or a rotation.
  - 5. A user's switches are not used to order any list or to pre-select a scene (AMB-4304).
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no automatic switch path exists.
- **Data:** statement text.
- **API and events:** none.
- **UI:** one line in the session help.
- **Repo placement:** strings.
- **Dependencies:** AMB-4400.
- **Acceptance:**
  - [ ] No automatic rotation or shuffle.
  - [ ] No suggestion wording.
  - [ ] No playlist wording.
  - [ ] Switches never used to order lists.
- **Test plan:** unit (no auto path), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
