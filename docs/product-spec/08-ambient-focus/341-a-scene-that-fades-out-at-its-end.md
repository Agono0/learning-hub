# 08.341 Ambient focus: a scene that fades out at its end

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that plays a sound is AMB-33000, the timer is `packages/core/src/focus-timer.ts`, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-34100 A scene that fades out at its end

- **Parent / sub-features:** child of AMB-33000, children AMB-34100.1 (the fade), AMB-34100.2 (the user), AMB-34100.3 (limits)
- **What it does:** Lowers a scene's sound over the last stretch before its timer ends, and never cuts it off at full volume.
- **Rules and edge cases:**
  - 1. A scene's sound lowers over the last stretch of its timer, on the rule in AMB-33000.
  - 2. The app never cuts the sound off at full volume at the end, on the rule in AMB-34104.
  - 3. A user who sets a fade sees its length in plain words, on the rule in AMB-34100.
  - 4. The app never changes the scene's own timer for the fade, on the rule in AMB-34100.
  - 5. A user who listens to the end hears it go quiet, not stop dead, on the rule in AMB-34102.
  - 6. The app never counts the fade as extra scene time, on the rule in AMB-34104.
  - 7. A user who stops early sees the stop as any other, on the rule in AMB-34101.
- **Data:** the user's own scene settings.
- **API and events:** none.
- **UI:** the scene editor; states: fade set.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-33000.
- **Acceptance:**
  - [ ] Fade works.
  - [ ] No hard cut.
  - [ ] Length shown.
  - [ ] Timer kept.
  - [ ] Stop early works.
- **Test plan:** unit (fade path), manual script (set a ten second fade and listen to the end).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` runs a scene's timer at commit 37105ab and no rule covers a fade.
- **Arabic and RTL:** Direction independent.

### AMB-34101 A user who stops during the fade

- **Parent / sub-features:** child of AMB-34100, children AMB-34101.1 (the stop), AMB-34101.2 (the user), AMB-34101.3 (limits)
- **What it does:** Stops a scene at once when a user asks during the fade, and never makes them wait for it to finish going quiet.
- **Rules and edge cases:**
  - 1. A user's own stop ends the scene at once during the fade, on the rule in AMB-33000.
  - 2. The app never makes a user wait for a fade they stopped, on the rule in AMB-34104.
  - 3. A user who stops sees the scene end with no sound left, on the rule in AMB-34101.
  - 4. The app never changes the fade's own length for a stop, on the rule in AMB-34101.
  - 5. A user who starts again sees a full volume start, not a faded one, on the rule in AMB-34100.
  - 6. The app never counts a stopped fade as a finished scene, on the rule in AMB-34104.
  - 7. A user who stops twice sees one stop, on the rule in AMB-34101.
- **Data:** the user's own scene settings.
- **API and events:** none.
- **UI:** the scene; states: stopped mid fade.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-34100.
- **Acceptance:**
  - [ ] Stops at once.
  - [ ] Nothing left playing.
  - [ ] Length kept.
  - [ ] Fresh start at full.
  - [ ] One stop.
- **Test plan:** unit (stop path), manual script (stop during the fade).
- **Sources:** our design.
- **Baseline:** no rule covers stopping during the fade at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-34102 A fade longer than the scene

- **Parent / sub-features:** child of AMB-34100, children AMB-34102.1 (the clash), AMB-34102.2 (the user), AMB-34102.3 (limits)
- **What it does:** Says plainly when a fade is longer than the scene, and never makes a scene that starts quiet and stays quiet.
- **Rules and edge cases:**
  - 1. A fade longer than the scene says so in plain words, on the rule in AMB-33000.
  - 2. The app never makes a scene start quiet and stay quiet, on the rule in AMB-34104.
  - 3. A user who sets one sees the longest fade the scene allows, on the rule in AMB-34102.
  - 4. The app never changes the scene's own timer to fit a long fade, on the rule in AMB-34102.
  - 5. A user who shortens the fade sees it work as any other, on the rule in AMB-34100.
  - 6. The app never counts a refused fade as a scene change, on the rule in AMB-34104.
  - 7. A user who keeps the long fade sees the scene play at a lower level throughout, on the rule in AMB-34102.
- **Data:** the user's own scene settings.
- **API and events:** none.
- **UI:** the scene editor; states: fade too long.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-34100.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Never quiet throughout.
  - [ ] Longest allowed shown.
  - [ ] Timer kept.
  - [ ] Short fade works.
- **Test plan:** unit (clash path), manual script (set a fade longer than the scene).
- **Sources:** our design.
- **Baseline:** no rule covers a fade longer than the scene at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-34103 A fade with the phone in the user's pocket

- **Parent / sub-features:** child of AMB-34100, children AMB-34103.1 (the pocket), AMB-34103.2 (the user), AMB-34103.3 (limits)
- **What it does:** Keeps a fade going while the phone is in a pocket, and never restarts the sound when the user takes it out.
- **Rules and edge cases:**
  - 1. A fade keeps going with the phone in a pocket, on the rule in AMB-33000.
  - 2. The app never restarts the sound when the user takes the phone out, on the rule in AMB-34104.
  - 3. A user who takes it out sees the scene as it was, on the rule in AMB-34103.
  - 4. The app never changes the fade's own length for the pocket, on the rule in AMB-34103.
  - 5. A user who looks at the end sees the scene finished, not paused, on the rule in AMB-34100.
  - 6. The app never counts the pocket time as a scene stop, on the rule in AMB-34104.
  - 7. A user who turns the phone over sees the fade carry on, on the rule in AMB-34103.
- **Data:** the user's own scene settings.
- **API and events:** none.
- **UI:** the scene; states: in a pocket.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-34100.
- **Acceptance:**
  - [ ] Fade continues.
  - [ ] No restart.
  - [ ] State kept.
  - [ ] Length kept.
  - [ ] Finished, not paused.
- **Test plan:** unit (pocket path), manual script (start a scene and put the phone away).
- **Sources:** our design.
- **Baseline:** no rule covers a fade with the phone in a pocket at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-34104 What a fade never changes

- **Parent / sub-features:** child of AMB-34100, children AMB-34104.1 (the limits), AMB-34104.2 (the user), AMB-34104.3 (limits)
- **What it does:** Keeps a fade a change to how a scene ends, and never a change to the scene's sounds, its timer or the user's own volume.
- **Rules and edge cases:**
  - 1. A fade never changes the scene's own sounds, on the rule in AMB-34104.
  - 2. A fade never changes the scene's own timer, on the rule in AMB-32700.
  - 3. A fade never changes the user's own volume, on the rule in AMB-34104.
  - 4. A fade never changes another scene's own ending, on the rule in AMB-34104.
  - 5. A fade never changes a sound in a scene the user shared, on the rule in AMB-34104.
  - 6. A fade never changes the user's own hearing settings, on the rule in AMB-34104.
  - 7. A fade never changes the scene's own name or order, on the rule in AMB-34104.
- **Data:** none.
- **API and events:** none.
- **UI:** the scene editor; states: any fade.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-34100.
- **Acceptance:**
  - [ ] Sounds kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Other scenes kept.
  - [ ] Name and order kept.
- **Test plan:** unit (no stored change), manual script (set a fade and compare the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a fade never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
