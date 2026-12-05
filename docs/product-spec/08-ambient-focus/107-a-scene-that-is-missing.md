# 08.107 Ambient focus: a scene that is not there

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `packages/core/src/focus-soundscape.ts` and `apps/web/src/components/SoundscapeBar.tsx`. The scene list order is AMB-9000; a scene's volume is AMB-9600.

### AMB-10600 A chosen scene that will not play

- **Parent / sub-features:** child of AMB-4000, children AMB-10600.1 (the line), AMB-10600.2 (the session), AMB-10600.3 (limits)
- **What it does:** Keeps a session running when the chosen scene's sound is not on the device, and says so plainly.
- **Rules and edge cases:**
  - 1. Where a chosen scene's sound is missing, the session starts without sound and shows one line naming the scene.
  - 2. The session's clock runs as it does with sound, and the app never pauses it for a missing scene.
  - 3. The line stays in the scene bar and goes when the user chooses another scene.
  - 4. The app never falls back to another scene on its own, since a different scene is a different thing to listen to.
  - 5. The app never fetches the missing sound from anywhere, on the rule in AMB-9902.
  - 6. The session's record keeps the scene's name as it was chosen, so the record says what the user meant to play.
  - 7. The app never retries the missing sound during the session and never asks the user to fix it.
- **Data:** session, scenes.
- **API and events:** none.
- **UI:** the scene bar, the session screen.
- **Repo placement:** soundscape, session state.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] Session starts without sound.
  - [ ] One line names the scene.
  - [ ] Clock runs.
  - [ ] No fallback scene.
  - [ ] Record keeps the chosen name.
- **Test plan:** device check with a scene's file removed, unit (record's scene name).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` builds a scene's sound from the app's own parts, and nothing handles a part that is absent.
- **Arabic and RTL:** The line is translated and the scene's name follows its own direction.

### AMB-10601 A scene list with one scene missing

- **Parent / sub-features:** child of AMB-10600, children AMB-10601.1 (the name), AMB-10601.2 (choosing it), AMB-10601.3 (limits)
- **What it does:** Keeps a missing scene's name in the list, marked, rather than hiding it.
- **Rules and edge cases:**
  - 1. A scene whose sound is missing keeps its name in the list with a mark, so a user can see what the app ships.
  - 2. A press on that name chooses nothing and shows one line, and the app never leaves the previous scene playing as if the press worked.
  - 3. The app never removes a scene from the list because its sound is missing, and the list's order stays as it was.
  - 4. A scene's mark is drawn as words rather than a symbol, on the rule in AMB-10300 for what the row holds.
  - 5. The app never shows a count of missing scenes and never reports them.
  - 6. Where every scene's sound is missing, the list still draws and every name carries its mark.
  - 7. A scene that comes back on a later open loses its mark and plays as any scene does.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene bar.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-10600.
- **Acceptance:**
  - [ ] Name kept with a mark.
  - [ ] Press shows one line.
  - [ ] Nothing removed from the list.
  - [ ] Mark is words.
  - [ ] Mark goes when the sound returns.
- **Test plan:** unit (list with one and with every scene missing), device check after restoring a file.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/components/SoundscapeBar.tsx` draws the scene controls and has no mark for a scene that cannot play.
- **Arabic and RTL:** The mark is translated.

### AMB-10602 A session that starts with no sound at all

- **Parent / sub-features:** child of AMB-10600, children AMB-10602.1 (the session), AMB-10602.2 (the end), AMB-10602.3 (limits)
- **What it does:** Keeps the app useful on a device where no scene can play, without a wall of warnings.
- **Rules and edge cases:**
  - 1. A session starts and runs with no sound, and the app shows one line about the scenes rather than one per scene.
  - 2. The session ends with its chime where the device can play one and its sentence where it can speak, on the rules in AMB-9200.
  - 3. The app never blocks a session for want of sound, on the rule in AMB-10002.
  - 4. The record keeps the scene's name even where nothing played, since the name is what the user chose.
  - 5. The app never marks such a session as silent and never adds a note to its record.
  - 6. The line about the scenes goes when the user leaves the session screen and does not return on the next session.
  - 7. The app never asks the user to reinstall the app to get the sound back.
- **Data:** session.
- **API and events:** none.
- **UI:** the session screen.
- **Repo placement:** session state.
- **Dependencies:** AMB-10600.
- **Acceptance:**
  - [ ] Session runs silent.
  - [ ] One line, not one per scene.
  - [ ] End notice still arrives.
  - [ ] Record keeps the name.
  - [ ] No reinstall asked for.
- **Test plan:** device check with every scene's file removed.
- **Sources:** our design.
- **Baseline:** `[ ]` no missing scene handling exists.
- **Arabic and RTL:** The line is translated.

### AMB-10603 A missing scene on a shared design

- **Parent / sub-features:** child of AMB-10600, children AMB-10603.1 (designs), AMB-10603.2 (pages), AMB-10603.3 (limits)
- **What it does:** Keeps a missing scene from reaching a page or a design, since a scene is the app's own.
- **Rules and edge cases:**
  - 1. A design never names a scene, on the rule in AMB-9903, so a missing scene never comes from the marketplace.
  - 2. A page's blocks never hold a scene and never start one, on the rule in AMB-10204.
  - 3. The app never shows a scene's mark on a page or in a listing.
  - 4. A missing scene never changes a page's look and never leaves a gap in a block.
  - 5. The app never tells a publisher that a reader's scenes are missing.
  - 6. A scene's sound is never part of an install and never travels with a design's blocks.
  - 7. The app never shows a scene's name in a page's history.
- **Data:** none.
- **API and events:** none.
- **UI:** the page grid, the listing page.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-10600.
- **Acceptance:**
  - [ ] No scene in a design.
  - [ ] No scene in a block.
  - [ ] No mark on a page.
  - [ ] Nothing told to publishers.
  - [ ] No scene in a history.
- **Test plan:** check the design record's fields and a page's history.
- **Sources:** our design.
- **Baseline:** `[ ]` no design record and no scene reference exist.
- **Arabic and RTL:** Direction independent.

### AMB-10604 What a missing scene does not excuse

- **Parent / sub-features:** child of AMB-10600, children AMB-10604.1 (no download), AMB-10604.2 (no substitute), AMB-10604.3 (limits)
- **What it does:** Keeps the app from filling a gap with a sound the user did not choose.
- **Rules and edge cases:**
  - 1. The app never plays another scene's sound in place of a missing one, even for a moment.
  - 2. The app never downloads a scene's sound from a server, on the rule in AMB-9902.
  - 3. The app never plays a chime in place of a scene and never loops a chime as a scene.
  - 4. The app never asks a user to choose a replacement scene and never suggests one.
  - 5. No copy says a scene is loading when its sound is missing, since nothing is coming.
  - 6. The app never counts a missing scene as played in a record.
  - 7. The help states in one sentence that a scene's sound comes with the app and nothing is downloaded.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-10600.
- **Acceptance:**
  - [ ] No substitute sound.
  - [ ] Nothing downloaded.
  - [ ] No chime as a scene.
  - [ ] No replacement suggested.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the sound path's calls.
- **Sources:** our design.
- **Baseline:** `[ ]` no download path sits on a scene.
- **Arabic and RTL:** The sentence is translated.
