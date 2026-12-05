# 08.219 Ambient focus: a scene whose end chime the user turns off

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The chime at the end of a session is AMB-11100, a chime on a device with no sound is AMB-11103, and a scene's settings live in `packages/core/src/focus-soundscape.ts`.

### AMB-21900 A scene whose end chime the user turns off

- **Parent / sub-features:** child of AMB-11100, children AMB-21900.1 (the chime), AMB-21900.2 (the listener), AMB-21900.3 (limits)
- **What it does:** Lets a user end a session in silence, and never lets the silence reach a session that needs the chime.
- **Rules and edge cases:**
  - 1. A scene whose chime the user turned off ends without a sound and the app never plays one anyway, on the rule in AMB-11100.
  - 2. The app never changes the scene's own layers or its own volume through the setting.
  - 3. The setting belongs to the scene and the app never applies it to another scene, on the rule in AMB-21902.
  - 4. The app never shows the listener a line at the end of a session without a chime.
  - 5. A session that ends without a chime still ends at its own time, on the rule in AMB-19700.
  - 6. The app never turns the setting on by itself after an update, on the rule in AMB-20201.
  - 7. The app never sends the setting anywhere and never counts it as a change to the scene, on the rule in AMB-20903.
- **Data:** the scene's own chime setting.
- **API and events:** none.
- **UI:** the scene's settings; states: chime on, chime off.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the setting; `apps/web/src/lib/audio-engine.ts` for the chime.
- **Dependencies:** AMB-11100.
- **Acceptance:**
  - [ ] No chime.
  - [ ] Scene sound kept.
  - [ ] Per scene.
  - [ ] Nothing shown at the end.
  - [ ] Session ends on time.
- **Test plan:** unit (chime skipped), manual script (turn a scene's chime off and let a session end).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds the scene's settings at commit 37105ab and no rule covers turning the end chime off.
- **Arabic and RTL:** Direction independent.

### AMB-21901 A session that ends without a chime

- **Parent / sub-features:** child of AMB-21900, children AMB-21901.1 (the end), AMB-21901.2 (the listener), AMB-21901.3 (limits)
- **What it does:** Ends a session with no sound at all when the chime is off, and never leaves a scene fading into a silence the listener did not expect.
- **Rules and edge cases:**
  - 1. A session whose chime is off brings the scene down to silence and the app never cuts the sound at the end, on the rule in AMB-21002.
  - 2. The app never plays a shorter version of the chime in its place.
  - 3. The app never shows the listener a sign on the screen that the chime was off.
  - 4. A listener who ends the session early hears the same silence.
  - 5. The app never keeps the session's own clock running past its end because nothing sounded, on the rule in AMB-19701.
  - 6. The app never plays the chime on the next session the listener starts, on the rule in AMB-21902.
  - 7. A device on silent and a device with sound end the same way.
- **Data:** the scene's own chime setting.
- **API and events:** none.
- **UI:** the session screen; states: ending in silence.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the end; `apps/web/src/lib/audio-engine.ts` for the sound.
- **Dependencies:** AMB-21900.
- **Acceptance:**
  - [ ] Ends in silence.
  - [ ] Scene faded out.
  - [ ] No sign shown.
  - [ ] Clock stops.
  - [ ] Next session unaffected.
- **Test plan:** unit (no chime at the end), manual script (end a session with the chime off).
- **Sources:** our design.
- **Baseline:** no rule covers a session that ends with no chime at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21902 A chime turned off for one scene only

- **Parent / sub-features:** child of AMB-21900, children AMB-21902.1 (the scene), AMB-21902.2 (the listener), AMB-21902.3 (limits)
- **What it does:** Keeps a chime setting with the scene it belongs to, and never lets one scene's silence reach the next.
- **Rules and edge cases:**
  - 1. A scene with the chime off ends in silence while another scene keeps its chime, on the rule in AMB-21900.
  - 2. The app never shows the setting in the app's own settings, on the rule in AMB-21200.
  - 3. A scene the user copies keeps its own chime setting, on the rule in AMB-20800.
  - 4. The app never changes the setting when the listener switches scenes mid session, on the rule in AMB-21001.
  - 5. A scene the user shares keeps its own chime setting for the people who use it, on the rule in AMB-16700.
  - 6. The app never applies a chime setting from a scene the listener has not opened.
  - 7. The app never shows a list of scenes with the chime off.
- **Data:** the scene's own chime setting.
- **API and events:** none.
- **UI:** the scene's settings; states: per scene.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the setting.
- **Dependencies:** AMB-21900.
- **Acceptance:**
  - [ ] Per scene.
  - [ ] Not in app settings.
  - [ ] Copy keeps it.
  - [ ] Switch keeps it.
  - [ ] No list.
- **Test plan:** unit (setting per scene), manual script (turn one scene's chime off and use another).
- **Sources:** our design.
- **Baseline:** no rule covers a chime setting kept per scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21903 Turning the chime back on

- **Parent / sub-features:** child of AMB-21900, children AMB-21903.1 (the change), AMB-21903.2 (the listener), AMB-21903.3 (limits)
- **What it does:** Brings a scene's chime back in one step, and never makes the listener start a session to find out whether it works.
- **Rules and edge cases:**
  - 1. One control turns the chime back on and the app never asks the listener to confirm.
  - 2. The app never plays the chime to show that it is on.
  - 3. The next session that ends with that scene plays the chime, on the rule in AMB-11100.
  - 4. The app never changes a session already running when the chime comes back, on the rule in AMB-21901.
  - 5. The app never keeps a copy of the scene with the chime off, on the rule in AMB-20904.
  - 6. The app never shows the listener a line about the change.
  - 7. The app never turns the chime back on by itself, on the rule in AMB-21900.
- **Data:** the scene's own chime setting.
- **API and events:** none.
- **UI:** the scene's settings; states: back on.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the setting.
- **Dependencies:** AMB-21900.
- **Acceptance:**
  - [ ] One step.
  - [ ] No test sound.
  - [ ] Next session plays it.
  - [ ] Running session unchanged.
  - [ ] Nothing shown.
- **Test plan:** unit (setting restored), manual script (turn the chime back on and end a session).
- **Sources:** our design.
- **Baseline:** no rule covers turning a chime back on at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21904 What a turned off chime never changes

- **Parent / sub-features:** child of AMB-21900, children AMB-21904.1 (the limits), AMB-21904.2 (the listener), AMB-21904.3 (limits)
- **What it does:** Keeps a silent chime a setting about sound, and never a change to the session, the scene, or the record.
- **Rules and edge cases:**
  - 1. A turned off chime never changes a session's own length or its own start, on the rule in AMB-19700.
  - 2. A turned off chime never changes what a session's own record holds, on the rule in AMB-19704.
  - 3. A turned off chime never changes the scene's own layers or its own volume, on the rule in AMB-19501.
  - 4. A turned off chime never changes the scene's own name or its place in the listener's list, on the rule in AMB-13300.
  - 5. A turned off chime never reaches another scene, on the rule in AMB-21902.
  - 6. A turned off chime never changes what a scene the user shares sounds like, on the rule in AMB-16700.
  - 7. A turned off chime never survives into a scene the listener starts next.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any setting.
- **Repo placement:** `packages/core/src/focus-soundscape.ts` for the scene; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-21900.
- **Acceptance:**
  - [ ] Length unchanged.
  - [ ] Record clean.
  - [ ] Layers untouched.
  - [ ] Name and place kept.
  - [ ] Other scenes unaffected.
- **Test plan:** unit (setting has no other effect), manual script (compare two sessions, one with the chime off).
- **Sources:** our design.
- **Baseline:** no rule covers what a turned off chime never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
