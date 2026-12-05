# 08.290 Ambient focus: a scene that ends with a sound the user picks

**Status:** reachable - `packages/core/src/focus-timer.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A session whose own end the user cannot hear is AMB-26300, the app's own sounds and silent mode is AMB-4700, and the timer is `packages/core/src/focus-timer.ts`.

### AMB-29000 A scene that ends with a sound the user picks

- **Parent / sub-features:** child of AMB-26300, children AMB-29000.1 (the end sound), AMB-29000.2 (the user), AMB-29000.3 (limits)
- **What it does:** Plays the sound the user chose when a session ends, and never plays one they did not pick.
- **Rules and edge cases:**
  - 1. A session ends with the sound the user picked, on the rule in AMB-26300.
  - 2. The app never plays a different end sound because the chosen one is missing, on the rule in AMB-29004.
  - 3. A user who picks a quiet end hears it over the scene as it fades, on the rule in AMB-29000.
  - 4. The app never plays the end sound twice for one end, on the rule in AMB-29004.
  - 5. A user who picks no sound hears the scene fade and nothing else, on the rule in AMB-4700.
  - 6. The app never counts the end sound as part of the scene, on the rule in AMB-15603.
  - 7. A user whose phone is set to silent sees the end on the screen instead, on the rule in AMB-20400.
- **Data:** the session's own end sound.
- **API and events:** none.
- **UI:** the session; states: ending.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-26300.
- **Acceptance:**
  - [ ] Chosen sound plays.
  - [ ] Nothing swapped in.
  - [ ] Heard over the fade.
  - [ ] Played once.
  - [ ] Silence when none picked.
- **Test plan:** unit (end sound path), manual script (pick an end sound and let a session end).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-timer.ts` holds the session's own end at commit 37105ab and no rule covers a sound the user picks for it.
- **Arabic and RTL:** Direction independent.

### AMB-29001 An end sound that is too loud for the scene

- **Parent / sub-features:** child of AMB-29000, children AMB-29001.1 (the loud end), AMB-29001.2 (the user), AMB-29001.3 (limits)
- **What it does:** Keeps an end sound from arriving louder than the scene it ends, and never makes the user jump at the end of a quiet stretch.
- **Rules and edge cases:**
  - 1. An end sound plays no louder than the scene it ends, on the rule in AMB-29000.
  - 2. The app never makes a user jump with a loud end after a quiet scene, on the rule in AMB-29004.
  - 3. A user who set a low level hears the end at that level, on the rule in AMB-29001.
  - 4. The app never raises the phone's own volume for an end sound, on the rule in AMB-9600.
  - 5. A user who picks a loud sound sees a plain hint about it once, on the rule in AMB-29001.
  - 6. The app never shortens an end sound to make it quieter, on the rule in AMB-29004.
  - 7. A user who turns the level up hears the end follow it, on the rule in AMB-29000.
- **Data:** the session's own end sound.
- **API and events:** none.
- **UI:** the session; states: end sound loud.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-29000.
- **Acceptance:**
  - [ ] No louder than the scene.
  - [ ] No jump at the end.
  - [ ] Level followed.
  - [ ] Volume untouched.
  - [ ] Hint once.
- **Test plan:** unit (loud path), manual script (end a quiet session with a loud end sound).
- **Sources:** our design.
- **Baseline:** no rule covers an end sound that is too loud for the scene at commit 37105ab.
- **Arabic and RTL:** The hint reads in the user's own direction.

### AMB-29002 An end sound the user's own scene does not have

- **Parent / sub-features:** child of AMB-29000, children AMB-29002.1 (the missing end), AMB-29002.2 (the user), AMB-29002.3 (limits)
- **What it does:** Says a scene has no end sound of its own, and never borrows another scene's end in its place.
- **Rules and edge cases:**
  - 1. A scene with no end sound of its own says so on its own page, on the rule in AMB-29000.
  - 2. The app never borrows another scene's own end sound, on the rule in AMB-29004.
  - 3. A user who sees the line can pick one for themselves, on the rule in AMB-29002.
  - 4. The app never plays the app's own default end without saying it will, on the rule in AMB-4700.
  - 5. A user who picks one hears it at the end of that scene only, on the rule in AMB-29000.
  - 6. The app never counts a scene with no end sound as broken, on the rule in AMB-29004.
  - 7. A user who plays another scene hears that scene's own end, on the rule in AMB-29002.
- **Data:** the scene's own end sound.
- **API and events:** none.
- **UI:** the scene page; states: no end sound.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-29000.
- **Acceptance:**
  - [ ] Line on the scene page.
  - [ ] Nothing borrowed.
  - [ ] Own pick possible.
  - [ ] Default named when used.
  - [ ] Pick applies to that scene.
- **Test plan:** unit (missing path), manual script (play a scene with no end sound and let it end).
- **Sources:** our design.
- **Baseline:** no rule covers a scene with no end sound of its own at commit 37105ab.
- **Arabic and RTL:** Direction follows the user's own text.

### AMB-29003 An end sound the user changes mid session

- **Parent / sub-features:** child of AMB-29000, children AMB-29003.1 (the change), AMB-29003.2 (the user), AMB-29003.3 (limits)
- **What it does:** Uses the end sound the user has when the session ends, and never one they changed away from during it.
- **Rules and edge cases:**
  - 1. A session ends with the sound the user has at its end, on the rule in AMB-29000.
  - 2. The app never plays a sound the user changed away from mid session, on the rule in AMB-29004.
  - 3. A user who changes it mid session hears the new one at the end, on the rule in AMB-29003.
  - 4. The app never asks the user which one to use at the end, on the rule in AMB-29003.
  - 5. A user who changes it after the session sees the next one use the new sound, on the rule in AMB-29000.
  - 6. The app never counts a changed end sound as a new session, on the rule in AMB-15603.
  - 7. A user who turns the end sound off mid session hears silence at the end, on the rule in AMB-4700.
- **Data:** the session's own end sound.
- **API and events:** none.
- **UI:** the session; states: end sound changed.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-29000.
- **Acceptance:**
  - [ ] Current sound used.
  - [ ] Nothing stale played.
  - [ ] Change applies at the end.
  - [ ] No question asked.
  - [ ] Silence when turned off.
- **Test plan:** unit (change path), manual script (change the end sound mid session and let it end).
- **Sources:** our design.
- **Baseline:** no rule covers an end sound the user changes mid session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29004 What an end sound never changes

- **Parent / sub-features:** child of AMB-29000, children AMB-29004.1 (the limits), AMB-29004.2 (the user), AMB-29004.3 (limits)
- **What it does:** Keeps an end sound a note that a session is over, and never a change to the scene, the session, or the user's own record.
- **Rules and edge cases:**
  - 1. An end sound never changes the scene's own layers, on the rule in AMB-200.
  - 2. An end sound never changes the session's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 3. An end sound never changes the user's own record, on the rule in AMB-15603.
  - 4. An end sound never changes the phone's own volume, on the rule in AMB-9600.
  - 5. An end sound never changes another person's own session in the room, on the rule in AMB-22300.
  - 6. An end sound never changes the app's own default scene, on the rule in AMB-21000.
  - 7. An end sound never changes what the app stores about the user, on the rule in AMB-29004.
- **Data:** none.
- **API and events:** none.
- **UI:** the session; states: any end sound.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own end.
- **Dependencies:** AMB-29000.
- **Acceptance:**
  - [ ] Layers kept.
  - [ ] Length kept.
  - [ ] Record kept.
  - [ ] Volume kept.
  - [ ] Default kept.
- **Test plan:** unit (no stored change beyond the choice), manual script (pick an end sound and compare the session record).
- **Sources:** our design.
- **Baseline:** no rule covers what an end sound never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
