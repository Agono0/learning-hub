# 08.294 Ambient focus: a session the user runs while cooking

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session in a room with a loud fan is AMB-17600, a scene the user hears with one earphone out is AMB-27100, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-29400 A session the user runs while cooking

- **Parent / sub-features:** child of AMB-17600, children AMB-29400.1 (the kitchen), AMB-29400.2 (the user), AMB-29400.3 (limits)
- **What it does:** Keeps a scene playing over a kettle and a hob, and never raises its level at every clatter of a pan.
- **Rules and edge cases:**
  - 1. A scene plays at the level the user set in a kitchen, on the rule in AMB-17600.
  - 2. The app never raises the level at every pan or kettle, on the rule in AMB-29404.
  - 3. A user who steps away from the hob hears the scene unchanged, on the rule in AMB-29400.
  - 4. The app never stops a session when the phone's own screen is wiped with a hand, on the rule in AMB-29404.
  - 5. A user with earphones in hears the scene as any other, on the rule in AMB-27100.
  - 6. The app never counts a kitchen session as a different scene, on the rule in AMB-15603.
  - 7. A user whose timer sounds over the scene hears the app's own timer at its own level, on the rule in AMB-9600.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: in a kitchen.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-17600.
- **Acceptance:**
  - [ ] Level as set.
  - [ ] Nothing raised per clatter.
  - [ ] Scene unchanged on stepping away.
  - [ ] Nothing stopped by a wet hand.
  - [ ] Timer at its own level.
- **Test plan:** unit (kitchen path), manual script (run a session while boiling a kettle and frying).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers a session in a kitchen.
- **Arabic and RTL:** Direction independent.

### AMB-29401 A phone the user cannot touch with wet hands

- **Parent / sub-features:** child of AMB-29400, children AMB-29401.1 (the wet hands), AMB-29401.2 (the user), AMB-29401.3 (limits)
- **What it does:** Lets a user end or pause a session without touching the phone with wet hands, and never keeps a session running because they cannot reach it.
- **Rules and edge cases:**
  - 1. A session can be paused with a spoken word while cooking, on the rule in AMB-26900.
  - 2. The app never needs a wet hand on the screen to stop a session, on the rule in AMB-29404.
  - 3. A user who speaks the word sees the session pause at once, on the rule in AMB-29401.
  - 4. The app never listens for the word with the microphone open all session, on the rule in AMB-29401.
  - 5. A user who dries their hands and taps sees the same pause, on the rule in AMB-29400.
  - 6. The app never counts a spoken pause as a different one, on the rule in AMB-29404.
  - 7. A user whose phone is out of reach hears the session end on its own time, on the rule in `packages/core/src/focus-timer.ts`.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: hands wet.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29400.
- **Acceptance:**
  - [ ] Spoken pause works.
  - [ ] Nothing needs a wet tap.
  - [ ] Pause at once.
  - [ ] No open microphone all session.
  - [ ] Same pause by tapping.
- **Test plan:** unit (spoken path), manual script (pause a session while cooking with wet hands).
- **Sources:** our design.
- **Baseline:** no rule covers a phone the user cannot touch with wet hands at commit 37105ab.
- **Arabic and RTL:** The spoken word works in the user's own language.

### AMB-29402 A scene that could be heard over the hob's own noise

- **Parent / sub-features:** child of AMB-29400, children AMB-29402.1 (the noise), AMB-29402.2 (the user), AMB-29402.3 (limits)
- **What it does:** Suggests a scene that sits over a kitchen's own noise, and never swaps the user's own scene for it.
- **Rules and edge cases:**
  - 1. A scene suited to a noisy kitchen is named as such on its own page, on the rule in AMB-29400.
  - 2. The app never swaps the user's own scene for a suggested one, on the rule in AMB-29404.
  - 3. A user who takes the suggestion hears the scene they picked, on the rule in AMB-29402.
  - 4. The app never listens to the room to pick a suggestion, on the rule in AMB-29402.
  - 5. A user who ignores it hears their own scene as before, on the rule in AMB-29400.
  - 6. The app never counts a suggestion as a scene the user played, on the rule in AMB-29404.
  - 7. A user who leaves the kitchen hears no further suggestion, on the rule in AMB-29402.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: suggestion offered.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29400.
- **Acceptance:**
  - [ ] Suggestion named.
  - [ ] Nothing swapped.
  - [ ] Own scene kept.
  - [ ] Nothing listened to.
  - [ ] Not counted as played.
- **Test plan:** unit (suggestion path), manual script (start a session in a noisy kitchen and ignore the suggestion).
- **Sources:** our design.
- **Baseline:** no rule covers a scene heard over the hob's own noise at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29403 A session the user ends to eat

- **Parent / sub-features:** child of AMB-29400, children AMB-29403.1 (the end), AMB-29403.2 (the user), AMB-29403.3 (limits)
- **What it does:** Ends a session when the food is ready, and never counts the meal as part of the stretch.
- **Rules and edge cases:**
  - 1. A session ended for a meal stops where the user stopped it, on the rule in AMB-29400.
  - 2. The app never counts the meal as part of the stretch heard, on the rule in AMB-29404.
  - 3. A user who ends it sees the stretch kept, on the rule in AMB-15603.
  - 4. The app never keeps a session running quietly through a meal, on the rule in AMB-29403.
  - 5. A user who starts again after eating sees a fresh session, on the rule in AMB-5000.
  - 6. The app never counts a meal end as a break the app suggested, on the rule in AMB-29404.
  - 7. A user who eats with the scene still playing hears it as any other, on the rule in AMB-29400.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: ended for a meal.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29400.
- **Acceptance:**
  - [ ] Stops where the user stopped it.
  - [ ] Meal not counted.
  - [ ] Stretch kept.
  - [ ] Nothing left running quietly.
  - [ ] Fresh session after.
- **Test plan:** unit (meal path), manual script (end a session to eat and read the record).
- **Sources:** our design.
- **Baseline:** no rule covers a session the user ends to eat at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29404 What a kitchen never changes

- **Parent / sub-features:** child of AMB-29400, children AMB-29404.1 (the limits), AMB-29404.2 (the user), AMB-29404.3 (limits)
- **What it does:** Keeps a kitchen a place the user listens, and never a change to their scenes, their record, or the app's own settings.
- **Rules and edge cases:**
  - 1. A kitchen never changes the user's own scenes or their layers, on the rule in AMB-200.
  - 2. A kitchen never changes the user's own record beyond the stretch heard, on the rule in AMB-15603.
  - 3. A kitchen never changes the phone's own volume, on the rule in AMB-9600.
  - 4. A kitchen never changes the app's own default scene, on the rule in AMB-21000.
  - 5. A kitchen never changes another person's own session, on the rule in AMB-23600.
  - 6. A kitchen never changes the session's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 7. A kitchen never changes what the app stores about the user, on the rule in AMB-29404.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any kitchen.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29400.
- **Acceptance:**
  - [ ] Scenes kept.
  - [ ] Record honest.
  - [ ] Volume kept.
  - [ ] Default kept.
  - [ ] Length kept.
- **Test plan:** unit (no stored change), manual script (run a session while cooking and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a kitchen never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
