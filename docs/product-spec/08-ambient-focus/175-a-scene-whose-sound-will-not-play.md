# 08.175 Ambient focus: a scene whose sound will not play

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. What a pack must declare is AMB-3300 and removing a scene that is playing is AMB-5800. Scene packs are declared in `packages/core/src/focus-soundscape.ts`.

### AMB-17500 A scene whose sound will not play

- **Parent / sub-features:** child of AMB-3300, children AMB-17500.1 (the scene), AMB-17500.2 (the session), AMB-17500.3 (limits)
- **What it does:** Keeps a session going when the scene the user picked cannot make a sound.
- **Rules and edge cases:**
  - 1. A scene whose sound will not play shows its name and the app never shows the session as broken, on the rule in AMB-11600.
  - 2. The app keeps the session running with its timer and its screen.
  - 3. The app never plays another scene in its place.
  - 4. The app never asks the user to pick a different scene.
  - 5. The app records the session and its own length as usual, on the rule in AMB-4000.
  - 6. The app never shows a line about a sound file.
  - 7. The app keeps the scene in the user's list so they can pick it again.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the session screen; states: sound, no sound.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`, web audio `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-3300, AMB-11600, AMB-4000.
- **Acceptance:**
  - [ ] Scene name shown.
  - [ ] Session keeps running.
  - [ ] No substitute scene.
  - [ ] Session recorded.
  - [ ] No line shown.
- **Test plan:** unit (missing scene sound), manual script (start a session with the scene's file removed).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` declares scenes at commit 37105ab and no rule covers a scene whose sound will not play.
- **Arabic and RTL:** Direction independent.

### AMB-17501 A pack that arrives incomplete

- **Parent / sub-features:** child of AMB-17500, children AMB-17501.1 (the pack), AMB-17501.2 (the list), AMB-17501.3 (limits)
- **What it does:** Keeps a half downloaded pack from leaving a scene that plays nothing.
- **Rules and edge cases:**
  - 1. A pack that arrives incomplete keeps its scenes out of the user's list and the app never lists a scene it cannot play, on the rule in AMB-3300.
  - 2. The app never plays part of a pack's sound.
  - 3. The app keeps the scenes the user already had.
  - 4. The app never shows a line about a download.
  - 5. The app never removes a pack the user is using for a session that is running.
  - 6. The app keeps the pack's own name and its scenes' names apart.
  - 7. A pack that arrives complete after a failure lists its scenes on the next open of the app.
- **Data:** the pack's own record.
- **API and events:** none.
- **UI:** the scene list; states: pack complete, pack incomplete.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-17500, AMB-3300.
- **Acceptance:**
  - [ ] Incomplete scenes not listed.
  - [ ] No partial sound.
  - [ ] Existing scenes kept.
  - [ ] Running session untouched.
  - [ ] Complete pack lists later.
- **Test plan:** unit (pack completeness), manual script (stop a pack download halfway).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an incomplete pack at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17502 A scene whose sound stops partway

- **Parent / sub-features:** child of AMB-17500, children AMB-17502.1 (the stop), AMB-17502.2 (the session), AMB-17502.3 (limits)
- **What it does:** Keeps a session honest when its sound stops in the middle.
- **Rules and edge cases:**
  - 1. A scene whose sound stops partway keeps the session running and the app never ends it.
  - 2. The app never restarts the sound from the beginning on its own.
  - 3. The app never plays a second scene to fill the gap.
  - 4. The app keeps the user's own volume for the scene.
  - 5. The app never shows a line about the sound stopping.
  - 6. The app records the session's full length, on the rule in AMB-13600.
  - 7. A user who starts the scene again after the session hears it from its own beginning.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: playing, stopped.
- **Repo placement:** web audio `apps/web/src/lib/audio-engine.ts`.
- **Dependencies:** AMB-17500, AMB-13600.
- **Acceptance:**
  - [ ] Session keeps running.
  - [ ] No restart.
  - [ ] No second scene.
  - [ ] Volume kept.
  - [ ] Full length recorded.
- **Test plan:** unit (sound stop mid session), manual script (start a session and stop the scene's file).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` starts and stops sounds at commit 37105ab and no rule covers a sound that stops partway.
- **Arabic and RTL:** Direction independent.

### AMB-17503 A scene the user removes while it is not playing

- **Parent / sub-features:** child of AMB-17500, children AMB-17503.1 (the removal), AMB-17503.2 (the list), AMB-17503.3 (limits)
- **What it does:** Keeps a removed scene from leaving an empty place in the user's list.
- **Rules and edge cases:**
  - 1. A scene the user removes leaves the list and the app never leaves an empty place where it was, on the rule in AMB-5800.
  - 2. The app keeps the scenes around it in their own order, on the rule in AMB-13300.
  - 3. The app never picks another scene for the user after a removal.
  - 4. The app keeps the scene the app starts with as it is, on the rule in AMB-16200.
  - 5. The app never shows a line after a removal.
  - 6. The app keeps the user's own volume settings for the scenes that stay.
  - 7. A scene the user removes can be added again from the same pack.
- **Data:** the user's scene list.
- **API and events:** none.
- **UI:** the scene list; states: removed.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-17500, AMB-5800, AMB-13300.
- **Acceptance:**
  - [ ] No empty place.
  - [ ] Order kept.
  - [ ] No scene chosen for the user.
  - [ ] Start scene kept.
  - [ ] Scene can be added again.
- **Test plan:** unit (list after removal), manual script (remove a scene from the list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a removed scene leaving a place in the list at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17504 What a broken scene never does

- **Parent / sub-features:** child of AMB-17500, children AMB-17504.1 (no substitution), AMB-17504.2 (no report), AMB-17504.3 (limits)
- **What it does:** Keeps a broken scene from changing the user's session, settings or report.
- **Rules and edge cases:**
  - 1. A scene that will not play never makes the app choose another scene for the user.
  - 2. The app never changes the user's volume or the app's own sound settings for a broken scene.
  - 3. The app never reports which scenes a user plays.
  - 4. The app never tells a focus partner that a user's scene was silent, on the rule in AMB-3600.
  - 5. The app never fetches a scene's sound from another service to fix it.
  - 6. The app never counts a silent session as a break, on the rule in AMB-11200.
  - 7. The help states in one sentence that a session runs even when its scene is silent.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-17500, AMB-3600, AMB-11200.
- **Acceptance:**
  - [ ] No substitution.
  - [ ] Settings untouched.
  - [ ] Nothing reported.
  - [ ] Partner not told.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (start a broken scene and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a broken scene may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
