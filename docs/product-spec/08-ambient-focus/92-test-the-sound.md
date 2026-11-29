# 08.92 Ambient focus: checking a scene will play

Repo checked at commit 32dacb64. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/audio-engine.ts` and the scene list. Everything below is our design unless a Sources line says otherwise. The audio engine is AMB-4700 and scenes are AMB-5000s; this covers hearing a scene before a session.

### AMB-9000 Playing a scene to check it

- **Parent / sub-features:** child of AMB-4700, children AMB-9000.1 (action), AMB-9000.2 (length), AMB-9000.3 (limits)
- **What it does:** Lets a user hear a scene for a few seconds, since picking one blind is a guess.
- **Rules and edge cases:**
  - 1. Each scene in the list offers one check action that plays it for five seconds and stops.
  - 2. The check plays at the scene's saved level (AMB-7800).
  - 3. The check never starts a session and writes no record.
  - 4. The app never plays a check on its own when the list opens.
  - 5. A test asserts five seconds and a stop.
  - 6. A test asserts the saved level.
  - 7. A test asserts no record is written.
- **Data:** scene, scene level.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** scene list.
- **Dependencies:** AMB-4700
- **Acceptance:**
  - [ ] Five seconds.
  - [ ] Saved level.
  - [ ] No session.
  - [ ] No record.
- **Test plan:** unit (length), integration (list).
- **Sources:** our design.
- **Baseline:** `[ ]` no check action.
- **Arabic and RTL:** The action is translated.

### AMB-9001 A check while a session runs

- **Parent / sub-features:** child of AMB-9000, children AMB-9001.1 (absent), AMB-9001.2 (session), AMB-9001.3 (limits)
- **What it does:** Keeps a check from talking over the session a user is in.
- **Rules and edge cases:**
  - 1. The check action is not offered in the scene list while a session runs.
  - 2. The session's scene keeps playing and its level is unchanged.
  - 3. The app never mixes a check into a running session.
  - 4. The app never pauses a session to play a check.
  - 5. A test asserts no check control during a session.
  - 6. A test asserts the session keeps playing.
  - 7. A test asserts no mixing.
- **Data:** session state.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** scene list.
- **Dependencies:** AMB-9000
- **Acceptance:**
  - [ ] No check during a session.
  - [ ] Session keeps playing.
  - [ ] No mixing.
  - [ ] No pause.
- **Test plan:** unit (state), integration (session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule during a session.
- **Arabic and RTL:** Not applicable.

### AMB-9002 Two checks in a row

- **Parent / sub-features:** child of AMB-9000, children AMB-9002.1 (stop), AMB-9002.2 (one at a time), AMB-9002.3 (limits)
- **What it does:** Keeps a second check from stacking on the first.
- **Rules and edge cases:**
  - 1. Starting a check stops the one already playing, and only one plays at a time.
  - 2. The five second count starts again for the new check.
  - 3. The app never plays two checks together and never queues one.
  - 4. The app never extends a check because another was started.
  - 5. A test asserts one check at a time.
  - 6. A test asserts the count restarts.
  - 7. A test asserts no queue.
- **Data:** check state.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** scene list.
- **Dependencies:** AMB-9000
- **Acceptance:**
  - [ ] One at a time.
  - [ ] Count restarts.
  - [ ] No overlap.
  - [ ] No queue.
- **Test plan:** unit (overlap), integration (list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for two checks.
- **Arabic and RTL:** Not applicable.

### AMB-9003 A check with no audio output

- **Parent / sub-features:** child of AMB-9000, children AMB-9003.1 (message), AMB-9003.2 (no session), AMB-9003.3 (limits)
- **What it does:** Says why nothing played rather than looking like a broken scene.
- **Rules and edge cases:**
  - 1. A check with no audio output states that there is nowhere for the sound to go, in one line.
  - 2. The line does not mark the scene as broken and does not remove it.
  - 3. The app never starts a session to work around a missing output (AMB-7202).
  - 4. The app never plays the check silently and calls it done.
  - 5. A test asserts the line.
  - 6. A test asserts the scene is not marked.
  - 7. A test asserts no silent check.
- **Data:** audio state.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** scene list.
- **Dependencies:** AMB-9000
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Scene not marked.
  - [ ] No workaround session.
  - [ ] Never silent.
- **Test plan:** integration (no output), unit (message).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a missing output.
- **Arabic and RTL:** The line is translated.

### AMB-9004 What a check does not promise

- **Parent / sub-features:** child of AMB-9000, children AMB-9004.1 (no loop), AMB-9004.2 (wording), AMB-9004.3 (limits)
- **What it does:** Keeps a check from becoming a player or a preview with its own controls.
- **Rules and edge cases:**
  - 1. A check never loops, never fades and never offers a play and pause control of its own.
  - 2. The check plays the scene as a session would and nothing else.
  - 3. No copy calls a check a preview, a demo or a sample.
  - 4. The help states that a check plays a scene for five seconds, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no loop path exists.
  - 7. A test asserts no preview wording exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-9000
- **Acceptance:**
  - [ ] No loop.
  - [ ] No controls.
  - [ ] No preview wording.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
