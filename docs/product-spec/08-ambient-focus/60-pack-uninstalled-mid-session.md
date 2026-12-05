# 08.60 Ambient focus: the scene's pack removed during a session

Repo checked at commit 0321fc87. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts`, `audio-graph.ts` and the scene library code. Everything below is our design unless a Sources line says otherwise. Damaged packs are AMB-5300s and pack removal outside a session is AMB-4300s; this covers removal while the scene is playing.

### AMB-5800 Removing a scene that is playing

- **Parent / sub-features:** child of AMB-4300, children AMB-5800.1 (removal), AMB-5800.2 (session), AMB-5800.3 (limits)
- **What it does:** Lets a user remove a scene without the app deciding to end their session for them.
- **Rules and edge cases:**
  - 1. Removing the scene that is playing is allowed and does not end the session.
  - 2. The removal confirmation states that the scene is playing now and that the session will switch to the minimal scene, in one line.
  - 3. The switch fades out over 300 milliseconds and fades the minimal scene in, so there is no gap of silence longer than the fade.
  - 4. The session keeps its elapsed time and its record, and the scene change is recorded in the session's diagnostics.
  - 5. The record names the scene that was playing at the end, not the one removed.
  - 6. A test asserts the session continues and that the record names the scene at the end.
  - 7. A test asserts the fade, not a cut.
- **Data:** scene library, session state.
- **API and events:** none.
- **UI:** a confirmation line.
- **Repo placement:** scene library, focus session.
- **Dependencies:** AMB-4300.
- **Acceptance:**
  - [ ] Removal allowed mid session.
  - [ ] Session continues.
  - [ ] Minimal scene fades in.
  - [ ] Record names the end scene.
- **Test plan:** unit (switch path), integration (remove the playing scene).
- **Sources:** our design.
- **Baseline:** `[ ]` no removal rule for the playing scene.
- **Arabic and RTL:** The line is translated.

### AMB-5801 The pack's files disappearing under a playing scene

- **Parent / sub-features:** child of AMB-5800, children AMB-5801.1 (detect), AMB-5801.2 (fallback), AMB-5801.3 (limits)
- **What it does:** Handles the case where the files are gone without the app having removed the scene, such as a cleanup tool clearing storage.
- **Rules and edge cases:**
  - 1. Where a layer's file cannot be read, the app drops that layer and keeps the others playing.
  - 2. Where every layer's file is unreadable, the session switches to the minimal scene and states that the scene's sound stopped.
  - 3. The session never ends because files are missing, and the elapsed time keeps counting.
  - 4. The scene is marked as needing a repair in the library, with one line, and the repair is a reinstall (AMB-5300).
  - 5. The app never regenerates a sound file or substitutes a different pack's file.
  - 6. A test asserts a single missing layer is dropped while the rest play.
  - 7. A test asserts all missing layers switch to the minimal scene without ending the session.
- **Data:** layer files, session state.
- **API and events:** none.
- **UI:** a line and a repair mark.
- **Repo placement:** audio engine, scene library.
- **Dependencies:** AMB-5800, AMB-5300.
- **Acceptance:**
  - [ ] Missing layer dropped.
  - [ ] All missing switches to minimal.
  - [ ] Session never ends.
  - [ ] Repair is a reinstall.
- **Test plan:** unit (missing file fixtures), integration (delete files mid session).
- **Sources:** our design.
- **Baseline:** `[ ]` no mid session file loss rule.
- **Arabic and RTL:** The line is translated.

### AMB-5802 Removing the scene the next session would use

- **Parent / sub-features:** child of AMB-5800, children AMB-5802.1 (next), AMB-5802.2 (notice), AMB-5802.3 (limits)
- **What it does:** Handles removal of a scene that is not playing but is set for the next session.
- **Rules and edge cases:**
  - 1. Removing the scene set for the next session clears that choice and states that the next session will use the minimal scene.
  - 2. The notice appears at removal time, not at the start of the next session, so the user is not surprised later.
  - 3. The current session is unaffected, since it is playing a different scene.
  - 4. A favourite or a preset that named the removed scene loses that entry and states which one (AMB-1200).
  - 5. The app never picks another installed scene in place of the removed one.
  - 6. A test asserts the next choice clears with a notice at removal.
  - 7. A test asserts no other scene is chosen automatically.
- **Data:** next scene choice.
- **API and events:** none.
- **UI:** a notice at removal.
- **Repo placement:** scene library, session start.
- **Dependencies:** AMB-5800, AMB-1200.
- **Acceptance:**
  - [ ] Next choice cleared.
  - [ ] Noticed at removal.
  - [ ] Current session unaffected.
  - [ ] Never a substitute scene.
- **Test plan:** unit (choice clearing), integration (remove the next scene).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for the next scene.
- **Arabic and RTL:** The notice is translated.

### AMB-5803 Reinstalling it while a session runs

- **Parent / sub-features:** child of AMB-5800, children AMB-5803.1 (install), AMB-5803.2 (adoption), AMB-5803.3 (limits)
- **What it does:** Keeps a reinstall during a session from cutting into the sound the user is listening to.
- **Rules and edge cases:**
  - 1. Installing a scene while a session runs is allowed and does not change what is playing.
  - 2. The new scene is offered for the next session, never adopted into the running one.
  - 3. The install's download and unpacking never pause the playing soundscape.
  - 4. Where the reinstall is of the scene that just stopped, the library clears its repair mark once the files check out.
  - 5. No copy says the app continues where the sound left off.
  - 6. A test asserts the running scene is unchanged by an install and that the repair mark clears.
  - 7. A test asserts the playing soundscape is not paused by the install.
- **Data:** install state, session state.
- **API and events:** none.
- **UI:** the library.
- **Repo placement:** scene library, install path.
- **Dependencies:** AMB-5800.
- **Acceptance:**
  - [ ] Install mid session allowed.
  - [ ] Playing scene unchanged.
  - [ ] Offered for next session.
  - [ ] Repair mark clears.
- **Test plan:** unit (install path), integration (install during a session).
- **Sources:** our design.
- **Baseline:** `[ ]` no mid session install rule.
- **Arabic and RTL:** Not applicable.

### AMB-5804 What removal handling does not promise

- **Parent / sub-features:** child of AMB-5800, children AMB-5804.1 (no undo), AMB-5804.2 (wording), AMB-5804.3 (limits)
- **What it does:** States that removal is final and that the app does not hold a copy for later.
- **Rules and edge cases:**
  - 1. Removal is not undoable and the app keeps no copy of the removed pack.
  - 2. Reinstalling downloads the pack again, and no copy says the app restores it from a cache.
  - 3. Removal never deletes a session record that used the scene, since records are not part of a pack.
  - 4. No copy says a removed scene is paused, hidden or archived.
  - 5. The help states that removing a scene frees its space and that reinstalling downloads it again, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts removal keeps session records and leaves no pack copy.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-5800.
- **Acceptance:**
  - [ ] No undo.
  - [ ] Reinstall downloads again.
  - [ ] Records kept.
  - [ ] Not called paused, hidden or archived.
- **Test plan:** copy review, unit (record retention).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
