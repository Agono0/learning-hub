# 08.295 Ambient focus: a session the user runs outdoors in the sun

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene the user plays while walking is AMB-28000, the device going to sleep during a session is AMB-5900, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-29500 A session the user runs outdoors in the sun

- **Parent / sub-features:** child of AMB-28000, children AMB-29500.1 (the sun), AMB-29500.2 (the user), AMB-29500.3 (limits)
- **What it does:** Keeps a session playing while the phone heats in the sun, and never stops it without saying why.
- **Rules and edge cases:**
  - 1. A session keeps playing while the phone warms in the sun, on the rule in AMB-28000.
  - 2. The app never stops a session for heat without one plain line, on the rule in AMB-29504.
  - 3. A user in the sun sees the session as it is, on the rule in AMB-29500.
  - 4. The app never raises the phone's own brightness to be seen in the sun, on the rule in AMB-29504.
  - 5. A user whose phone gets too hot hears the scene stop with the reason shown, on the rule in AMB-29501.
  - 6. The app never counts a heat stop as the user's own end, on the rule in AMB-29504.
  - 7. A user who moves into the shade hears the scene play as any other, on the rule in AMB-29500.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: in the sun.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28000.
- **Acceptance:**
  - [ ] Keeps playing.
  - [ ] Reason shown on a heat stop.
  - [ ] Brightness untouched.
  - [ ] Not counted as the user's end.
  - [ ] Plays in the shade.
- **Test plan:** unit (heat path), manual script (run a session outdoors on a hot day).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a session in the sun.
- **Arabic and RTL:** The reason line reads in the user's own direction.

### AMB-29501 A phone that stops a session for heat

- **Parent / sub-features:** child of AMB-29500, children AMB-29501.1 (the stop), AMB-29501.2 (the user), AMB-29501.3 (limits)
- **What it does:** Ends a session when the phone must cool, keeps the stretch it ran, and never starts it again on its own.
- **Rules and edge cases:**
  - 1. A session the phone stops for heat ends where it stopped, on the rule in AMB-29500.
  - 2. The app never counts the stretch after a heat stop as heard, on the rule in AMB-29504.
  - 3. A user whose session stopped sees the stretch kept, on the rule in AMB-15603.
  - 4. The app never restarts a session on its own once the phone cools, on the rule in AMB-29501.
  - 5. A user who starts again in the shade sees a fresh session, on the rule in AMB-5000.
  - 6. The app never counts a heat stop as a pause, on the rule in AMB-29504.
  - 7. A user who wants to know why sees one plain sentence about the phone's own heat, on the rule in AMB-29501.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: stopped for heat.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29500.
- **Acceptance:**
  - [ ] Ends where it stopped.
  - [ ] Nothing counted after.
  - [ ] Stretch kept.
  - [ ] No restart on its own.
  - [ ] Reason in one sentence.
- **Test plan:** unit (heat stop path), manual script (run a session until the phone stops for heat).
- **Sources:** our design.
- **Baseline:** no rule covers a phone that stops a session for heat at commit 37105ab.
- **Arabic and RTL:** The sentence reads in the user's own direction.

### AMB-29502 A scene the user cannot see the screen for

- **Parent / sub-features:** child of AMB-29500, children AMB-29502.1 (the screen), AMB-29502.2 (the user), AMB-29502.3 (limits)
- **What it does:** Lets a user run a session without reading the screen in bright sun, and never needs them to shade the phone to stop it.
- **Rules and edge cases:**
  - 1. A session can be stopped with a spoken word in bright sun, on the rule in AMB-26900.
  - 2. The app never needs the screen to be readable to stop a session, on the rule in AMB-29504.
  - 3. A user who speaks the word sees the session stop at once, on the rule in AMB-29502.
  - 4. The app never raises the level because the screen is hard to see, on the rule in AMB-29502.
  - 5. A user who puts the phone away hears the session as it is, on the rule in AMB-29500.
  - 6. The app never counts a spoken stop as a different end, on the rule in AMB-29504.
  - 7. A user who comes into the shade sees the screen as any other, on the rule in AMB-29502.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: bright sun.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29500.
- **Acceptance:**
  - [ ] Spoken stop works.
  - [ ] Screen not needed.
  - [ ] Stops at once.
  - [ ] Level untouched.
  - [ ] Same end by tap.
- **Test plan:** unit (bright path), manual script (stop a session in direct sun with the screen hard to read).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the user cannot see the screen for at commit 37105ab.
- **Arabic and RTL:** The spoken word works in the user's own language.

### AMB-29503 A session that runs through a rain shower

- **Parent / sub-features:** child of AMB-29500, children AMB-29503.1 (the shower), AMB-29503.2 (the user), AMB-29503.3 (limits)
- **What it does:** Keeps a session going through a rain shower with the phone under cover, and never asks the user to touch a wet screen.
- **Rules and edge cases:**
  - 1. A session keeps playing with the phone under cover, on the rule in AMB-29500.
  - 2. The app never asks for a wet screen to be touched, on the rule in AMB-29504.
  - 3. A user in a shower hears the scene unchanged, on the rule in AMB-29503.
  - 4. The app never stops a session because the phone's own screen got a drop on it, on the rule in AMB-29400.
  - 5. A user who waits out the shower sees the session still running, on the rule in AMB-26301.
  - 6. The app never counts a shower as a pause, on the rule in AMB-29504.
  - 7. A user whose session ends in the shower sees the stretch kept, on the rule in AMB-15603.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: rain.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29500.
- **Acceptance:**
  - [ ] Keeps playing.
  - [ ] Nothing needs a wet tap.
  - [ ] Still running after.
  - [ ] No stop from a drop.
  - [ ] Stretch kept.
- **Test plan:** unit (rain path), manual script (run a session outdoors through a shower).
- **Sources:** our design.
- **Baseline:** no rule covers a session through a rain shower at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29504 What the outdoors never changes

- **Parent / sub-features:** child of AMB-29500, children AMB-29504.1 (the limits), AMB-29504.2 (the user), AMB-29504.3 (limits)
- **What it does:** Keeps the outdoors a place the user listens, and never a change to their scenes, their record, or the phone's own settings.
- **Rules and edge cases:**
  - 1. The outdoors never changes the user's own scenes or their layers, on the rule in AMB-200.
  - 2. The outdoors never changes the user's own record beyond the stretch heard, on the rule in AMB-15603.
  - 3. The outdoors never changes the phone's own volume, on the rule in AMB-9600.
  - 4. The outdoors never changes the app's own default scene, on the rule in AMB-21000.
  - 5. The outdoors never changes another person's own session, on the rule in AMB-23600.
  - 6. The outdoors never changes the session's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 7. The outdoors never changes what the app stores about the user, on the rule in AMB-29504.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any outdoor session.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29500.
- **Acceptance:**
  - [ ] Scenes kept.
  - [ ] Record honest.
  - [ ] Volume kept.
  - [ ] Default kept.
  - [ ] Length kept.
- **Test plan:** unit (no stored change), manual script (run a session outdoors and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what the outdoors never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
