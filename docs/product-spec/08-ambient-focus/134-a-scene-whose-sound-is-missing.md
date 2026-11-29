# 08.134 Ambient focus: a scene whose sound is missing

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Scenes come from `packages/core/src/focus-soundscape.ts` and the sound runs through `apps/web/src/lib/audio-engine.ts`. A scene's line is AMB-13100 and a session's record is AMB-9100.

### AMB-13400 A scene that plays nothing

- **Parent / sub-features:** child of AMB-4000, children AMB-13400.1 (the session), AMB-13400.2 (the words), AMB-13400.3 (limits)
- **What it does:** Keeps a session whole when a scene produces no sound at all.
- **Rules and edge cases:**
  - 1. A scene that produces no sound leaves the session running and the app never ends it.
  - 2. The session keeps its own time, on the rule in AMB-11700.
  - 3. The app never shows a line about missing sound.
  - 4. The app never switches to another scene for the user.
  - 5. The app never retries the sound on its own and never asks the user to try again.
  - 6. The session records the scene the user chose, on the rule in AMB-12002.
  - 7. The app never counts scenes that produced no sound.
- **Data:** sessions, scenes.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Time keeps counting.
  - [ ] No line about sound.
  - [ ] No switch.
  - [ ] Scene name kept.
- **Test plan:** unit (scene producing no sound), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` drives the app's sound at commit 37105ab and carries no rule for a scene that produces nothing.
- **Arabic and RTL:** Direction independent.

### AMB-13401 A scene that stops part way through

- **Parent / sub-features:** child of AMB-13400, children AMB-13401.1 (the sound), AMB-13401.2 (the session), AMB-13401.3 (limits)
- **What it does:** Keeps a session honest when its scene falls silent part way.
- **Rules and edge cases:**
  - 1. A scene that falls silent leaves the session running and the app never ends it.
  - 2. The app never restarts the scene on its own.
  - 3. The app never shows a line about the silence.
  - 4. A user who chooses another scene hears it and the app never keeps the silent one.
  - 5. The record shows the scene the session ended with, on the rule in AMB-11602.
  - 6. The app never counts how long a scene played before it stopped.
  - 7. The app never treats a silent stretch as a break.
- **Data:** sessions, scenes.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-13400.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] No restart.
  - [ ] No line about it.
  - [ ] New scene heard.
  - [ ] Record shows the final scene.
- **Test plan:** unit (scene stopping mid session), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a scene falling silent at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13402 A scene that plays at the wrong speed

- **Parent / sub-features:** child of AMB-13400, children AMB-13402.1 (the sound), AMB-13402.2 (the words), AMB-13402.3 (limits)
- **What it does:** Keeps a scene that plays at a speed the app did not intend from sounding wrong without a word.
- **Rules and edge cases:**
  - 1. A scene plays at the app's own speed and the app never changes it for a device.
  - 2. A device that plays a scene at another speed leaves the session running and the app says nothing.
  - 3. The app never corrects a scene's speed after it starts.
  - 4. The app never shows a line about how a scene sounds.
  - 5. The app never asks the user to change a device setting.
  - 6. The session records as it would have, on the rule in AMB-9100.
  - 7. The app never counts devices that played a scene at another speed.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-13400.
- **Acceptance:**
  - [ ] App's own speed.
  - [ ] Session keeps running.
  - [ ] No correction.
  - [ ] No line about it.
  - [ ] Nothing asked.
- **Test plan:** unit (scene at another speed), device check.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` generates the scene's own samples at commit 37105ab and no rule covers a device's speed.
- **Arabic and RTL:** Direction independent.

### AMB-13403 A scene that only plays through a headset

- **Parent / sub-features:** child of AMB-13400, children AMB-13403.1 (the output), AMB-13403.2 (the session), AMB-13403.3 (limits)
- **What it does:** Keeps a session usable when a scene's sound only reaches a headset the user has not plugged in.
- **Rules and edge cases:**
  - 1. A scene that reaches no output leaves the session running and the app never ends it.
  - 2. The app never shows a line about a headset, on the rule in AMB-12300.
  - 3. The app never asks the user to plug one in.
  - 4. The app never switches to a scene that plays through the phone's speaker.
  - 5. The session keeps its own time, on the rule in AMB-11700.
  - 6. The app never counts sessions played without an output.
  - 7. A user who plugs a headset in hears the scene and the app never restarts it.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-13400.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] No line about a headset.
  - [ ] No switch.
  - [ ] Time keeps counting.
  - [ ] Nothing asked.
- **Test plan:** device check with no output, unit (session state).
- **Sources:** our design.
- **Baseline:** `[ ]` no output detection exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-13404 What a missing sound never does

- **Parent / sub-features:** child of AMB-13400, children AMB-13404.1 (no error), AMB-13404.2 (no report), AMB-13404.3 (limits)
- **What it does:** Keeps a silent scene from turning into an error or a message.
- **Rules and edge cases:**
  - 1. The app never shows an error for a scene that produced no sound.
  - 2. The app never shows a code, a file name or a device name.
  - 3. The app never reports a silent scene to anyone.
  - 4. The app never asks the user to send details.
  - 5. The app never blocks a session's start for the sound.
  - 6. The app never counts silent scenes.
  - 7. The help states in one sentence that a session keeps its own time whether or not a scene can be heard.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-13400.
- **Acceptance:**
  - [ ] No error.
  - [ ] No code or name.
  - [ ] Nothing reported.
  - [ ] Nothing asked.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no report path exists.
- **Sources:** our design.
- **Baseline:** `[ ]` no sound failure report exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
