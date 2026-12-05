# 08.288 Ambient focus: a scene the user plays with the window open

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session in a room with a loud fan is AMB-17600, a scene a neighbour can hear is AMB-20000, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-28800 A scene the user plays with the window open

- **Parent / sub-features:** child of AMB-17600, children AMB-28800.1 (the window), AMB-28800.2 (the user), AMB-28800.3 (limits)
- **What it does:** Keeps a scene steady with the street coming through an open window, and never raises its level to cover the traffic.
- **Rules and edge cases:**
  - 1. A scene plays at the level the user set with a window open, on the rule in AMB-17600.
  - 2. The app never raises a scene's own level to cover a passing lorry, on the rule in AMB-28804.
  - 3. A user with the window open hears every layer of the scene, on the rule in AMB-200.
  - 4. The app never listens to the room through the phone's own microphone, on the rule in AMB-28804.
  - 5. A user who closes the window hears the scene unchanged, on the rule in AMB-28800.
  - 6. The app never counts a window open session as a different scene, on the rule in AMB-15603.
  - 7. A user who raises the level to cover the street sees it stay where they left it, on the rule in AMB-25900.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: window open.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-17600.
- **Acceptance:**
  - [ ] Level as set.
  - [ ] Nothing raised for traffic.
  - [ ] Every layer plays.
  - [ ] No microphone use.
  - [ ] Level stays where set.
- **Test plan:** unit (window path), manual script (play a scene with a window open onto a busy street).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a scene with the window open.
- **Arabic and RTL:** Direction independent.

### AMB-28801 A scene the user pairs with the street's own sound

- **Parent / sub-features:** child of AMB-28800, children AMB-28801.1 (the pairing), AMB-28801.2 (the user), AMB-28801.3 (limits)
- **What it does:** Lets a user pick a scene that sits under the street's own noise, and never records the street itself.
- **Rules and edge cases:**
  - 1. A scene that sits under street noise is named as such on its own page, on the rule in AMB-28800.
  - 2. The app never records the room or the street through the phone, on the rule in AMB-28804.
  - 3. A user who picks such a scene hears it under the traffic, on the rule in AMB-28801.
  - 4. The app never adjusts the scene to the traffic it hears, on the rule in AMB-28801.
  - 5. A user who closes the window hears the same scene, on the rule in AMB-28800.
  - 6. The app never counts the street as part of the user's own record, on the rule in AMB-28804.
  - 7. A user who plays the same scene indoors hears it as any other, on the rule in AMB-28801.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the scene page; states: suited to a noisy room.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28800.
- **Acceptance:**
  - [ ] Named on its page.
  - [ ] Nothing recorded.
  - [ ] Plays under the noise.
  - [ ] No automatic adjustment.
  - [ ] Same indoors.
- **Test plan:** unit (pairing path), manual script (play a scene suited to noise beside an open window).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the user pairs with the street's own sound at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28802 A window the user closes mid session

- **Parent / sub-features:** child of AMB-28800, children AMB-28802.1 (the close), AMB-28802.2 (the user), AMB-28802.3 (limits)
- **What it does:** Keeps a session running when the room goes quiet, and never makes the scene louder because the street has gone.
- **Rules and edge cases:**
  - 1. A session keeps running when the window closes, on the rule in AMB-28800.
  - 2. The app never makes a scene louder because the room went quiet, on the rule in AMB-28804.
  - 3. A user who closes the window hears the same level, on the rule in AMB-28802.
  - 4. The app never starts a timer because the room went quiet, on the rule in AMB-28802.
  - 5. A user who opens the window again hears no change, on the rule in AMB-28800.
  - 6. The app never counts a quiet room as a pause, on the rule in AMB-28804.
  - 7. A user who wants the scene lower turns it down themselves, on the rule in AMB-25900.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: window closed.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28800.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] Nothing louder.
  - [ ] Same level.
  - [ ] No timer started.
  - [ ] Not counted as a pause.
- **Test plan:** unit (quiet path), manual script (close a window mid session and listen).
- **Sources:** our design.
- **Baseline:** no rule covers a window the user closes mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-28803 A scene the user plays with the window open at night

- **Parent / sub-features:** child of AMB-28800, children AMB-28803.1 (the night), AMB-28803.2 (the user), AMB-28803.3 (limits)
- **What it does:** Keeps a scene quiet enough for a street at night, and never lets it carry out of the window to a neighbour.
- **Rules and edge cases:**
  - 1. A scene at night plays at the level the user set, on the rule in AMB-28800.
  - 2. The app never raises a scene's own level at night, on the rule in AMB-28804.
  - 3. A user who plays a scene at night sees a plain line if it could carry out of the window, on the rule in AMB-20000.
  - 4. The app never turns the level down on the user's own behalf, on the rule in AMB-28803.
  - 5. A user with earphones sees no line, on the rule in AMB-28800.
  - 6. The app never counts a night session as a different one, on the rule in AMB-28804.
  - 7. A user who lowers the level sees the line go, on the rule in AMB-28803.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: night, window open.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28800.
- **Acceptance:**
  - [ ] Level as set.
  - [ ] Line when it could carry.
  - [ ] Nothing turned down.
  - [ ] No line with earphones.
  - [ ] Line goes at a lower level.
- **Test plan:** unit (night path), manual script (raise the level at night with a window open).
- **Sources:** our design.
- **Baseline:** no rule covers a scene with the window open at night at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-28804 What an open window never changes

- **Parent / sub-features:** child of AMB-28800, children AMB-28804.1 (the limits), AMB-28804.2 (the user), AMB-28804.3 (limits)
- **What it does:** Keeps an open window a fact about the room, and never a change to the scene, its level, or the user's own record.
- **Rules and edge cases:**
  - 1. An open window never changes the scene's own layers, on the rule in AMB-200.
  - 2. An open window never changes the level the user set, on the rule in AMB-9600.
  - 3. An open window never changes the session's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 4. An open window never changes the user's own record, on the rule in AMB-15603.
  - 5. An open window never changes another person's own session in the room, on the rule in AMB-22300.
  - 6. An open window never changes the app's own default scene, on the rule in AMB-21000.
  - 7. An open window never changes what the app stores about the user, on the rule in AMB-28804.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any window.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-28800.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Level kept.
  - [ ] Length kept.
  - [ ] Record kept.
  - [ ] Default kept.
- **Test plan:** unit (no stored change), manual script (run a session with the window open and closed and compare).
- **Sources:** our design.
- **Baseline:** no rule covers what an open window never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
