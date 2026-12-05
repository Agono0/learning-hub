# 08.310 Ambient focus: a session while two apps play sound

**Status:** reachable - `apps/web/src/lib/audio-graph.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session while a video plays in another app is AMB-27900, a session while the screen is recorded is AMB-27700, and the audio graph lives in `apps/web/src/lib/audio-graph.ts`.

### AMB-31000 A session while two apps play sound

- **Parent / sub-features:** child of AMB-27900, children AMB-31000.1 (the two sounds), AMB-31000.2 (the listener), AMB-31000.3 (limits)
- **What it does:** Keeps a scene at the user's own volume while another app plays, and never stops the other app or mixes into it.
- **Rules and edge cases:**
  - 1. A scene plays at the user's own volume while another app plays sound, on the rule in AMB-27900.
  - 2. The app never stops another app's own sound, on the rule in AMB-31004.
  - 3. A user who hears both sees one plain line about the other app, on the rule in AMB-31000.
  - 4. The app never mixes the other app's own sound into the scene, on the rule in AMB-31000.
  - 5. A user who pauses the other app hears the scene unchanged, on the rule in AMB-31002.
  - 6. The app never counts the other app's sound as part of the session, on the rule in AMB-31004.
  - 7. A user who lowers the scene by hand sees that level kept, on the rule in AMB-31000.
- **Data:** the session's own volume.
- **API and events:** none.
- **UI:** the player; states: another app playing.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-27900.
- **Acceptance:**
  - [ ] Volume as set.
  - [ ] Other app untouched.
  - [ ] Line shown.
  - [ ] Nothing mixed in.
  - [ ] Level kept.
- **Test plan:** unit (two-app path), manual script (play a scene while a video plays in another app).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` holds the session's own output at commit 37105ab and no rule covers two apps playing sound at once.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-31001 A scene the other app's own sound drowns

- **Parent / sub-features:** child of AMB-31000, children AMB-31001.1 (the drowning), AMB-31001.2 (the listener), AMB-31001.3 (limits)
- **What it does:** Says plainly when another app is louder than the scene, and never turns the scene up to compete.
- **Rules and edge cases:**
  - 1. A scene quieter than another app says so in one plain line, on the rule in AMB-31000.
  - 2. The app never turns the scene up to compete with another app, on the rule in AMB-31004.
  - 3. A user who sees the line can lower the other app, on the rule in AMB-31001.
  - 4. The app never changes the other app's own volume, on the rule in AMB-31001.
  - 5. A user in a quiet phone sees no line, on the rule in AMB-31000.
  - 6. The app never counts a drowned scene as a stopped one, on the rule in AMB-31004.
  - 7. A user who closes the other app sees the scene as before, on the rule in AMB-31001.
- **Data:** the session's own volume.
- **API and events:** none.
- **UI:** the player; states: scene drowned.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-31000.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] Nothing turned up.
  - [ ] No other volume changed.
  - [ ] No line when quiet.
  - [ ] Scene unchanged after.
- **Test plan:** unit (drowned path), manual script (play a quiet scene under a loud video).
- **Sources:** our design.
- **Baseline:** no rule covers a scene the other app's sound drowns at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-31002 A call that arrives while two sounds play

- **Parent / sub-features:** child of AMB-31000, children AMB-31002.1 (the call), AMB-31002.2 (the listener), AMB-31002.3 (limits)
- **What it does:** Pauses the scene for a call without touching the other app, and never plays the scene into the call.
- **Rules and edge cases:**
  - 1. A scene pauses while a call is up, on the rule in AMB-31000.
  - 2. The app never plays the scene into a call, on the rule in AMB-31004.
  - 3. A user who takes a call sees the other app's own sound untouched, on the rule in AMB-31002.
  - 4. The app never pauses the other app for a call, on the rule in AMB-31002.
  - 5. A user who ends the call sees the scene offer to carry on, on the rule in AMB-31000.
  - 6. The app never counts the call as a break in the record, on the rule in AMB-31004.
  - 7. A user who ignores the offer sees the scene stay paused, on the rule in AMB-31002.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: on a call.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-31000.
- **Acceptance:**
  - [ ] Scene paused.
  - [ ] Nothing into the call.
  - [ ] Other app untouched.
  - [ ] Offer to continue.
  - [ ] Stays paused if ignored.
- **Test plan:** unit (call path), manual script (take a call while a video and a scene play).
- **Sources:** our design.
- **Baseline:** no rule covers a call that arrives while two sounds play at commit 37105ab.
- **Arabic and RTL:** The offer reads in the user's own direction.

### AMB-31003 A session the user starts twice in two apps

- **Parent / sub-features:** child of AMB-31000, children AMB-31003.1 (the second start), AMB-31003.2 (the listener), AMB-31003.3 (limits)
- **What it does:** Plays one scene once when the user starts the app twice, and never plays two copies of it.
- **Rules and edge cases:**
  - 1. A user who starts the app twice hears one scene, on the rule in AMB-31000.
  - 2. The app never plays two copies of one scene at once, on the rule in AMB-31004.
  - 3. A user who starts again sees one plain line about the session already playing, on the rule in AMB-31003.
  - 4. The app never doubles the volume for two starts, on the rule in AMB-31003.
  - 5. A user who closes one copy hears the scene carry on, on the rule in AMB-31000.
  - 6. The app never counts two starts as two sessions, on the rule in AMB-31004.
  - 7. A user who ends the session ends it in both, on the rule in AMB-31003.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the player; states: started twice.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-31000.
- **Acceptance:**
  - [ ] One scene plays.
  - [ ] No doubled volume.
  - [ ] Line shown.
  - [ ] Closing one keeps it.
  - [ ] End stops both.
- **Test plan:** unit (double-start path), manual script (start the app in two windows with a video playing).
- **Sources:** our design.
- **Baseline:** no rule covers a session the user starts twice in two apps at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-31004 What another app's sound never changes

- **Parent / sub-features:** child of AMB-31000, children AMB-31004.1 (the limits), AMB-31004.2 (the listener), AMB-31004.3 (limits)
- **What it does:** Keeps another app's own sound outside the session, and never a reason to change the scene, the timer or the record.
- **Rules and edge cases:**
  - 1. Another app's sound never changes the scene's own layers, on the rule in AMB-31004.
  - 2. Another app's sound never changes the timer's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. Another app's sound never changes the volume the user set, on the rule in AMB-30300.
  - 4. Another app's sound never changes the session's own record, on the rule in AMB-31004.
  - 5. Another app's sound never changes another app's own settings, on the rule in AMB-31004.
  - 6. Another app's sound never changes the scene's own order of layers, on the rule in AMB-29900.
  - 7. Another app's sound never changes what the app stores about the user, on the rule in AMB-31004.
- **Data:** none.
- **API and events:** none.
- **UI:** the player; states: any second app.
- **Repo placement:** `apps/web/src/lib/audio-graph.ts` for the session's own output.
- **Dependencies:** AMB-31000.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Timer kept.
  - [ ] Volume kept.
  - [ ] Record kept.
  - [ ] Other app kept.
- **Test plan:** unit (no stored change), manual script (play two sounds and compare the record).
- **Sources:** our design.
- **Baseline:** no rule covers what another app's sound never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
