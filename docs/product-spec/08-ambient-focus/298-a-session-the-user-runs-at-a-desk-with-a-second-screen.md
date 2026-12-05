# 08.298 Ambient focus: a session the user runs at a desk with a second screen

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene the user hears on a laptop speaker is AMB-21600, a session the user runs in a shared office is AMB-25600, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-29800 A session the user runs at a desk with a second screen

- **Parent / sub-features:** child of AMB-21600, children AMB-29800.1 (the desk), AMB-29800.2 (the user), AMB-29800.3 (limits)
- **What it does:** Keeps a session playing while the user works on a second screen, and never stops it when the app's own window is behind another.
- **Rules and edge cases:**
  - 1. A session keeps playing with the app's window behind another, on the rule in AMB-21600.
  - 2. The app never stops a session because its window is hidden, on the rule in AMB-29804.
  - 3. A user who works on a second screen hears the scene unchanged, on the rule in AMB-29800.
  - 4. The app never brings its own window forward to keep a session alive, on the rule in AMB-29804.
  - 5. A user who looks at the app sees the session as it is, on the rule in AMB-26301.
  - 6. The app never counts a hidden window as a pause, on the rule in AMB-29804.
  - 7. A user whose session ends while the window is hidden sees the end when they look, on the rule in AMB-29800.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: window hidden.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-21600.
- **Acceptance:**
  - [ ] Keeps playing.
  - [ ] Nothing stopped by a hidden window.
  - [ ] Scene unchanged.
  - [ ] No window forced forward.
  - [ ] Not counted as a pause.
- **Test plan:** unit (hidden window path), manual script (start a session and work in another window).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a session with the app behind another window.
- **Arabic and RTL:** Direction independent.

### AMB-29801 A scene the user hears on two speakers at a desk

- **Parent / sub-features:** child of AMB-29800, children AMB-29801.1 (the two speakers), AMB-29801.2 (the user), AMB-29801.3 (limits)
- **What it does:** Plays a scene across two desk speakers as it was built, and never mixes the sides into one.
- **Rules and edge cases:**
  - 1. A scene plays across two speakers with its own sides, on the rule in AMB-200.
  - 2. The app never mixes the two sides into one on a desk, on the rule in AMB-29804.
  - 3. A user at a desk hears a side layer on the side it was placed, on the rule in AMB-29801.
  - 4. The app never moves a side layer to the middle to sound fuller, on the rule in AMB-29801.
  - 5. A user who unplugs one speaker hears the other side mixed in, on the rule in AMB-28302.
  - 6. The app never counts a one speaker desk as a different scene, on the rule in AMB-15603.
  - 7. A user who plugs the second speaker back in hears the sides return without a jump, on the rule in AMB-29800.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the session; states: two speakers.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the scene's own layers.
- **Dependencies:** AMB-29800.
- **Acceptance:**
  - [ ] Sides kept.
  - [ ] Nothing mixed in the middle.
  - [ ] Side layers placed.
  - [ ] One speaker mixes in.
  - [ ] No jump on the second.
- **Test plan:** unit (two speaker path), manual script (play a two sided scene on two desk speakers).
- **Sources:** our design.
- **Baseline:** no rule covers a scene on two desk speakers at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29802 A session the user starts from a keyboard at a desk

- **Parent / sub-features:** child of AMB-29800, children AMB-29802.1 (the keyboard), AMB-29802.2 (the user), AMB-29802.3 (limits)
- **What it does:** Starts and stops a session from the keyboard, and never needs the mouse for either.
- **Rules and edge cases:**
  - 1. A session starts from one keyboard key the user sets, on the rule in AMB-29800.
  - 2. The app never needs the mouse to stop a session, on the rule in AMB-29804.
  - 3. A user who presses the key sees the session begin at once, on the rule in AMB-29802.
  - 4. The app never takes a key another app is using without saying so, on the rule in AMB-29802.
  - 5. A user who presses the key again sees the session stop, on the rule in AMB-29800.
  - 6. The app never counts a key press in another window as a start, on the rule in AMB-29804.
  - 7. A user who changes the key sees the old one stop working, on the rule in AMB-29802.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: keyboard.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29800.
- **Acceptance:**
  - [ ] Key starts it.
  - [ ] No mouse needed.
  - [ ] Begins at once.
  - [ ] Taken keys named.
  - [ ] Old key stops working.
- **Test plan:** unit (keyboard path), manual script (start and stop a session from the keyboard).
- **Sources:** our design.
- **Baseline:** no rule covers a session started from a keyboard at a desk at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29803 A scene that plays over a desk's own noise

- **Parent / sub-features:** child of AMB-29800, children AMB-29803.1 (the desk noise), AMB-29803.2 (the user), AMB-29803.3 (limits)
- **What it does:** Says when a scene is too quiet for a desk with a fan and a keyboard, and never turns it up for the user.
- **Rules and edge cases:**
  - 1. A scene too quiet for a desk's own noise says so in one line, on the rule in AMB-29800.
  - 2. The app never turns the level up on the user's own behalf, on the rule in AMB-29804.
  - 3. A user who sees the line can raise the level or pick another scene, on the rule in AMB-29803.
  - 4. The app never changes the scene's own layers for a noisy desk, on the rule in AMB-29803.
  - 5. A user who raises the level sees the line go, on the rule in AMB-29800.
  - 6. The app never counts the line as a warning about the scene, on the rule in AMB-29804.
  - 7. A user with earphones sees no line, on the rule in AMB-29803.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: desk noise.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29800.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing turned up.
  - [ ] Level or scene offered.
  - [ ] Layers kept.
  - [ ] No line with earphones.
- **Test plan:** unit (noise path), manual script (play a quiet scene at a desk with a fan running).
- **Sources:** our design.
- **Baseline:** no rule covers a scene played over a desk's own noise at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-29804 What a desk never changes

- **Parent / sub-features:** child of AMB-29800, children AMB-29804.1 (the limits), AMB-29804.2 (the user), AMB-29804.3 (limits)
- **What it does:** Keeps a desk a place the user works and listens, and never a change to their scenes, their record, or the app's own settings.
- **Rules and edge cases:**
  - 1. A desk never changes the user's own scenes or their layers, on the rule in AMB-200.
  - 2. A desk never changes the user's own record beyond the stretch heard, on the rule in AMB-15603.
  - 3. A desk never changes the phone's or the computer's own volume, on the rule in AMB-9600.
  - 4. A desk never changes the app's own default scene, on the rule in AMB-21000.
  - 5. A desk never changes another person's own session in the office, on the rule in AMB-25600.
  - 6. A desk never changes the session's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 7. A desk never changes what the app stores about the user, on the rule in AMB-29804.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any desk.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29800.
- **Acceptance:**
  - [ ] Scenes kept.
  - [ ] Record honest.
  - [ ] Volume kept.
  - [ ] Default kept.
  - [ ] Length kept.
- **Test plan:** unit (no stored change), manual script (work at a desk for a session and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a desk never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
