# 08.182 Ambient focus: two scenes with the same name

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A scene name longer than its row is AMB-11400 and the order of the scene list is AMB-8800. Scene names are held in `packages/core/src/focus-soundscape.ts`.

### AMB-18200 Two scenes with the same name

- **Parent / sub-features:** child of AMB-8800, children AMB-18200.1 (the pair), AMB-18200.2 (the user), AMB-18200.3 (limits)
- **What it does:** Keeps two scenes with one name apart in the user's list without renaming either.
- **Rules and edge cases:**
  - 1. Two scenes with one name stay two rows and the app never merges them.
  - 2. The app keeps each scene's own pack name beside the row so the user can tell them apart.
  - 3. The app never renames either scene.
  - 4. The app keeps each scene's own sound and its own volume apart.
  - 5. The app never shows a line about a shared name.
  - 6. The app keeps both rows in the list's own order, on the rule in AMB-8800.
  - 7. A user who plays one of the two hears that scene's own sound.
- **Data:** the scene names and their packs.
- **API and events:** none.
- **UI:** the scene list; states: same name.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-8800, AMB-11400.
- **Acceptance:**
  - [ ] Two rows.
  - [ ] Pack name beside each.
  - [ ] No renaming.
  - [ ] Volumes apart.
  - [ ] Own sound per row.
- **Test plan:** unit (name collision), manual script (add two scenes with the same name).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds scene names at commit 37105ab and no rule covers two scenes with one name.
- **Arabic and RTL:** The names keep their own direction.

### AMB-18201 A scene name the user gives twice

- **Parent / sub-features:** child of AMB-18200, children AMB-18201.1 (the name), AMB-18201.2 (the user), AMB-18201.3 (limits)
- **What it does:** Keeps a user's own scene name from being refused or quietly changed.
- **Rules and edge cases:**
  - 1. A name the user gives two of their own scenes is kept as typed and the app never refuses it.
  - 2. The app keeps each scene's own sound apart from the other's.
  - 3. The app never adds a number to the end of a name.
  - 4. The app never shows a line about a name being used.
  - 5. The app keeps a name with a space at its end as typed, on the rule in AMB-11400.
  - 6. The app keeps the user's own order of their scenes, on the rule in AMB-13300.
  - 7. A user who renames one of the two leaves the other's name as it was.
- **Data:** the user's own scene names.
- **API and events:** none.
- **UI:** the scene list; states: name given twice.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-18200, AMB-11400, AMB-13300.
- **Acceptance:**
  - [ ] Name kept as typed.
  - [ ] Sounds apart.
  - [ ] No number added.
  - [ ] No line shown.
  - [ ] Other name unchanged.
- **Test plan:** unit (user name duplicate), manual script (name two own scenes the same).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a user's own scene name given twice at commit 37105ab.
- **Arabic and RTL:** The name keeps the user's own script and direction.

### AMB-18202 Two scenes with one name in a session

- **Parent / sub-features:** child of AMB-18200, children AMB-18202.1 (the session), AMB-18202.2 (the record), AMB-18202.3 (limits)
- **What it does:** Keeps a session's own record clear about which of two scenes it played.
- **Rules and edge cases:**
  - 1. A session on one of two scenes with one name records that scene's own pack with it.
  - 2. The app keeps the scene's own sound playing and the app never switches to the other.
  - 3. The app never shows the name alone in the session's record.
  - 4. The app keeps the session's own length and its own volume.
  - 5. The app never shows a line about a shared name in a session.
  - 6. A user who changes the scene mid session hears the other scene's own sound, on the rule in AMB-8700.
  - 7. A record read later names the same scene the user played.
- **Data:** the session's own scene.
- **API and events:** none.
- **UI:** the session screen; states: one of two.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`, `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-18200, AMB-8700.
- **Acceptance:**
  - [ ] Pack recorded with the scene.
  - [ ] Own sound plays.
  - [ ] Record names the scene.
  - [ ] Length and volume kept.
  - [ ] Later read matches.
- **Test plan:** unit (scene identity in a record), manual script (run a session on each of the two scenes).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a session on one of two scenes with one name at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18203 A scene name that matches another app's scene

- **Parent / sub-features:** child of AMB-18200, children AMB-18203.1 (the pack), AMB-18203.2 (the list), AMB-18203.3 (limits)
- **What it does:** Keeps a pack's own scene from being confused with a scene the user already had.
- **Rules and edge cases:**
  - 1. A scene from a new pack with a name the user already has stays its own row and the app never replaces the older one.
  - 2. The app keeps the older scene's own volume and its own place.
  - 3. The app never shows the new scene as an update of the older one.
  - 4. The app keeps both pack names visible, on the rule in AMB-18200.
  - 5. The app never shows a line about a pack's name.
  - 6. A user who removes one pack leaves the other's scene in place.
  - 7. A pack that declares a scene with a name it already declared is refused in one line, on the rule in AMB-3300.
- **Data:** the pack's own scene names.
- **API and events:** none.
- **UI:** the scene list; states: two packs, one name.
- **Repo placement:** `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-18200, AMB-3300.
- **Acceptance:**
  - [ ] Two rows kept.
  - [ ] Older volume and place kept.
  - [ ] Not shown as an update.
  - [ ] Pack names visible.
  - [ ] One pack removed leaves the other.
- **Test plan:** unit (pack name collision), manual script (add a pack with a scene named like an existing one).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a pack scene named like an existing scene at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-18204 What two scenes with one name never do

- **Parent / sub-features:** child of AMB-18200, children AMB-18204.1 (no rename), AMB-18204.2 (no report), AMB-18204.3 (limits)
- **What it does:** Keeps a shared name from merging scenes, renaming them or reaching anyone else.
- **Rules and edge cases:**
  - 1. Two scenes with one name are never merged into one row or one sound.
  - 2. The app never renames a scene or adds a mark to its name to tell them apart.
  - 3. The app never reports which scenes a user keeps by name.
  - 4. The app never tells a focus partner the name of a user's scene, on the rule in AMB-3600.
  - 5. The app never removes one of the two for having a shared name.
  - 6. The app never plays one scene's sound for the other.
  - 7. The help states in one sentence that two scenes may share a name.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-18200, AMB-3600.
- **Acceptance:**
  - [ ] No merge.
  - [ ] No renaming.
  - [ ] Nothing reported.
  - [ ] Neither removed.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (keep two same named scenes and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what two scenes with one name may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
