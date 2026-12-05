# 08.244 Ambient focus: a scene whose own start the user delays

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene is AMB-10600, a scene that fades in is AMB-21000, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-24400 A scene whose own start the user delays

- **Parent / sub-features:** child of AMB-10600, children AMB-24400.1 (the delay), AMB-24400.2 (the user), AMB-24400.3 (limits)
- **What it does:** Lets a user start a scene after a pause they set, and never starts it before the pause is over.
- **Rules and edge cases:**
  - 1. A delayed scene starts after the user's own pause and the app never starts it earlier, on the rule in AMB-10600.
  - 2. The app never plays a sound during the pause, on the rule in AMB-11103.
  - 3. A user who sets a delay sees the app's own screen show the wait, on the rule in AMB-24401.
  - 4. The app never counts the pause in the scene's own time, on the rule in AMB-19700.
  - 5. A scene with a delay fades in at its own start, on the rule in AMB-21000.
  - 6. The app never keeps a delay for the next scene, on the rule in AMB-24404.
  - 7. A user who starts a scene with a delay on a locked phone hears it start, on the rule in AMB-22502.
- **Data:** the user's own delay.
- **API and events:** none.
- **UI:** the app; states: waiting, started.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the start.
- **Dependencies:** AMB-10600.
- **Acceptance:**
  - [ ] Starts after the pause.
  - [ ] Nothing early.
  - [ ] Nothing played during.
  - [ ] Fades in.
  - [ ] Not kept for the next scene.
- **Test plan:** unit (delay respected), manual script (set a delay of a minute and listen).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds a scene's start at commit 37105ab and no rule covers a delay.
- **Arabic and RTL:** Direction independent.

### AMB-24401 A delay the user forgets

- **Parent / sub-features:** child of AMB-24400, children AMB-24401.1 (the forgetting), AMB-24401.2 (the user), AMB-24401.3 (limits)
- **What it does:** Keeps a delayed scene from starting as a surprise after the user walked away, and never ends the wait on its own.
- **Rules and edge cases:**
  - 1. A delay the user set stays as they set it and the app never starts the scene before its own time, on the rule in AMB-24400.
  - 2. A user who comes back finds the app's own screen showing the wait or the scene playing, on the rule in AMB-24400.
  - 3. The app never extends a delay the user forgot.
  - 4. The app never shows a notification about a delayed start, on the rule in AMB-19503.
  - 5. A user who ends the delay before its time hears the scene start at once, on the rule in AMB-24403.
  - 6. The app never counts a delay the user cancelled, on the rule in AMB-24404.
  - 7. A scene with a delay the phone slept through starts when the phone wakes if its own time passed, on the rule in AMB-23301.
- **Data:** the user's own delay.
- **API and events:** none.
- **UI:** the app; states: waiting a long time.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the start.
- **Dependencies:** AMB-24400.
- **Acceptance:**
  - [ ] Delay kept.
  - [ ] No notification.
  - [ ] Ends early works.
  - [ ] Sleep handled.
  - [ ] Cancelled not counted.
- **Test plan:** unit (delay across a sleep), manual script (set a delay and lock the phone).
- **Sources:** our design.
- **Baseline:** no rule covers a delay the user forgets at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24402 A delay and a timer

- **Parent / sub-features:** child of AMB-24400, children AMB-24402.1 (the timer), AMB-24402.2 (the user), AMB-24402.3 (limits)
- **What it does:** Keeps a scene's own timer starting with the scene and not with the delay, and never shortens the timer by the wait.
- **Rules and edge cases:**
  - 1. A timer starts when the scene starts and not when the user set the delay, on the rule in AMB-19700.
  - 2. The app never counts the delay in the timer's own length, on the rule in AMB-24400.
  - 3. A user who sets a delay and a timer of twenty minutes hears twenty minutes of scene.
  - 4. The app never ends the timer during the delay, on the rule in AMB-24401.
  - 5. A user who ends the delay early gets the whole timer, on the rule in AMB-24403.
  - 6. The app never shows the timer's own numbers during the delay, on the rule in AMB-19701.
  - 7. A scene with a delay and a timer ends at the timer's own end, on the rule in AMB-19702.
- **Data:** the user's own delay and timer.
- **API and events:** none.
- **UI:** the app; states: delay then timer.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer.
- **Dependencies:** AMB-24400.
- **Acceptance:**
  - [ ] Timer starts with the scene.
  - [ ] Full length.
  - [ ] Not ended during the wait.
  - [ ] Numbers hidden during the wait.
  - [ ] Ends at the timer.
- **Test plan:** unit (timer start), manual script (set a delay and a short timer).
- **Sources:** our design.
- **Baseline:** no rule covers a delay and a timer at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24403 A delay the user ends early

- **Parent / sub-features:** child of AMB-24400, children AMB-24403.1 (the end), AMB-24403.2 (the user), AMB-24403.3 (limits)
- **What it does:** Lets a user start the scene before the delay is over, and never leaves the delay running behind it.
- **Rules and edge cases:**
  - 1. A user who ends a delay early hears the scene start at once, on the rule in AMB-24400.
  - 2. The app never keeps the delay running after the scene started, on the rule in AMB-24400.
  - 3. A scene that starts early fades in as it would have, on the rule in AMB-21000.
  - 4. The app never counts the part of the delay the user skipped, on the rule in AMB-24404.
  - 5. A user who ends a delay early keeps their own timer as they set it, on the rule in AMB-24402.
  - 6. The app never shows a line about the early start.
  - 7. A scene started early plays from its beginning, on the rule in AMB-22601.
- **Data:** the user's own delay.
- **API and events:** none.
- **UI:** the app; states: started early.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the start.
- **Dependencies:** AMB-24400.
- **Acceptance:**
  - [ ] Starts at once.
  - [ ] Delay stops.
  - [ ] Fades in.
  - [ ] Timer kept.
  - [ ] From the beginning.
- **Test plan:** unit (early start), manual script (end a delay after ten seconds).
- **Sources:** our design.
- **Baseline:** no rule covers a delay ended early at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-24404 What a delay never changes

- **Parent / sub-features:** child of AMB-24400, children AMB-24404.1 (the limits), AMB-24404.2 (the user), AMB-24404.3 (limits)
- **What it does:** Keeps a delay a wait before a scene starts, and never a change to the scene, the timer, or anyone else's listening.
- **Rules and edge cases:**
  - 1. A delay never changes a scene's own layers or their own volumes, on the rule in AMB-10700.
  - 2. A delay never changes the user's own saved scenes.
  - 3. A delay never changes the user's own listening history, on the rule in AMB-11100.
  - 4. A delay never changes the timer's own length, on the rule in AMB-19700.
  - 5. A delay never reaches another user, on the rule in AMB-13502.
  - 6. A delay never changes what the scene sounds like for anyone else, on the rule in AMB-15603.
  - 7. A delay never changes the scene list's own order, on the rule in AMB-13300.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any delay.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the start.
- **Dependencies:** AMB-24400.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Saved scenes untouched.
  - [ ] History untouched.
  - [ ] Timer untouched.
  - [ ] List order unchanged.
- **Test plan:** unit (nothing stored beyond the delay), manual script (set a delay and read the scene).
- **Sources:** our design.
- **Baseline:** no rule covers what a delay never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
