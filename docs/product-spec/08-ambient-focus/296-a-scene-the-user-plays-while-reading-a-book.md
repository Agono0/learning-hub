# 08.296 Ambient focus: a scene the user plays while reading a book

**Status:** reachable - `apps/web/src/lib/audio-engine.ts` exists and the import graph reaches it; `packages/core/tests/focus-timer.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene that plays while the user writes is AMB-25500, the scene's own layers are AMB-200, and the audio engine is `apps/web/src/lib/audio-engine.ts`.

### AMB-29600 A scene the user plays while reading a book

- **Parent / sub-features:** child of AMB-25500, children AMB-29600.1 (the reading), AMB-29600.2 (the user), AMB-29600.3 (limits)
- **What it does:** Plays a scene under a reader's own book and never asks them to look at the phone to keep it going.
- **Rules and edge cases:**
  - 1. A scene plays under a book with the phone face down, on the rule in AMB-25500.
  - 2. The app never stops a scene because the phone is face down, on the rule in AMB-29604.
  - 3. A user who turns a page hears the scene unchanged, on the rule in AMB-29600.
  - 4. The app never makes a sound outside the scene while the user reads, on the rule in AMB-4700.
  - 5. A user who reaches the end of a chapter sees the session still running, on the rule in AMB-26301.
  - 6. The app never counts reading time as a session end, on the rule in AMB-29604.
  - 7. A user who puts the book down and picks up the phone sees the session as it is, on the rule in AMB-29600.
- **Data:** the session's own output.
- **API and events:** none.
- **UI:** the session; states: reading.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-25500.
- **Acceptance:**
  - [ ] Plays face down.
  - [ ] Nothing stopped by the phone's own face.
  - [ ] Scene unchanged on a page turn.
  - [ ] No sound beyond the scene.
  - [ ] Still running at a chapter end.
- **Test plan:** unit (reading path), manual script (read a chapter with the phone face down).
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/audio-engine.ts` holds the session's own output at commit 37105ab and no rule covers reading a book.
- **Arabic and RTL:** Direction independent.

### AMB-29601 A scene that is too busy for reading

- **Parent / sub-features:** child of AMB-29600, children AMB-29601.1 (the busy scene), AMB-29601.2 (the user), AMB-29601.3 (limits)
- **What it does:** Says when a scene carries voices or sharp changes that could pull a reader out of a book, and never swaps it for a plainer one.
- **Rules and edge cases:**
  - 1. A scene with voices or sharp changes says so on its own page, on the rule in AMB-29600.
  - 2. The app never swaps a busy scene for a plainer one, on the rule in AMB-29604.
  - 3. A user who sees the line can pick a plainer scene themselves, on the rule in AMB-29601.
  - 4. The app never changes the scene's own layers to make it plainer, on the rule in AMB-29601.
  - 5. A user who plays it anyway hears it as built, on the rule in AMB-29600.
  - 6. The app never counts the line as a warning about the scene, on the rule in AMB-29604.
  - 7. A user who picks a plainer scene sees no line, on the rule in AMB-29601.
- **Data:** the scene's own layers.
- **API and events:** none.
- **UI:** the scene page; states: busy scene.
- **Repo placement:** `packages/db/src/repos/audio.ts` for the scene's own data.
- **Dependencies:** AMB-29600.
- **Acceptance:**
  - [ ] Line on the scene page.
  - [ ] Nothing swapped.
  - [ ] Plainer scene offered.
  - [ ] Layers kept.
  - [ ] No line on a plainer scene.
- **Test plan:** unit (busy path), manual script (play a scene with voices while reading).
- **Sources:** our design.
- **Baseline:** no rule covers a scene that is too busy for reading at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### AMB-29602 A session the user pauses to think about a passage

- **Parent / sub-features:** child of AMB-29600, children AMB-29602.1 (the pause), AMB-29602.2 (the user), AMB-29602.3 (limits)
- **What it does:** Lets a reader pause a scene to sit with a passage, and never counts the pause as reading time.
- **Rules and edge cases:**
  - 1. A pause holds the session where it was, on the rule in AMB-27000.
  - 2. The app never counts paused time as heard, on the rule in AMB-29604.
  - 3. A user who pauses with the phone face down hears the scene stop, on the rule in AMB-29602.
  - 4. The app never resumes a paused session on its own, on the rule in AMB-29602.
  - 5. A user who resumes hears the scene from where it stopped, on the rule in AMB-29600.
  - 6. The app never counts a pause as a session end, on the rule in AMB-29604.
  - 7. A user who pauses for a long time sees the session still paused on return, on the rule in AMB-29602.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: paused for a passage.
- **Repo placement:** `packages/core/src/focus-timer.ts` for the session's own timer.
- **Dependencies:** AMB-29600.
- **Acceptance:**
  - [ ] Holds in place.
  - [ ] Paused time not counted.
  - [ ] Stops on pause.
  - [ ] No resume on its own.
  - [ ] Still paused on return.
- **Test plan:** unit (pause path), manual script (pause while reading and resume ten minutes later).
- **Sources:** our design.
- **Baseline:** no rule covers a session paused to think about a passage at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29603 A session that runs past the user's reading goal

- **Parent / sub-features:** child of AMB-29600, children AMB-29603.1 (the goal), AMB-29603.2 (the user), AMB-29603.3 (limits)
- **What it does:** Keeps a session running past a reading goal the user set, and never ends it for them when the pages are done.
- **Rules and edge cases:**
  - 1. A session keeps running past a reading goal the user set, on the rule in AMB-29600.
  - 2. The app never ends a session because a reading goal is met, on the rule in AMB-29604.
  - 3. A user who reaches their goal sees the session as it is, on the rule in AMB-29603.
  - 4. The app never counts pages read in the session's own record, on the rule in AMB-29604.
  - 5. A user who reads on hears the scene unchanged, on the rule in AMB-29600.
  - 6. The app never tells the user to stop reading, on the rule in AMB-29603.
  - 7. A user whose session ends on its own time sees the stretch kept, on the rule in AMB-15603.
- **Data:** the session's own state.
- **API and events:** none.
- **UI:** the session; states: goal met.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29600.
- **Acceptance:**
  - [ ] Keeps running.
  - [ ] Nothing ended for a goal.
  - [ ] Session shown as it is.
  - [ ] Pages not recorded.
  - [ ] Stretch kept.
- **Test plan:** unit (goal path), manual script (set a reading goal and read past it).
- **Sources:** our design.
- **Baseline:** no rule covers a session that runs past a reading goal at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-29604 What a book never changes

- **Parent / sub-features:** child of AMB-29600, children AMB-29604.1 (the limits), AMB-29604.2 (the user), AMB-29604.3 (limits)
- **What it does:** Keeps a book a thing the user reads beside the app, and never a change to their scenes, their record, or the app's own settings.
- **Rules and edge cases:**
  - 1. A book never changes the user's own scenes or their layers, on the rule in AMB-200.
  - 2. A book never changes the user's own record beyond the stretch heard, on the rule in AMB-15603.
  - 3. A book never changes the phone's own volume, on the rule in AMB-9600.
  - 4. A book never changes the app's own default scene, on the rule in AMB-21000.
  - 5. A book never changes another person's own session, on the rule in AMB-23600.
  - 6. A book never changes the session's own length, on the rule in `packages/core/src/focus-timer.ts`.
  - 7. A book never changes what the app stores about the user, on the rule in AMB-29604.
- **Data:** none.
- **API and events:** none.
- **UI:** the app; states: any reading session.
- **Repo placement:** `apps/web/src/lib/audio-engine.ts` for the session's own output.
- **Dependencies:** AMB-29600.
- **Acceptance:**
  - [ ] Scenes kept.
  - [ ] Record honest.
  - [ ] Volume kept.
  - [ ] Default kept.
  - [ ] Length kept.
- **Test plan:** unit (no stored change), manual script (read for an hour and read the settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a book never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
