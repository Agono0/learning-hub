# 08.172 Ambient focus: two scenes playing at once

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Scene layering is AMB-3200 and many layers are AMB-6300. The audio graph is `apps/web/src/lib/audio-graph.ts`.

### AMB-17200 Two scenes playing at once

- **Parent / sub-features:** child of AMB-3200, children AMB-17200.1 (the two), AMB-17200.2 (the sound), AMB-17200.3 (limits)
- **What it does:** Plays two scenes together only when the user asked for it, and keeps their levels under their control.
- **Rules and edge cases:**
  - 1. Two scenes play together only after the user adds the second and the app never plays two from one choice.
  - 2. The app keeps each scene's own volume and the app never mixes them into one level.
  - 3. The app shows both scenes' names on the session screen and the app never shows one as playing alone.
  - 4. The app never raises a scene's volume to be heard over the other, on the rule in AMB-8000.
  - 5. The app never plays the same scene twice at once.
  - 6. The app never shows a line about two scenes.
  - 7. The app keeps the session's record under both scenes' names and the app never records it under one, on the rule in AMB-4200.
- **Data:** the session's scenes as a list, migration 040.
- **API and events:** POST `/api/focus/sessions` with the scene list.
- **UI:** the session screen; states: one scene, two scenes.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`, web audio `apps/web/src/lib/audio-graph.ts`.
- **Dependencies:** AMB-3200, AMB-6300, AMB-8000.
- **Acceptance:**
  - [ ] Only when asked.
  - [ ] Own volumes kept.
  - [ ] Both names shown.
  - [ ] No duplicate scene.
  - [ ] Record names both.
- **Test plan:** unit (two scenes), manual script (add a second scene during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-graph.ts` builds one graph per scene at commit 37105ab and no rule covers two scenes at once.
- **Arabic and RTL:** Direction independent.

### AMB-17201 A second scene added on a low battery

- **Parent / sub-features:** child of AMB-17200, children AMB-17201.1 (the battery), AMB-17201.2 (the scenes), AMB-17201.3 (limits)
- **What it does:** Keeps two scenes from draining a low battery faster than the app allows.
- **Rules and edge cases:**
  - 1. A second scene on a low battery is refused and the app says in one line that the device is low.
  - 2. The app keeps the first scene playing and the app never stops it for the refusal.
  - 3. The app never lowers the first scene's volume to make room.
  - 4. The app never adds the second scene later on its own.
  - 5. The app never shows an error screen for the refusal.
  - 6. The app never counts a refused scene as a session change.
  - 7. The app keeps the user's own volume for the second scene for a later session, on the rule in AMB-11800.
- **Data:** none.
- **API and events:** the session write refuses a second scene on a low battery.
- **UI:** the session screen; states: one scene, second refused.
- **Repo placement:** web audio `apps/web/src/lib/audio-graph.ts`, battery check `packages/core/src/focus-lock/battery.ts`.
- **Dependencies:** AMB-17200, AMB-11800, AMB-7900.
- **Acceptance:**
  - [ ] Second scene refused.
  - [ ] One line shown.
  - [ ] First scene kept.
  - [ ] No error screen.
  - [ ] Volume kept for later.
- **Test plan:** unit (low battery), manual script (add a scene on a low battery).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-lock/battery.ts` holds the battery check at commit 37105ab and no rule covers two scenes on a low battery.
- **Arabic and RTL:** The line is translated.

### AMB-17202 Taking one of the two scenes away

- **Parent / sub-features:** child of AMB-17200, children AMB-17202.1 (the removal), AMB-17202.2 (the other), AMB-17202.3 (limits)
- **What it does:** Keeps the other scene playing when one of two is removed mid-session.
- **Rules and edge cases:**
  - 1. Removing one of two scenes leaves the other playing and the app never stops both.
  - 2. The app keeps the remaining scene's own volume and its place, on the rule in AMB-8000.
  - 3. The app never fades the remaining scene out for the removal.
  - 4. The app keeps the session's own time counting and the app never resets it.
  - 5. The app records the session under the scene that is left and the app never keeps the removed one's name, on the rule in AMB-4200.
  - 6. The app never shows a line about a removed scene.
  - 7. The app keeps the removed scene's own settings for a later session.
- **Data:** the session's scene list written again.
- **API and events:** PATCH `/api/focus/sessions/:id` with the scene list.
- **UI:** the session screen; states: two scenes, one.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-17200, AMB-8000, AMB-4200.
- **Acceptance:**
  - [ ] Other scene keeps playing.
  - [ ] Volume kept.
  - [ ] No fade out.
  - [ ] Time kept.
  - [ ] Record names the one left.
- **Test plan:** unit (remove a scene), manual script (remove one of two scenes during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers removing one of two scenes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17203 Two scenes with a break between them

- **Parent / sub-features:** child of AMB-17200, children AMB-17203.1 (the break), AMB-17203.2 (the return), AMB-17203.3 (limits)
- **What it does:** Keeps both scenes as they were through a break and back.
- **Rules and edge cases:**
  - 1. A break during a two scene session silences both and the app never keeps one playing.
  - 2. The app brings both back after the break with their own volumes, on the rule in AMB-8000.
  - 3. The app never reorders the two scenes for a break.
  - 4. The app never starts the second scene from its beginning if the first resumes, and keeps each scene's own place, on the rule in AMB-10900.
  - 5. The app keeps the break's own time out of the session's working time, on the rule in AMB-8800.
  - 6. The app never shows a line about two scenes and a break.
  - 7. The app keeps the session's record whole across the break, on the rule in AMB-4200.
- **Data:** none.
- **API and events:** none.
- **UI:** the session screen; states: break, back.
- **Repo placement:** web audio `apps/web/src/lib/audio-graph.ts`.
- **Dependencies:** AMB-17200, AMB-8800, AMB-10900.
- **Acceptance:**
  - [ ] Both silenced.
  - [ ] Both back with volumes.
  - [ ] Order kept.
  - [ ] Break time excluded.
  - [ ] One record.
- **Test plan:** unit (two scenes and a break), manual script (run two scenes with a break).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two scenes and a break at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-17204 What two scenes never do

- **Parent / sub-features:** child of AMB-17200, children AMB-17204.1 (no auto add), AMB-17204.2 (no report), AMB-17204.3 (limits)
- **What it does:** Keeps a second scene from starting on its own, being counted as a session or reporting the user.
- **Rules and edge cases:**
  - 1. A second scene never starts on its own and the app never adds one to a running session without the user.
  - 2. The app never counts two scenes as two sessions, on the rule in AMB-11100.
  - 3. The app never counts a second scene's time twice in the week's total, on the rule in AMB-13700.
  - 4. The app never reports which scenes a user plays together.
  - 5. The app never tells a focus partner which scenes a user mixes, on the rule in AMB-3600.
  - 6. The app never shows a line suggesting a second scene.
  - 7. The help states in one sentence that a session can play two scenes together.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-17200, AMB-11100, AMB-13700.
- **Acceptance:**
  - [ ] Nothing added on its own.
  - [ ] One session counted.
  - [ ] Time counted once.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (play two scenes and read the week's total).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what two scenes may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
