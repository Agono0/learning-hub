# 08.285 Ambient focus: a scene the user plays with the phone's battery saver on

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A cut that runs the battery down is AMB-28400, the audio engine is `apps/web/src/lib/audio-engine.ts`, and the timer is `packages/core/src/focus-timer.ts`.

### AMB-28500 A scene the user plays with the phone's battery saver on

- **Parent / sub-features:** child of AMB-28400, children AMB-28500.1 (the saver), AMB-28500.2 (the user), AMB-28500.3 (limits)
- **What it does:** Keeps a scene playing while the phone's own battery saver is on, and never stops the sound to save power without the user's word.
- **Rules and edge cases:**
  - 1. A scene plays with the phone's battery saver on, on the rule in AMB-28400.
  - 2. The app never stops the sound on its own to save power, on the rule in AMB-28504.
  - 3. A user who starts a session with the saver on hears it play as any other, on the rule in AMB-28500.
  - 4. The app never drops a layer because the saver is on, on the rule in AMB-28504.
  - 5. A user whose saver turns on mid session hears no break, on the rule in AMB-28500.
  - 6. The app never counts a session with the saver on as a shorter one, on the rule in AMB-15603.
  - 7. A user who turns the saver off hears the scene as before, on the rule in AMB-28501.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: battery saver on.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28400.
- **Acceptance:**
  - [ ] Plays with the saver on.
  - [ ] Nothing stopped for power.
  - [ ] Every layer plays.
  - [ ] No break when it turns on.
  - [ ] Same length recorded.
- **Test plan:** unit (saver path), manual script (turn battery saver on and start a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers the phone's battery saver.
- **Arabic and RTL:** Direction independent.

### AMB-28501 A saver that thins the scene

- **Parent / sub-features:** child of AMB-28500, children AMB-28501.1 (the thinning), AMB-28501.2 (the user), AMB-28501.3 (limits)
- **What it does:** Lets the phone's own saver thin a scene when the user allows it, and never thins it silently.
- **Rules and edge cases:**
  - 1. A saver that thins a scene says so in one plain line, on the rule in AMB-28500.
  - 2. The app never thins a scene without the user's own word, on the rule in AMB-28504.
  - 3. A user who allows thinning hears the scene with fewer layers, on the rule in AMB-28501.
  - 4. The app never removes a layer the user locked, on the rule in AMB-26400.
  - 5. A user who turns thinning off hears the full scene again, on the rule in AMB-28500.
  - 6. The app never counts a thinned session as a different scene, on the rule in AMB-15603.
  - 7. A user whose battery fills again sees the full scene come back, on the rule in AMB-28501.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: thinned.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28500.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing thinned silently.
  - [ ] Fewer layers when allowed.
  - [ ] Locked layers kept.
  - [ ] Full scene on turning it off.
- **Test plan:** unit (thinning path), manual script (allow thinning on a low battery and listen).
- **Sources:** our design.
- **Baseline:** no rule covers a saver that thins the scene at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-28502 A session the saver ends early

- **Parent / sub-features:** child of AMB-28500, children AMB-28502.1 (the early end), AMB-28502.2 (the user), AMB-28502.3 (limits)
- **What it does:** Ends a session when the saver says the phone must stop, and never counts the rest of the stretch as heard.
- **Rules and edge cases:**
  - 1. A session the phone stops ends where it stopped, on the rule in AMB-28500.
  - 2. The app never counts the stretch after a stop as heard, on the rule in AMB-28504.
  - 3. A user whose session stopped sees the stretch it ran kept, on the rule in AMB-15603.
  - 4. The app never restarts a stopped session on its own, on the rule in AMB-28502.
  - 5. A user who starts again after a stop sees a fresh session, on the rule in AMB-5000.
  - 6. The app never counts a stop as the user's own end, on the rule in AMB-28504.
  - 7. A user whose phone has charge again sees the scene play as any other, on the rule in AMB-28500.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: stopped by the phone.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28500.
- **Acceptance:**
  - [ ] Ends where it stopped.
  - [ ] Nothing counted after.
  - [ ] Stretch kept.
  - [ ] No restart on its own.
  - [ ] Not the user's end.
- **Test plan:** unit (early end path), manual script (run a session until the phone stops it).
- **Sources:** our design.
- **Baseline:** no rule covers a session the saver ends early at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28503 A scene the user plays with the saver on and the screen off

- **Parent / sub-features:** child of AMB-28500, children AMB-28503.1 (the dark screen), AMB-28503.2 (the user), AMB-28503.3 (limits)
- **What it does:** Keeps a scene playing with the saver on and the screen dark, and never makes the user keep the screen lit to hear it.
- **Rules and edge cases:**
  - 1. A scene plays with the screen dark and the saver on, on the rule in AMB-28500.
  - 2. The app never asks the user to keep the screen lit for a session, on the rule in AMB-28504.
  - 3. A user who turns the screen off hears the scene keep playing, on the rule in AMB-28503.
  - 4. The app never raises the phone's own brightness to keep a session alive, on the rule in AMB-28503.
  - 5. A user who turns the screen on sees the session as it is, on the rule in AMB-26301.
  - 6. The app never counts a dark screen as a paused session, on the rule in AMB-28504.
  - 7. A user whose session ends in the dark hears the end on the phone's own speaker rule, on the rule in AMB-9600.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: screen dark.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28500.
- **Acceptance:**
  - [ ] Plays in the dark.
  - [ ] No screen lit for it.
  - [ ] Brightness untouched.
  - [ ] Session shown as it is.
  - [ ] Not counted as paused.
- **Test plan:** unit (dark path), manual script (start a session and turn the screen off).
- **Sources:** our design.
- **Baseline:** no rule covers a scene with the saver on and the screen off at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28504 What the battery saver never changes

- **Parent / sub-features:** child of AMB-28500, children AMB-28504.1 (the limits), AMB-28504.2 (the user), AMB-28504.3 (limits)
- **What it does:** Keeps the saver a fact about the phone's own power, and never a change to the user's scenes, their record, or the app's own settings.
- **Rules and edge cases:**
  - 1. The saver never changes the user's own scenes or their layers, on the rule in AMB-200.
  - 2. The saver never changes the user's own record beyond the stretch heard, on the rule in AMB-15603.
  - 3. The saver never changes the app's own default scene, on the rule in AMB-21000.
  - 4. The saver never changes the phone's own volume, on the rule in AMB-9600.
  - 5. The saver never changes another person's own session on the phone, on the rule in AMB-23600.
  - 6. The saver never changes a scene's own files on the phone, on the rule in AMB-18000.
  - 7. The saver never changes what the app stores about the user, on the rule in AMB-28504.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any saver state.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28500.
- **Acceptance:**
  - [ ] Scenes kept.
  - [ ] Record honest.
  - [ ] Default kept.
  - [ ] Volume kept.
  - [ ] Files kept.
- **Test plan:** unit (no stored change), manual script (run a session with the saver on and read the record).
- **Sources:** our design.
- **Baseline:** no rule covers what the battery saver never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
