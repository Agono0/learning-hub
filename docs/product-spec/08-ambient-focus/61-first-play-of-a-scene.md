# 08.61 Ambient focus: the first time a scene is played

Repo checked at commit ee1357e1. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts`, `audio-graph.ts` and the scene library code. Everything below is our design unless a Sources line says otherwise. Volume safety is AMB-2400s and previews are AMB-4300s; this covers the first session on a scene the app has never played.

### AMB-5900 What the first play does

- **Parent / sub-features:** child of AMB-2700, children AMB-5900.1 (steps), AMB-5900.2 (notice), AMB-5900.3 (limits)
- **What it does:** Starts a new scene the way it starts any scene, without a tour, a tutorial or a special first run flow.
- **Rules and edge cases:**
  - 1. The first play runs the same start path as every later play, including the volume safety check (AMB-2400).
  - 2. There is no walkthrough, no coach mark and no one time dialog on the first play of a scene.
  - 3. The scene's layers fade in over the same 300 milliseconds as later plays.
  - 4. The first play uses the scene's own default level, never a level remembered from another scene.
  - 5. Where the scene has never been previewed, nothing about the preview is required first, and the play control works from the library.
  - 6. A test asserts the first play and the second play take the same path.
  - 7. A test asserts no coach mark or first run dialog appears.
- **Data:** play history per scene.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** focus session, scene library.
- **Dependencies:** AMB-2700, AMB-2400.
- **Acceptance:**
  - [ ] Same path as later plays.
  - [ ] No tour or dialog.
  - [ ] Scene's own default level.
  - [ ] No preview required.
- **Test plan:** unit (start path), manual check on a new scene.
- **Sources:** our design.
- **Baseline:** `[ ]` no first play rule.
- **Arabic and RTL:** Not applicable.

### AMB-5901 The first play of a scene with many layers

- **Parent / sub-features:** child of AMB-5900, children AMB-5901.1 (loading), AMB-5901.2 (failure), AMB-5901.3 (limits)
- **What it does:** Handles a scene whose files are not yet cached, since the first play is the slowest one.
- **Rules and edge cases:**
  - 1. Where a scene's files are not cached, the first play waits for them and states that the scene is loading, rather than starting a session with silence.
  - 2. The session's timer starts when the sound starts, not when the play control was pressed, so loading time is not counted as focus.
  - 3. Where loading fails, the session does not start and the library offers the repair (AMB-5300).
  - 4. The loading state names the scene and shows no percentage, since a percentage from a local read is not meaningful.
  - 5. A scene that takes longer than five seconds states that it is still loading, so the app does not look stuck.
  - 6. A test asserts the timer starts with the sound.
  - 7. A test asserts a failed load starts no session.
- **Data:** cached files.
- **API and events:** none.
- **UI:** a loading state.
- **Repo placement:** focus session, scene library.
- **Dependencies:** AMB-5900, AMB-5300.
- **Acceptance:**
  - [ ] Loading stated.
  - [ ] Timer starts with the sound.
  - [ ] Failed load starts nothing.
  - [ ] No percentage.
- **Test plan:** unit (timer start), integration (clear the cache then play).
- **Sources:** our design.
- **Baseline:** `[ ]` no loading rule for a first play.
- **Arabic and RTL:** The loading line is translated.

### AMB-5902 A scene the user has played on another device

- **Parent / sub-features:** child of AMB-5900, children AMB-5902.1 (not new), AMB-5902.2 (local state), AMB-5902.3 (limits)
- **What it does:** Keeps the first play on a new device from being treated as the very first play, since the user already knows the scene.
- **Rules and edge cases:**
  - 1. Play history is per account, so a scene played elsewhere is not treated as new here.
  - 2. The device's own level and output settings still start from their defaults, since those are per device.
  - 3. Nothing about the other device's session appears, and no line says where the scene was played before.
  - 4. A scene installed here for the first time still needs its files, so it loads as AMB-5901 describes.
  - 5. A test asserts play history follows the account and that level does not.
  - 6. A test asserts no line names another device.
  - 7. A test asserts the file load still happens on the new device.
- **Data:** play history, device settings.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** focus session, account.
- **Dependencies:** AMB-5900.
- **Acceptance:**
  - [ ] History per account.
  - [ ] Level per device.
  - [ ] No other device named.
  - [ ] Files still load.
- **Test plan:** unit (history source), integration (two devices).
- **Sources:** our design.
- **Baseline:** `[ ]` no cross device rule.
- **Arabic and RTL:** Not applicable.

### AMB-5903 A scene that starts louder than expected

- **Parent / sub-features:** child of AMB-5900, children AMB-5903.1 (safety), AMB-5903.2 (adjust), AMB-5903.3 (limits)
- **What it does:** Keeps a first play from being a surprise, since the user has no idea how loud a new scene is.
- **Rules and edge cases:**
  - 1. A scene never played on this device starts at the volume safety limit rather than at its own default, where that limit is lower (AMB-2400 rule 3).
  - 2. The scene's own default applies from the second play, once the user has heard it and set a level.
  - 3. The session screen states that the level is limited on a first play, in one line.
  - 4. Raising the level past the limit on a first play asks for confirmation once for that scene.
  - 5. The confirmation is never shown again for that scene on that device.
  - 6. A test asserts a first play is limited and a second play uses the scene default.
  - 7. A test asserts the confirmation appears once.
- **Data:** play history per device.
- **API and events:** none.
- **UI:** a line and a one time confirmation.
- **Repo placement:** audio engine, focus session.
- **Dependencies:** AMB-5900, AMB-2400.
- **Acceptance:**
  - [ ] First play limited.
  - [ ] Second play uses the default.
  - [ ] Limit stated.
  - [ ] Confirmation once per scene per device.
- **Test plan:** unit (level selection), manual check on a loud scene.
- **Sources:** our design.
- **Baseline:** `[ ]` no first play volume rule.
- **Arabic and RTL:** The line is translated.

### AMB-5904 What the first play does not include

- **Parent / sub-features:** child of AMB-5900, children AMB-5904.1 (no tour), AMB-5904.2 (wording), AMB-5904.3 (limits)
- **What it does:** States that a new scene has no onboarding of its own and that the app does not teach a scene.
- **Rules and edge cases:**
  - 1. There is no scene tour, no layer by layer introduction and no sample session.
  - 2. There is no recommendation to try another scene first and no prompt to rate the scene.
  - 3. No copy calls a scene new, fresh or just added, since the app does not date a scene for the reader.
  - 4. The help states that a new scene starts at a limited level, in one sentence.
  - 5. No copy promises the first session will feel a particular way.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no tour, sample session or rating prompt exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-5900.
- **Acceptance:**
  - [ ] No tour or sample session.
  - [ ] No rating prompt.
  - [ ] Scenes not called new.
  - [ ] Limited first level stated.
- **Test plan:** copy review, unit (no route).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
