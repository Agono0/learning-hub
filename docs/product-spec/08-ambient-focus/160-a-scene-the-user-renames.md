# 08.160 Ambient focus: a scene the user renames

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The scene list's order is AMB-13300 and a long scene name is AMB-11500. Scenes are read through `packages/core/src/focus-soundscape.ts`.

### AMB-16000 A scene the user renames

- **Parent / sub-features:** child of AMB-13300, children AMB-16000.1 (the name), AMB-16000.2 (the record), AMB-16000.3 (limits)
- **What it does:** Changes a scene's name without moving it, losing its sound or rewriting past sessions.
- **Rules and edge cases:**
  - 1. A renamed scene keeps its sound, its volume and its place in the list and the app never resets any of them.
  - 2. The app keeps earlier sessions under the name the scene had when they ran and the app never rewrites their records, on the rule in AMB-4200.
  - 3. The app shows the new name everywhere the scene appears and the app never shows the old one after a reload.
  - 4. The app never counts a rename as a new scene.
  - 5. The app never moves the scene in the list because of its new name, on the rule in AMB-13300.
  - 6. The app never shows a line about a renamed scene.
  - 7. The app keeps the user's habit link to the scene and the app never breaks it, on the rule in AMB-3300.
- **Data:** scenes.name changed for one row.
- **API and events:** PATCH `/api/focus/scenes/:id` with `name`.
- **UI:** the scene list and the session screen; states: old name, new name.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`, db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-13300, AMB-11500, AMB-4200.
- **Acceptance:**
  - [ ] Sound and volume kept.
  - [ ] Old records unchanged.
  - [ ] New name everywhere.
  - [ ] Place in the list kept.
  - [ ] Habit link kept.
- **Test plan:** unit (rename a scene), manual script (rename a scene and open an older session's record).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/focus-soundscape.ts` holds the scene shape at commit 37105ab and no rule covers renaming one.
- **Arabic and RTL:** The new name follows the list's direction and the app never reorders the list for a name in another direction.

### AMB-16001 A scene renamed to a name another scene uses

- **Parent / sub-features:** child of AMB-16000, children AMB-16001.1 (the name), AMB-16001.2 (the list), AMB-16001.3 (limits)
- **What it does:** Keeps two scenes from sharing one name in the list.
- **Rules and edge cases:**
  - 1. A scene cannot take a name another scene already has and the app never saves the rename.
  - 2. The app says in one line that the name is taken and the app never shows an error screen.
  - 3. The app keeps the scene's old name and its sound while the rename is refused.
  - 4. The app never merges the two scenes to settle a name.
  - 5. The app never renames the other scene to make room.
  - 6. The app never shows a line suggesting a different name.
  - 7. The app never counts a refused rename.
- **Data:** scenes.name unique per user.
- **API and events:** the rename endpoint refuses a taken name.
- **UI:** the scene list; states: saved, refused.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`, db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-16000, AMB-13300.
- **Acceptance:**
  - [ ] Rename refused.
  - [ ] One line shown.
  - [ ] Old name kept.
  - [ ] Scenes not merged.
  - [ ] Other scene unchanged.
- **Test plan:** unit (duplicate name), manual script (rename a scene to an existing name).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a duplicate scene name at commit 37105ab.
- **Arabic and RTL:** The refusal line is translated and the app never compares names by their direction.

### AMB-16002 A scene renamed on another device

- **Parent / sub-features:** child of AMB-16000, children AMB-16002.1 (the other device), AMB-16002.2 (this device), AMB-16002.3 (limits)
- **What it does:** Shows a scene's new name on every device without moving it or stopping a session.
- **Rules and edge cases:**
  - 1. A rename on another device shows here on the next load and the app never keeps the old name.
  - 2. A session running here keeps playing under the scene's new name and the app never restarts it.
  - 3. The app never moves the scene in this device's list for a rename, on the rule in AMB-5800.
  - 4. The app never asks the user to reload for a rename.
  - 5. The app never shows a line about another device.
  - 6. Two devices renaming one scene leave the later write and the app never keeps both.
  - 7. The app keeps this device's volume for the scene and the app never takes the other device's, on the rule in AMB-8000.
- **Data:** scenes.name read at the list's load.
- **API and events:** the scene write carries the device's own time.
- **UI:** the scene list; states: old name, new name.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`.
- **Dependencies:** AMB-16000, AMB-5800, AMB-8000.
- **Acceptance:**
  - [ ] New name here.
  - [ ] Session not restarted.
  - [ ] Place in the list kept.
  - [ ] Later write wins.
  - [ ] Own volume kept.
- **Test plan:** unit (remote rename), manual script (rename a scene on a second device).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a rename on another device at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16003 A scene renamed while a session uses it

- **Parent / sub-features:** child of AMB-16000, children AMB-16003.1 (the session), AMB-16003.2 (the record), AMB-16003.3 (limits)
- **What it does:** Keeps a running session's record clear when its scene is renamed mid-way.
- **Rules and edge cases:**
  - 1. A scene renamed during a session keeps playing and the app never stops or restarts it, on the rule in AMB-15700.
  - 2. The app records the session under the name the scene had when the session started and the app never splits the record.
  - 3. The app shows the new name on the session screen and the app never shows both names.
  - 4. The app never asks the user to restart for a rename.
  - 5. The app never counts a rename as an interruption.
  - 6. The app never shows a line about a renamed scene during a session.
  - 7. The app keeps the session's habit day marked under the scene the user linked, on the rule in AMB-3300.
- **Data:** the session row keeps the scene id and its name at the start.
- **API and events:** none.
- **UI:** the session screen; states: renamed mid-session.
- **Repo placement:** core soundscape `packages/core/src/focus-soundscape.ts`, db repo `packages/db/src/repos/focus-extras.ts`.
- **Dependencies:** AMB-16000, AMB-15700, AMB-3300.
- **Acceptance:**
  - [ ] Session keeps playing.
  - [ ] One record.
  - [ ] New name on screen.
  - [ ] No restart asked.
  - [ ] Habit day marked.
- **Test plan:** unit (rename during a session), manual script (rename a playing scene and read the record).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a rename during a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-16004 What a rename never does

- **Parent / sub-features:** child of AMB-16000, children AMB-16004.1 (no move), AMB-16004.2 (no report), AMB-16004.3 (limits)
- **What it does:** Keeps a rename from moving a scene, changing its sound or telling anyone about it.
- **Rules and edge cases:**
  - 1. A rename never changes a scene's sound, its volume or its length, on the rule in AMB-8700.
  - 2. The app never moves a scene in the list or marks it as new for a rename, on the rule in AMB-13300.
  - 3. The app never changes an earlier session's record for a rename, on the rule in AMB-4200.
  - 4. The app never reports a rename and never counts renames.
  - 5. The app never tells another person that a scene was renamed.
  - 6. The app never shows a line suggesting a shorter name, on the rule in AMB-11500.
  - 7. The help states in one sentence that renaming a scene keeps its sound and its records.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** AMB-16000, AMB-8700, AMB-4200.
- **Acceptance:**
  - [ ] Sound unchanged.
  - [ ] Place in the list kept.
  - [ ] Old records kept.
  - [ ] Nothing reported.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (rename a scene, open the record and the list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a rename may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
