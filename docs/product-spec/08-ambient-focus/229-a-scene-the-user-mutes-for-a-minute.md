# 08.229 Ambient focus: a scene the user mutes for a minute

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene is AMB-10600, a scene the user pauses is AMB-19900, and the sound engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-22900 A scene the user mutes for a minute

- **Parent / sub-features:** child of AMB-19900, children AMB-22900.1 (the mute), AMB-22900.2 (the user), AMB-22900.3 (limits)
- **What it does:** Lets a user silence a playing scene for a short while and have it come back by itself, and never pauses the scene's own time.
- **Rules and edge cases:**
  - 1. A muted scene goes silent and its own timer keeps running, on the rule in AMB-19900.
  - 2. The scene comes back at its own volumes when the mute ends, on the rule in AMB-22901.
  - 3. The app never keeps the mute for longer than the user asked.
  - 4. A user who mutes a scene that is already paused hears nothing when it resumes, on the rule in AMB-22902.
  - 5. The app never counts a muted stretch as silence in the scene's own history, on the rule in AMB-11100.
  - 6. A mute the user sets twice in a row replaces the first, on the rule in AMB-22903.
  - 7. The app never shows the mute as a change to the scene.
- **Data:** the playing scene's own mute state.
- **API and events:** none.
- **UI:** the app; states: muted, playing.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene; `packages/core/src/focus-timer.ts` for the time.
- **Dependencies:** AMB-19900.
- **Acceptance:**
  - [ ] Silent while muted.
  - [ ] Timer keeps running.
  - [ ] Back at its volumes.
  - [ ] Length kept.
  - [ ] Not a scene change.
- **Test plan:** unit (mute state), manual script (mute a scene for a minute and wait).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the playing scene at commit 37105ab and no rule covers a mute.
- **Arabic and RTL:** Direction independent.

### AMB-22901 A mute that ends while the phone is locked

- **Parent / sub-features:** child of AMB-22900, children AMB-22901.1 (the end), AMB-22901.2 (the user), AMB-22901.3 (limits)
- **What it does:** Brings a muted scene back while the phone's screen is off, and never lights the screen to say so.
- **Rules and edge cases:**
  - 1. A mute that ends with the phone locked brings the scene back at its own volumes, on the rule in AMB-22900.
  - 2. The app never lights the phone's own screen when a mute ends, on the rule in AMB-19501.
  - 3. The app never plays a sound of its own before the scene comes back, on the rule in AMB-11104.
  - 4. A user who unlocks the phone after the mute ends finds the scene playing.
  - 5. The app never shows a notification for the end of a mute, on the rule in AMB-19503.
  - 6. A scene whose timer ends during a mute stays ended, on the rule in AMB-22902.
  - 7. The app never keeps the phone's own microphone or speaker busy while muted beyond what the scene needs.
- **Data:** the playing scene's own mute state.
- **API and events:** none.
- **UI:** the app; states: mute ending while locked.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-22900.
- **Acceptance:**
  - [ ] Scene returns.
  - [ ] Screen stays off.
  - [ ] No extra sound.
  - [ ] No notification.
  - [ ] Ended timer stays ended.
- **Test plan:** unit (mute end while locked), manual script (mute a scene and lock the phone).
- **Sources:** our design.
- **Baseline:** no rule covers a mute that ends while the phone is locked at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22902 A mute and a timer's own end

- **Parent / sub-features:** child of AMB-22900, children AMB-22902.1 (the timer), AMB-22902.2 (the user), AMB-22902.3 (limits)
- **What it does:** Keeps a scene from coming back after its own timer ended during a mute, and never extends the timer to make up for the silence.
- **Rules and edge cases:**
  - 1. A timer that ends during a mute ends the scene and the app never brings it back, on the rule in AMB-19702.
  - 2. The app never adds the muted stretch to the timer's own length, on the rule in AMB-22900.
  - 3. A user who comes back after both finds the scene ended, on the rule in AMB-19904.
  - 4. The app never counts the mute as a break, on the rule in AMB-19903.
  - 5. A mute that ends before the timer brings the scene back for the rest of the timer.
  - 6. The app never shows the user a line about a scene that ended while muted.
  - 7. A user who ends the timer during a mute hears nothing.
- **Data:** the playing scene's own mute state and the timer.
- **API and events:** none.
- **UI:** the app; states: timer ends while muted.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the timer; `apps/web/src/lib/audio-engine.ts` for the scene.
- **Dependencies:** AMB-22900.
- **Acceptance:**
  - [ ] Scene stays ended.
  - [ ] Timer not extended.
  - [ ] Not a break.
  - [ ] Back before the end.
  - [ ] No line shown.
- **Test plan:** unit (mute and timer together), manual script (mute a scene whose timer ends in half a minute).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds a scene's timer at commit 37105ab and no rule covers a mute during it.
- **Arabic and RTL:** Direction independent.

### AMB-22903 A mute the user ends early

- **Parent / sub-features:** child of AMB-22900, children AMB-22903.1 (the end), AMB-22903.2 (the user), AMB-22903.3 (limits)
- **What it does:** Lets a user bring a muted scene back before the mute's own end, and never leaves a second mute running behind it.
- **Rules and edge cases:**
  - 1. A user who ends a mute early hears the scene at its own volumes straight away, on the rule in AMB-22900.
  - 2. The app never keeps a second mute running after the user ended the first, on the rule in AMB-22900.
  - 3. The app never fades a scene back in after an early end unless the user asked, on the rule in AMB-11104.
  - 4. A user who ends a mute early keeps their own place in the scene.
  - 5. The app never counts an early end as a change to the scene's own history, on the rule in AMB-11100.
  - 6. A scene whose timer ended during the mute stays ended, on the rule in AMB-22902.
  - 7. The app never shows the user how much of the mute was left.
- **Data:** the playing scene's own mute state.
- **API and events:** none.
- **UI:** the app; states: mute ended early.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-22900.
- **Acceptance:**
  - [ ] Back straight away.
  - [ ] No second mute.
  - [ ] No fade unless asked.
  - [ ] Place kept.
  - [ ] Nothing shown.
- **Test plan:** unit (early end), manual script (mute a scene and end the mute after ten seconds).
- **Sources:** our design.
- **Baseline:** no rule covers a mute ended early at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-22904 What a mute never changes

- **Parent / sub-features:** child of AMB-22900, children AMB-22904.1 (the limits), AMB-22904.2 (the user), AMB-22904.3 (limits)
- **What it does:** Keeps a mute a short silence the user asked for, and never a change to the scene, the timer, or anyone else's listening.
- **Rules and edge cases:**
  - 1. A mute never changes a scene's own layers or their own volumes, on the rule in AMB-10700.
  - 2. A mute never changes the user's own saved scenes.
  - 3. A mute never changes the timer's own length, on the rule in AMB-19700.
  - 4. A mute never changes the user's own listening history beyond the time the scene played, on the rule in AMB-11100.
  - 5. A mute never reaches another user, on the rule in AMB-13502.
  - 6. A mute never changes what the scene sounds like for anyone else, on the rule in AMB-15603.
  - 7. A mute never changes the phone's own volume, on the rule in AMB-11103.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any mute.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the playing scene.
- **Dependencies:** AMB-22900.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Saved scenes untouched.
  - [ ] Timer untouched.
  - [ ] Nothing reaches others.
  - [ ] Phone volume untouched.
- **Test plan:** unit (nothing stored), manual script (mute a scene and read the scene's own volumes after).
- **Sources:** our design.
- **Baseline:** no rule covers what a mute never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
