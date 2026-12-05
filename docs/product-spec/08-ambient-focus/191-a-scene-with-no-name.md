# 08.191 Ambient focus: a scene with no name

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene name longer than its row is AMB-11400 and what a pack must declare is AMB-3300. Scene names are held in `packages/core/src/focus-soundscape.ts`.

### AMB-19100 A scene with no name

- **Parent / sub-features:** child of AMB-11400, children AMB-19100.1 (the name), AMB-19100.2 (the list), AMB-19100.3 (limits)
- **What it does:** Keeps a scene that declares no name out of the user's list rather than showing an empty row.
- **Rules and edge cases:**
  - 1. A scene that declares no name stays out of the user's list and the app never shows an empty row, on the rule in AMB-3300.
  - 2. The app never makes up a name for a scene.
  - 3. The app keeps the pack's other scenes in the list.
  - 4. The app never shows a line about a missing name.
  - 5. The app keeps a scene's own sound apart from a scene with no name.
  - 6. The app never lists a scene with no name as the app's start scene, on the rule in AMB-16200.
  - 7. A pack that declares the name later lists its scene on the next open of the app.
- **Data:** the pack's own scenes.
- **API and events:** none.
- **UI:** the scene list; states: unnamed scene.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-11400, AMB-3300, AMB-16200.
- **Acceptance:**
  - [ ] Unnamed scene not listed.
  - [ ] No name invented.
  - [ ] Other scenes kept.
  - [ ] Not used as the start scene.
  - [ ] Listed once it has a name.
- **Test plan:** unit (pack without a name), manual script (add a pack whose scene has no name).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` declares scenes at commit 37105ab and no rule covers a scene with no name.
- **Arabic and RTL:** Direction independent.

### AMB-19101 A scene whose name is only spaces

- **Parent / sub-features:** child of AMB-19100, children AMB-19101.1 (the name), AMB-19101.2 (the list), AMB-19101.3 (limits)
- **What it does:** Keeps a name of only spaces from showing as a blank row.
- **Rules and edge cases:**
  - 1. A scene whose name holds only spaces stays out of the list and the app never shows a row with nothing in it, on the rule in AMB-19100.
  - 2. The app never trims a name to make it look better and the app never shows the trimmed name.
  - 3. The app keeps a name with a space at its end as typed, on the rule in AMB-11400.
  - 4. The app never shows a line about a blank name.
  - 5. The app keeps the pack's other scenes as they were.
  - 6. The app never counts a scene with no name in the list's own count.
  - 7. A scene the user renames to a name with words lists on the next open.
- **Data:** the pack's own scenes.
- **API and events:** none.
- **UI:** the scene list; states: blank name.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-19100, AMB-11400.
- **Acceptance:**
  - [ ] Blank scene not listed.
  - [ ] Names not trimmed.
  - [ ] Trailing space kept.
  - [ ] No line shown.
  - [ ] Listed after a rename.
- **Test plan:** unit (blank name), manual script (add a scene whose name is spaces).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a name of only spaces at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-19102 A scene whose name the user clears

- **Parent / sub-features:** child of AMB-19100, children AMB-19102.1 (the clear), AMB-19102.2 (the scene), AMB-19102.3 (limits)
- **What it does:** Keeps a user's own scene usable when they clear its name.
- **Rules and edge cases:**
  - 1. A user who clears a scene's own name finds the scene out of their list and the app never deletes its sound.
  - 2. The app keeps the scene's own volume for when it has a name again.
  - 3. The app never names the scene after its own sound.
  - 4. The app never shows a line after a cleared name.
  - 5. The app keeps a running session on that scene running, on the rule in AMB-18803.
  - 6. The app keeps the user's own order of their other scenes.
  - 7. A user who gives the scene a name again finds it in the list where it was.
- **Data:** the user's own scene names.
- **API and events:** none.
- **UI:** the scene screen; states: name cleared.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-19100, AMB-18803.
- **Acceptance:**
  - [ ] Scene out of the list.
  - [ ] Sound kept.
  - [ ] Volume kept.
  - [ ] Session keeps running.
  - [ ] Back in place after a name.
- **Test plan:** unit (cleared name), manual script (clear a scene's name and look at the list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a user clearing a scene's name at commit 37105ab.
- **Arabic and RTL:** The name keeps the user's own direction.

### AMB-19103 A scene with no name in a session's record

- **Parent / sub-features:** child of AMB-19100, children AMB-19103.1 (the record), AMB-19103.2 (the scene), AMB-19103.3 (limits)
- **What it does:** Keeps a session on a scene with no name recorded without an empty name.
- **Rules and edge cases:**
  - 1. A session on a scene with no name records the scene's own pack and its own sound and the app never records an empty name.
  - 2. The app keeps the session's own length and its own volume.
  - 3. The app never shows a line about a missing name in the record.
  - 4. The app keeps the record readable a week later.
  - 5. The app never renames the scene for the record.
  - 6. The app keeps the habit day marked for the session, on the rule in AMB-13200.
  - 7. A reader who looks at the session later sees the pack's own name.
- **Data:** the session row.
- **API and events:** none.
- **UI:** the record; states: scene without a name.
- **Repo placement:** `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-19100, AMB-13200.
- **Acceptance:**
  - [ ] Pack recorded.
  - [ ] No empty name.
  - [ ] Length and volume kept.
  - [ ] Record readable later.
  - [ ] Day marked.
- **Test plan:** unit (record without a scene name), manual script (run a session on an unnamed scene).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a record for a scene with no name at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-19104 What a missing name never does

- **Parent / sub-features:** child of AMB-19100, children AMB-19104.1 (no invention), AMB-19104.2 (no report), AMB-19104.3 (limits)
- **What it does:** Keeps a missing name from being filled in, counted or sent anywhere.
- **Rules and edge cases:**
  - 1. A missing name is never filled in with the app's own words.
  - 2. The app never removes a pack for one scene with no name.
  - 3. The app never reports which scenes have no name.
  - 4. The app never sends a scene's own sound anywhere to name it.
  - 5. The app never shows a blank row for a scene with no name.
  - 6. The app never counts a scene with no name in the user's own list.
  - 7. The help states in one sentence that a scene needs a name to appear in the list.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-19100.
- **Acceptance:**
  - [ ] No name invented.
  - [ ] Pack kept.
  - [ ] Nothing reported.
  - [ ] No blank row.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (add a pack with an unnamed scene and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a missing name may not cause at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
