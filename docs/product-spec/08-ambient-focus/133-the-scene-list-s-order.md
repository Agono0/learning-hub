# 08.133 Ambient focus: the scene list's order

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. `soundscapePresetSchema` and `SOUNDSCAPE_CATALOG` in `packages/core/src/focus-soundscape.ts` fix the scenes and their order. A scene's name is AMB-11400 and its line is AMB-13100.

### AMB-13300 The order scenes are listed in

- **Parent / sub-features:** child of AMB-4000, children AMB-13300.1 (the order), AMB-13300.2 (the chosen one), AMB-13300.3 (limits)
- **What it does:** Keeps the scenes in the app's own order rather than one the app works out for a user.
- **Rules and edge cases:**
  - 1. Scenes show in the app's own order and the app never reorders them for a user.
  - 2. The chosen scene keeps its own place in the list and the app never moves it to the top.
  - 3. The app never sorts scenes by how often they are used.
  - 4. The app never hides a scene a user has not tried.
  - 5. The app never adds a scene to the list on the user's behalf.
  - 6. The app never shows a count beside a scene.
  - 7. The app never keeps a second order for a narrow screen.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene bar, the scene list.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-4000.
- **Acceptance:**
  - [ ] App's own order.
  - [ ] Chosen scene keeps its place.
  - [ ] No sorting by use.
  - [ ] Nothing hidden.
  - [ ] No counts.
- **Test plan:** unit (list order), visual check on a phone and a desktop.
- **Sources:** our design.
- **Baseline:** `[ ]` `soundscapePresetSchema` in `packages/core/src/focus-soundscape.ts` fixes the scenes and `SOUNDSCAPE_CATALOG` their order at commit 37105ab.
- **Arabic and RTL:** The list follows the device's direction.

### AMB-13301 A chosen scene marked in the list

- **Parent / sub-features:** child of AMB-13300, children AMB-13301.1 (the mark), AMB-13301.2 (the words), AMB-13301.3 (limits)
- **What it does:** Shows which scene is chosen with one mark and nothing that reads as a score.
- **Rules and edge cases:**
  - 1. A chosen scene carries one mark in its row and the app never shows a tick on another row.
  - 2. The mark sits at the row's own edge and the app never puts it over the scene's name.
  - 3. The app never shows a mark for the scene a session used last.
  - 4. The app never shows a mark on more than one scene.
  - 5. The app never uses a colour alone to show the chosen scene.
  - 6. The app never counts how often a scene is chosen.
  - 7. The app never shows a mark when no scene has been chosen, on the rule in AMB-12102.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-13300.
- **Acceptance:**
  - [ ] One mark.
  - [ ] At the row's edge.
  - [ ] Not for the last used scene.
  - [ ] Never colour alone.
  - [ ] No counts.
- **Test plan:** visual check of the list in both languages.
- **Sources:** our design.
- **Baseline:** `[ ]` no chosen scene mark exists at commit 37105ab.
- **Arabic and RTL:** The mark follows the row's own edge.

### AMB-13302 The list's first row

- **Parent / sub-features:** child of AMB-13300, children AMB-13302.1 (the first row), AMB-13302.2 (a session), AMB-13302.3 (limits)
- **What it does:** Keeps the app's own first scene from being read as the user's choice.
- **Rules and edge cases:**
  - 1. The first row is the app's own first scene and the app never marks it as chosen.
  - 2. A session started before a user chooses takes the app's own first scene, on the rule in AMB-12102.
  - 3. The app never shows a line about a default scene.
  - 4. The app never treats the first row as chosen and never shows its mark.
  - 5. A user who chooses another scene sees the mark move and the app never keeps two marks.
  - 6. The app never counts how often the first scene is used.
  - 7. The app never keeps the first scene as the user's own choice.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-13300.
- **Acceptance:**
  - [ ] First row unmarked.
  - [ ] Default used before a choice.
  - [ ] No line about a default.
  - [ ] One mark only.
  - [ ] Default not stored as a choice.
- **Test plan:** unit (chosen scene before and after a choice), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` `SOUNDSCAPE_CATALOG` lists its scenes in order at commit 37105ab and no chosen scene is stored.
- **Arabic and RTL:** Direction independent.

### AMB-13303 The order with the keyboard

- **Parent / sub-features:** child of AMB-13300, children AMB-13303.1 (the keys), AMB-13303.2 (the ends), AMB-13303.3 (limits)
- **What it does:** Lets a keyboard user move through the scenes in the order shown and stop at the ends.
- **Rules and edge cases:**
  - 1. A key moves to the next scene in the order shown and the app never skips one.
  - 2. At the last scene the next key does nothing and the app never wraps to the first.
  - 3. At the first scene the back key does nothing and the app never wraps to the last.
  - 4. The app never chooses a scene from a key that only moves and the app never starts a session from one.
  - 5. The chosen scene's mark is read by a screen reader with its row and the app never reads it twice.
  - 6. The app never keeps a second order for the keys, on the rule in AMB-13300.
  - 7. The app never counts key presses.
- **Data:** scenes.
- **API and events:** none.
- **UI:** the scene list, keyboard.
- **Repo placement:** soundscape.
- **Dependencies:** AMB-13300.
- **Acceptance:**
  - [ ] Next scene per key.
  - [ ] No wrap at the end.
  - [ ] No wrap at the start.
  - [ ] Moving never chooses.
  - [ ] Mark read once.
- **Test plan:** keyboard pass over the list.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/src/lib/shortcut-overrides.ts` carries the app's shortcuts at commit 37105ab and no scene list movement.
- **Arabic and RTL:** Keys follow the list's direction.

### AMB-13304 What the order never does

- **Parent / sub-features:** child of AMB-13300, children AMB-13304.1 (no settings), AMB-13304.2 (no report), AMB-13304.3 (limits)
- **What it does:** Keeps the order a fixed thing a user cannot change and the app never reports on.
- **Rules and edge cases:**
  - 1. A user cannot reorder scenes and the app never offers a way to.
  - 2. The app never keeps an order in the user's own settings.
  - 3. The app never sends an order anywhere.
  - 4. The app never shows the list in a different order on another device.
  - 5. The app never counts how often a scene is picked from the list.
  - 6. The app never shows the order in a session's record, on the rule in AMB-9100.
  - 7. The help states in one sentence that scenes appear in the app's own order.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-13300.
- **Acceptance:**
  - [ ] No reordering.
  - [ ] No order stored.
  - [ ] Nothing sent.
  - [ ] Same order on every device.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (order on two devices).
- **Sources:** our design.
- **Baseline:** `[ ]` `SOUNDSCAPE_CATALOG` fixes the order in code at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
