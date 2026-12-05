# 08.217 Ambient focus: a scene the user plays with the phone face down

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that plays after the phone locks is AMB-12803, a session the user starts while carrying the device is AMB-20104, and the session screen lives in `apps/web/src/components`.

### AMB-21700 A scene the user plays with the phone face down

- **Parent / sub-features:** child of AMB-12803, children AMB-21700.1 (the scene), AMB-21700.2 (the user), AMB-21700.3 (limits)
- **What it does:** Keeps a scene playing with the phone face down on a desk, and never stops it because the screen went dark.
- **Rules and edge cases:**
  - 1. A scene keeps playing with the phone face down and the app never stops it when the screen goes dark, on the rule in AMB-12803.
  - 2. The app never changes the scene's own volume when the screen goes dark.
  - 3. The app never ends the session because the screen is dark, on the rule in AMB-19700.
  - 4. The app never turns the sound off to save the battery without the listener asking, on the rule in AMB-11802.
  - 5. A scene the listener starts face down plays as any other.
  - 6. The app never shows a notification the listener did not ask for while the phone lies face down.
  - 7. The app never changes the scene's own place on its clock while the screen is dark, on the rule in AMB-19501.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: screen lit, screen dark.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for playback; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-12803.
- **Acceptance:**
  - [ ] Keeps playing.
  - [ ] Volume kept.
  - [ ] Session kept.
  - [ ] No battery cut.
  - [ ] No notification.
- **Test plan:** unit (dark screen state), manual script (start a scene and lay the phone face down).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds playback at commit 37105ab and no rule covers a phone lying face down.
- **Arabic and RTL:** Direction independent.

### AMB-21701 The screen while the phone is face down

- **Parent / sub-features:** child of AMB-21700, children AMB-21701.1 (the screen), AMB-21701.2 (the user), AMB-21701.3 (limits)
- **What it does:** Keeps a session's own screen from waking the listener when the phone is turned over, and never leaves a screen that burns while nobody reads it.
- **Rules and edge cases:**
  - 1. The screen goes dark after the time the phone sets and the app never keeps it lit for the session.
  - 2. The app never shows the session screen lit because a scene is playing.
  - 3. The app never draws the session screen while it is dark.
  - 4. A listener who turns the phone over sees the session screen as they left it.
  - 5. The app never counts the dark screen as a pause, on the rule in AMB-19704.
  - 6. The app never shows the session's own timer on a dark screen.
  - 7. The app never changes the phone's own screen setting, on the rule in AMB-20404.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: lit, dark.
- **Repo placement:** the session screen in `apps/web/src/components`; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-21700.
- **Acceptance:**
  - [ ] Screen dark.
  - [ ] Nothing drawn.
  - [ ] Screen as left.
  - [ ] Not a pause.
  - [ ] Setting untouched.
- **Test plan:** unit (screen state), manual script (turn the phone over mid session and back).
- **Sources:** our design.
- **Baseline:** no rule covers the screen while a phone lies face down at commit 37105ab.
- **Arabic and RTL:** The session screen follows the app's own direction.

### AMB-21702 A session that starts while the phone is face down

- **Parent / sub-features:** child of AMB-21700, children AMB-21702.1 (the start), AMB-21702.2 (the user), AMB-21702.3 (limits)
- **What it does:** Starts a session from the widget or a shortcut while the phone lies face down, and never asks the listener to lift it.
- **Rules and edge cases:**
  - 1. A session started from the widget with the phone face down plays as any other, on the rule in AMB-12100.
  - 2. The app never waits for the screen to light before it starts the scene.
  - 3. The app never shows the session screen because the session started.
  - 4. The app never starts a second session when the listener presses the widget twice, on the rule in AMB-12101.
  - 5. A shortcut pressed with the phone face down starts one session with the length it carries, on the rule in AMB-10702.
  - 6. The app never counts the start as a mistake because the screen stayed dark.
  - 7. The app never changes the scene the widget starts, on the rule in AMB-12102.
- **Data:** none.
- **API and events:** none.
- **UI:** the widget; states: phone face down.
- **Repo placement:** the widget in `apps/web/src/components`; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-21700.
- **Acceptance:**
  - [ ] Starts without the screen.
  - [ ] One session.
  - [ ] Length carried.
  - [ ] Scene as set.
  - [ ] Nothing shown.
- **Test plan:** unit (start with the screen dark), manual script (press the widget with the phone face down).
- **Sources:** our design.
- **Baseline:** no rule covers a session started face down at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-21703 A phone picked up mid session

- **Parent / sub-features:** child of AMB-21700, children AMB-21703.1 (the pickup), AMB-21703.2 (the user), AMB-21703.3 (limits)
- **What it does:** Shows the listener the session they left when they pick the phone up, and never restarts it to show it.
- **Rules and edge cases:**
  - 1. A phone picked up shows the running session as it stands and the app never restarts the scene.
  - 2. The app never shows the session screen from its own first moment.
  - 3. The app never pauses the session because the listener looked at it.
  - 4. The app never changes the scene's own volume when the screen lights, on the rule in AMB-21700.
  - 5. A listener who picks the phone up during a cross fade hears the scene carry on, on the rule in AMB-21501.
  - 6. The app never counts the pickup as the session starting, on the rule in AMB-19700.
  - 7. The app never shows a different scene from the one playing.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: picked up.
- **Repo placement:** the session screen in `apps/web/src/components`; `packages/core/src/focus-timer.ts` for the session.
- **Dependencies:** AMB-21700.
- **Acceptance:**
  - [ ] Current state shown.
  - [ ] No restart.
  - [ ] Not paused.
  - [ ] Volume kept.
  - [ ] Scene matches.
- **Test plan:** unit (screen shown mid session), manual script (start a scene face down, then pick the phone up).
- **Sources:** our design.
- **Baseline:** no rule covers a phone picked up mid session at commit 37105ab.
- **Arabic and RTL:** The screen follows the app's own direction.

### AMB-21704 What a face down phone never changes

- **Parent / sub-features:** child of AMB-21700, children AMB-21704.1 (the limits), AMB-21704.2 (the user), AMB-21704.3 (limits)
- **What it does:** Keeps the phone's own position out of the app's decisions, and never a reason to change a scene, a setting, or a record.
- **Rules and edge cases:**
  - 1. A phone lying face down never changes a scene's own settings or its place in the listener's list, on the rule in AMB-13300.
  - 2. A phone lying face down never changes what a session's own record holds, on the rule in AMB-19704.
  - 3. A phone lying face down never makes the app end a session early, on the rule in AMB-13803.
  - 4. A phone lying face down never changes the app's own volume for the next session, on the rule in AMB-21203.
  - 5. A phone lying face down never changes a scene the listener shares, on the rule in AMB-16700.
  - 6. A phone lying face down never makes the chime silent, on the rule in AMB-11104.
  - 7. A phone lying face down never changes the app's own battery saving, on the rule in AMB-11804.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: any position.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session; `packages/core/src/focus-soundscape.ts` for the scenes.
- **Dependencies:** AMB-21700.
- **Acceptance:**
  - [ ] Scenes untouched.
  - [ ] Record untouched.
  - [ ] Session not cut.
  - [ ] Chime unchanged.
  - [ ] Battery rules unchanged.
- **Test plan:** unit (no settings changed), manual script (run a full session with the phone face down).
- **Sources:** our design.
- **Baseline:** no rule covers what a face down phone never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
