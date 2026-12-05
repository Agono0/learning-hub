# 08.243 Ambient focus: a scene the user plays with the phone's own vibration off

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A spoken end notice is AMB-9200, the phone's own sound is AMB-11103, and the timer is `packages/core/src/focus-timer.ts`.

### AMB-24300 A scene the user plays with the phone's own vibration off

- **Parent / sub-features:** child of AMB-11100, children AMB-24300.1 (the vibration), AMB-24300.2 (the user), AMB-24300.3 (limits)
- **What it does:** Keeps a scene from buzzing a phone the user set to silent, and never stops the scene for that.
- **Rules and edge cases:**
  - 1. A phone set to silent never buzzes for a scene and the scene plays as it is, on the rule in AMB-11100.
  - 2. The app never turns the phone's own vibration on.
  - 3. A user who plays a scene with vibration off hears its own chime, on the rule in AMB-21900.
  - 4. The app never makes a buzz stand in for a sound the user turned off.
  - 5. A scene whose end the app would buzz shows the end on the screen instead, on the rule in AMB-19702.
  - 6. The app never asks the user to turn vibration on, on the rule in AMB-24301.
  - 7. A phone set to silent keeps the app's own sounds at the phone's own level, on the rule in AMB-11103.
- **Data:** the phone's own vibration setting.
- **API and events:** none.
- **UI:** the app; states: vibration off.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-11100.
- **Acceptance:**
  - [ ] No buzz.
  - [ ] Scene plays.
  - [ ] Chime heard.
  - [ ] End shown.
  - [ ] Nothing asked.
- **Test plan:** unit (vibration path), manual script (play a scene with the phone on silent).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the playing scene at commit 37105ab and no rule covers the phone's own vibration.
- **Arabic and RTL:** Direction independent.

### AMB-24301 A vibration the app asks for and the phone refuses

- **Parent / sub-features:** child of AMB-24300, children AMB-24301.1 (the refusal), AMB-24301.2 (the user), AMB-24301.3 (limits)
- **What it does:** Keeps a scene playing when the phone refuses to buzz, and never shows the user a failure.
- **Rules and edge cases:**
  - 1. A phone that refuses to buzz leaves the scene playing, on the rule in AMB-24300.
  - 2. The app never shows the user a line about the refusal.
  - 3. A user who turns vibration on after a refusal hears the next buzz.
  - 4. The app never retries a buzz the phone refused, on the rule in AMB-24300.
  - 5. A buzz refused at a scene's own end leaves the end on the screen, on the rule in AMB-19702.
  - 6. The app never counts a refused buzz as a notice given, on the rule in AMB-9200.
  - 7. A phone that refuses every buzz still plays every scene.
- **Data:** the phone's own vibration setting.
- **API and events:** none.
- **UI:** the app; states: buzz refused.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-24300.
- **Acceptance:**
  - [ ] Scene keeps playing.
  - [ ] Nothing shown.
  - [ ] Next buzz works.
  - [ ] No retry.
  - [ ] End shown.
- **Test plan:** unit (refusal path), manual script (play a scene on a phone that refuses buzzes).
- **Sources:** our design.
- **Baseline:** no rule covers a vibration the phone refuses at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24302 A scene that ends with a vibration

- **Parent / sub-features:** child of AMB-24300, children AMB-24302.1 (the end), AMB-24302.2 (the user), AMB-24302.3 (limits)
- **What it does:** Keeps a scene's own end noticeable on a phone with vibration on, and never buzzes more than once.
- **Rules and edge cases:**
  - 1. A scene's own end buzzes once when the phone allows it, on the rule in AMB-24300.
  - 2. The app never buzzes at a scene's own start.
  - 3. A user who ends a scene by hand hears no buzz, on the rule in AMB-24303.
  - 4. The app never buzzes for a break's own end and a scene's own end at once, on the rule in AMB-19904.
  - 5. A scene that fades out buzzes at the fade's own end, on the rule in AMB-11104.
  - 6. The app never buzzes while the phone's own screen is off and the scene plays on, on the rule in AMB-19501.
  - 7. A user who turns vibration off hears nothing and sees the end on the screen, on the rule in AMB-24300.
- **Data:** the phone's own vibration setting and the scene's own end.
- **API and events:** none.
- **UI:** the app; states: end buzz.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-24300.
- **Acceptance:**
  - [ ] One buzz at the end.
  - [ ] None at the start.
  - [ ] None on a hand end.
  - [ ] At the fade's end.
  - [ ] End shown when off.
- **Test plan:** unit (buzz at end), manual script (let a scene end with vibration on).
- **Sources:** our design.
- **Baseline:** no rule covers a scene that ends with a vibration at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24303 A vibration the user turns on for a scene

- **Parent / sub-features:** child of AMB-24300, children AMB-24303.1 (the setting), AMB-24303.2 (the user), AMB-24303.3 (limits)
- **What it does:** Lets a user ask for a buzz at one scene's own end, and never turns it on for every scene.
- **Rules and edge cases:**
  - 1. A buzz the user asks for applies to that scene only, on the rule in AMB-24300.
  - 2. The app never turns the phone's own vibration on, on the rule in AMB-24300.
  - 3. A user who asks for a buzz and then silences the phone hears none, on the rule in AMB-24301.
  - 4. The app never buzzes for a scene the user did not ask for, on the rule in AMB-24302.
  - 5. A scene the user copies keeps its own buzz setting, on the rule in AMB-23300.
  - 6. The app never shows the setting while a scene plays, on the rule in AMB-24300.
  - 7. A user who turns the buzz off hears the scene's own end as it was, on the rule in AMB-19702.
- **Data:** the scene's own buzz setting.
- **API and events:** none.
- **UI:** the app; states: buzz on for one scene.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own buzz setting.
- **Dependencies:** AMB-24300.
- **Acceptance:**
  - [ ] One scene only.
  - [ ] Phone setting untouched.
  - [ ] Silent phone wins.
  - [ ] Copy keeps it.
  - [ ] Off restores.
- **Test plan:** unit (setting stored), manual script (turn a buzz on for one scene and play two).
- **Sources:** our design.
- **Baseline:** no rule covers a buzz the user turns on for one scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24304 What a vibration never changes

- **Parent / sub-features:** child of AMB-24300, children AMB-24304.1 (the limits), AMB-24304.2 (the user), AMB-24304.3 (limits)
- **What it does:** Keeps a buzz a way the phone tells the user a scene ended, and never a change to the scene or to the phone's own settings.
- **Rules and edge cases:**
  - 1. A vibration never changes a scene's own layers or their own volumes, on the rule in AMB-10700.
  - 2. A vibration never changes the phone's own vibration setting, on the rule in AMB-24300.
  - 3. A vibration never changes the user's own listening history, on the rule in AMB-11100.
  - 4. A vibration never changes the user's own timer, on the rule in AMB-19700.
  - 5. A vibration never reaches another user, on the rule in AMB-13502.
  - 6. A vibration never changes the phone's own sound, on the rule in AMB-11103.
  - 7. A vibration never changes what the scene sounds like for anyone else, on the rule in AMB-15603.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any vibration.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-24300.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Phone setting untouched.
  - [ ] History untouched.
  - [ ] Timer untouched.
  - [ ] Sound untouched.
- **Test plan:** unit (nothing stored), manual script (let a scene buzz and read the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a vibration never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
