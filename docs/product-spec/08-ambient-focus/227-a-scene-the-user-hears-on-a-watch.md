# 08.227 Ambient focus: a scene the user hears on a watch

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene is AMB-10600, a scene on another device is AMB-11802, and scenes are stored through `packages/db/src/repos/audio.ts`.

### AMB-22700 A scene the user hears on a watch

- **Parent / sub-features:** child of AMB-11802, children AMB-22700.1 (the watch), AMB-22700.2 (the user), AMB-22700.3 (limits)
- **What it does:** Lets a user play a scene through a watch's own speaker or earphones, and never plays it on both the watch and the phone.
- **Rules and edge cases:**
  - 1. A scene the user sends to a watch plays there and the phone's own sound stops, on the rule in AMB-11802.
  - 2. The app never plays a scene on two devices at once, on the rule in AMB-22701.
  - 3. A scene on a watch keeps its own layers and their own volumes, on the rule in AMB-10700.
  - 4. The app never changes the scene's saved volumes to fit the watch's own speaker.
  - 5. A user who takes the watch's own earphones out hears the scene stop, on the rule in AMB-11401.
  - 6. The app never shows the phone's own controls as if they moved the watch's own sound.
  - 7. A scene the watch cannot hold plays on the phone and the app never plays a part of it, on the rule in AMB-12800.
- **Data:** the user's own scene and the device it plays on.
- **API and events:** none.
- **UI:** the watch; states: playing on the watch.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scenes; `apps/web/src/lib/audio-engine.ts` for the playing device.
- **Dependencies:** AMB-11802.
- **Acceptance:**
  - [ ] Plays on the watch.
  - [ ] Phone silent.
  - [ ] Layers kept.
  - [ ] Earphones stop it.
  - [ ] Nothing partial.
- **Test plan:** unit (playing device recorded), manual script (send a scene to a watch and listen).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/audio.ts` holds the user's scenes at commit 37105ab and no rule covers a watch.
- **Arabic and RTL:** Direction independent.

### AMB-22701 A watch that drops the phone's own connection

- **Parent / sub-features:** child of AMB-22700, children AMB-22701.1 (the drop), AMB-22701.2 (the user), AMB-22701.3 (limits)
- **What it does:** Keeps a scene playing on a watch when the phone goes out of range, and never starts it on the phone instead.
- **Rules and edge cases:**
  - 1. A watch that loses the phone keeps the scene playing and the app never starts the same scene on the phone, on the rule in AMB-22700.
  - 2. The app never shows the phone's own app as playing a scene the watch holds.
  - 3. A user who comes back in range finds the watch's own place in the scene.
  - 4. The app never stops a scene on the watch because the phone's own connection dropped.
  - 5. A scene the watch cannot keep playing stops and the app never replaces it with another scene, on the rule in AMB-12803.
  - 6. The app never shows the user a line about the connection on the watch.
  - 7. A watch that reconnects does not restart the scene from its beginning, on the rule in AMB-22601.
- **Data:** the user's own scene and the device it plays on.
- **API and events:** none.
- **UI:** the watch; states: phone out of range.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scenes.
- **Dependencies:** AMB-22700.
- **Acceptance:**
  - [ ] Scene keeps playing.
  - [ ] Phone does not start it.
  - [ ] Place kept.
  - [ ] Nothing replaced.
  - [ ] No restart.
- **Test plan:** unit (playing device kept), manual script (walk away from the phone during a scene).
- **Sources:** our design.
- **Baseline:** no rule covers a watch that drops the phone's connection at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22702 A watch that shows what plays

- **Parent / sub-features:** child of AMB-22700, children AMB-22702.1 (the screen), AMB-22702.2 (the user), AMB-22702.3 (limits)
- **What it does:** Shows a scene's own name and its own remaining time on a watch, and never shows more than that.
- **Rules and edge cases:**
  - 1. A watch shows the scene's own name and the time it has left, on the rule in AMB-19701.
  - 2. The app never shows a scene's own layers on a watch's small screen.
  - 3. The app never shows the user's own listening history on a watch.
  - 4. A watch whose screen is off shows nothing and the app never lights it for a scene, on the rule in AMB-19501.
  - 5. The app never shows a scene's own name in a language the watch's own screen cannot hold, on the rule in AMB-22500.
  - 6. A user who raises their wrist sees the same name and time.
  - 7. The app never shows a notification for a scene that is already playing, on the rule in AMB-19503.
- **Data:** the user's own scene and its own remaining time.
- **API and events:** none.
- **UI:** the watch; states: screen on, off.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scenes; `packages/core/src/focus-timer.ts` for the time left.
- **Dependencies:** AMB-22700.
- **Acceptance:**
  - [ ] Name shown.
  - [ ] Time shown.
  - [ ] No layers.
  - [ ] No history.
  - [ ] No notification.
- **Test plan:** unit (watch screen fields), manual script (look at a watch during a scene).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds a scene's remaining time at commit 37105ab and no rule covers a watch's screen.
- **Arabic and RTL:** The name follows the watch's own direction.

### AMB-22703 A watch and a timer

- **Parent / sub-features:** child of AMB-22700, children AMB-22703.1 (the timer), AMB-22703.2 (the user), AMB-22703.3 (limits)
- **What it does:** Lets a user end a timer from a watch, and never keeps the scene playing on the watch after it ends.
- **Rules and edge cases:**
  - 1. A user who ends a timer from a watch hears the scene fade out on the watch, on the rule in AMB-19702.
  - 2. The app never keeps a scene playing on the watch after its own timer ends, on the rule in AMB-22700.
  - 3. The app never changes the timer's own length from a watch, on the rule in AMB-19700.
  - 4. A watch that ends a timer leaves the phone's own app showing the same end, on the rule in AMB-19704.
  - 5. The app never ends a break from a watch and keeps the scene, on the rule in AMB-19904.
  - 6. The app never shows the timer's own numbers on a watch's screen in a size the user cannot read, on the rule in AMB-22702.
  - 7. A user who ends a timer from a watch hears nothing more from the watch.
- **Data:** the user's own timer and the device it runs on.
- **API and events:** none.
- **UI:** the watch; states: timer ending.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer; `packages/db/src/repos/audio.ts` for the scene.
- **Dependencies:** AMB-22700.
- **Acceptance:**
  - [ ] Fade out on the watch.
  - [ ] Nothing keeps playing.
  - [ ] Length unchanged.
  - [ ] Phone agrees.
  - [ ] Silence after.
- **Test plan:** unit (end from a watch), manual script (end a timer on a watch and listen).
- **Sources:** our design.
- **Baseline:** no rule covers a watch and a timer at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22704 What a watch never changes

- **Parent / sub-features:** child of AMB-22700, children AMB-22704.1 (the limits), AMB-22704.2 (the user), AMB-22704.3 (limits)
- **What it does:** Keeps a watch a place a scene plays, and never a change to the scene, its own volumes, or the user's own history.
- **Rules and edge cases:**
  - 1. A watch never changes a scene's own layers or their own volumes, on the rule in AMB-10700.
  - 2. A watch never changes the user's own saved scenes.
  - 3. A watch never changes the user's own listening history beyond the time it played, on the rule in AMB-11100.
  - 4. A watch never changes the user's own timer's length, on the rule in AMB-19700.
  - 5. A watch never reaches another user, on the rule in AMB-13502.
  - 6. A watch never changes what the scene sounds like on the phone, on the rule in AMB-22700.
  - 7. A watch never keeps a scene playing after the user takes it off, on the rule in AMB-11401.
- **Data:** none.
- **API and events:** none.
- **UI:** the watch; states: any scene.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scenes.
- **Dependencies:** AMB-22700.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Saved scenes untouched.
  - [ ] Timer untouched.
  - [ ] Nothing reaches others.
  - [ ] Phone sound unchanged.
- **Test plan:** unit (nothing stored), manual script (play a scene on a watch and read it on the phone).
- **Sources:** our design.
- **Baseline:** no rule covers what a watch never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
