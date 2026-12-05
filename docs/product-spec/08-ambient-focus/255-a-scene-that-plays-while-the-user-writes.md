# 08.255 Ambient focus: a scene that plays while the user writes

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that plays while the user reads is AMB-22200, the timer is `packages/core/src/focus-timer.ts`, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-25500 A scene that plays while the user writes

- **Parent / sub-features:** child of AMB-22200, children AMB-25500.1 (the writing), AMB-25500.2 (the user), AMB-25500.3 (limits)
- **What it does:** Keeps a scene playing while the user types in another app, and never cuts the sound when they switch away.
- **Rules and edge cases:**
  - 1. A scene keeps playing while the user types in another app, on the rule in AMB-22200.
  - 2. The app never cuts the sound when the user switches to a writing app, on the rule in AMB-25504.
  - 3. A user who writes for a long stretch hears the scene the whole time, on the rule in `packages/core/src/focus-soundscape.ts`.
  - 4. The app never counts the writing app's own sounds as part of the scene, on the rule in AMB-25501.
  - 5. A scene that plays while the user writes keeps the session's own timer counting, on the rule in `packages/core/src/focus-timer.ts`.
  - 6. The app never shows the writing app's own name on the session's own screen.
  - 7. A user who stops writing and comes back to the app finds the session where it should be, on the rule in AMB-25500.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: playing while the user writes.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-22200.
- **Acceptance:**
  - [ ] Sound keeps playing.
  - [ ] No cut on a switch.
  - [ ] Timer counts.
  - [ ] Other app's sounds left out.
  - [ ] State right on return.
- **Test plan:** unit (background play), manual script (type in another app during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session's own state at commit 37105ab and no rule covers writing in another app.
- **Arabic and RTL:** Direction independent.

### AMB-25501 A keyboard's own sound and the scene

- **Parent / sub-features:** child of AMB-25500, children AMB-25501.1 (the keys), AMB-25501.2 (the user), AMB-25501.3 (limits)
- **What it does:** Keeps a scene out of the way of the keyboard's own clicks and never mixes them into the soundscape.
- **Rules and edge cases:**
  - 1. A scene plays under the keyboard's own clicks without swallowing them, on the rule in AMB-25500.
  - 2. The app never adds a keyboard's own sound to the scene's own layers, on the rule in AMB-25504.
  - 3. A user who turns the keyboard's own clicks off hears the scene the same, on the rule in AMB-25501.
  - 4. The app never changes the scene's own level when the keys are loud.
  - 5. A scene on a laptop's own speakers plays under the keys as it does on headphones, on the rule in AMB-21600.
  - 6. The app never records the keys' own sound, on the rule in AMB-24600.
  - 7. A user who writes on a phone hears the scene under the phone's own clicks, on the rule in AMB-25500.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: keys and scene.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own sound.
- **Dependencies:** AMB-25500.
- **Acceptance:**
  - [ ] Keys audible.
  - [ ] Nothing added to layers.
  - [ ] Level kept.
  - [ ] Same on speakers.
  - [ ] Nothing recorded.
- **Test plan:** unit (mix path), manual script (type with the scene playing).
- **Sources:** our design.
- **Baseline:** no rule covers a keyboard's own sound and the scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25502 A session the user starts to write

- **Parent / sub-features:** child of AMB-25500, children AMB-25502.1 (the start), AMB-25502.2 (the user), AMB-25502.3 (limits)
- **What it does:** Lets a user start a session for a stretch of writing and never sets a length they did not pick.
- **Rules and edge cases:**
  - 1. A user starts a session before writing and picks its own length, on the rule in AMB-25500.
  - 2. The app never picks a writing length for the user, on the rule in AMB-25504.
  - 3. A user who writes past the session's own end hears it end as any other, on the rule in AMB-25101.
  - 4. The app never keeps the session running because the user is still typing, on the rule in AMB-25502.
  - 5. A user who starts a session to write on a plane finds it working, on the rule in AMB-2300.
  - 6. The app never counts a writing session as a different kind of session, on the rule in AMB-15603.
  - 7. A user who starts a session to write and stops early sees the stretch they ran, on the rule in AMB-15603.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: writing session.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-25500.
- **Acceptance:**
  - [ ] Length picked by the user.
  - [ ] Ends on time.
  - [ ] Not extended by typing.
  - [ ] Works offline.
  - [ ] Stretch honest.
- **Test plan:** unit (start path), manual script (start a session and write past its end).
- **Sources:** our design.
- **Baseline:** no rule covers a session the user starts to write at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25503 A scene the user pauses to read what they wrote

- **Parent / sub-features:** child of AMB-25500, children AMB-25503.1 (the pause), AMB-25503.2 (the user), AMB-25503.3 (limits)
- **What it does:** Lets a user pause the sound to read their own words and keeps the session's own timer as they chose.
- **Rules and edge cases:**
  - 1. A user pauses the sound to read and the scene waits, on the rule in AMB-25500.
  - 2. The app never ends the session because the sound paused, on the rule in AMB-25504.
  - 3. A user who pauses and comes back hears the scene from where it was, on the rule in AMB-200.
  - 4. The app never counts a paused stretch as listening time, on the rule in AMB-15603.
  - 5. A user who pauses with the phone's own buttons finds the session where they left it, on the rule in AMB-5500.
  - 6. The app never resets the scene's own layers through a pause, on the rule in AMB-200.
  - 7. A pause that lasts past the session's own end leaves the session ended, on the rule in AMB-25502.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: paused to read.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-25500.
- **Acceptance:**
  - [ ] Scene waits.
  - [ ] Session not ended.
  - [ ] Resumes where it was.
  - [ ] Pause not counted.
  - [ ] Layers kept.
- **Test plan:** unit (pause path), manual script (pause the sound mid session).
- **Sources:** our design.
- **Baseline:** no rule covers a scene paused to read at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-25504 What a session while writing never changes

- **Parent / sub-features:** child of AMB-25500, children AMB-25504.1 (the limits), AMB-25504.2 (the user), AMB-25504.3 (limits)
- **What it does:** Keeps a session while writing the user's own session, and never a change to the scene, the writing app, or the user's own record beyond its stretch.
- **Rules and edge cases:**
  - 1. A session while writing never changes the scene or its layers, on the rule in AMB-200.
  - 2. A session while writing never changes the user's own settings, on the rule in AMB-9600.
  - 3. A session while writing never changes the writing app's own files, on the rule in AMB-25501.
  - 4. A session while writing never changes the user's own record beyond its stretch, on the rule in AMB-15603.
  - 5. A session while writing never changes another session the user has running, on the rule in AMB-25500.
  - 6. A session while writing never changes the phone's own volume, on the rule in AMB-9600.
  - 7. A session while writing never changes what the user hears in their next session, on the rule in AMB-25503.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any writing session.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own state.
- **Dependencies:** AMB-25500.
- **Acceptance:**
  - [ ] Scene untouched.
  - [ ] Settings untouched.
  - [ ] App files untouched.
  - [ ] Record honest.
  - [ ] Volume untouched.
- **Test plan:** unit (no stored change beyond the stretch), manual script (run a writing session and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a session while writing never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
