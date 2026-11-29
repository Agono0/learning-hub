# 08.90 Ambient focus: the order of the scene list

Repo checked at commit 32dacb64. Template: `../00-entry-template.md`. Baseline read from the scene list and the local store. Everything below is our design unless a Sources line says otherwise. Scenes are AMB-5000s and the scene level is AMB-7800s; this covers how the list is ordered.

### AMB-8800 The order of the scene list

- **Parent / sub-features:** child of AMB-5000, children AMB-8800.1 (order), AMB-8800.2 (changes), AMB-8800.3 (limits)
- **What it does:** Gives the scene list one order, since a list that moves is hard to use with a thumb.
- **Rules and edge cases:**
  - 1. The scene list is ordered by when each scene was added, oldest first.
  - 2. Adding a scene puts it at the end, and nothing else moves.
  - 3. Removing a scene does not reorder the rest.
  - 4. The app never reorders the list by how often a scene was played.
  - 5. A test asserts a new scene goes to the end.
  - 6. A test asserts a removal keeps the order.
  - 7. A test asserts no play count ordering.
- **Data:** scene added time.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** scene list.
- **Dependencies:** AMB-5000
- **Acceptance:**
  - [ ] Oldest first.
  - [ ] New at the end.
  - [ ] Removal keeps order.
  - [ ] No play count.
- **Test plan:** unit (order), integration (list).
- **Sources:** our design.
- **Baseline:** `[ ]` order unstated.
- **Arabic and RTL:** The list mirrors.

### AMB-8801 Moving a scene in the list

- **Parent / sub-features:** child of AMB-8800, children AMB-8801.1 (move), AMB-8801.2 (kept), AMB-8801.3 (limits)
- **What it does:** Lets a user put the scenes they use first, since the order is theirs.
- **Rules and edge cases:**
  - 1. A user can move a scene in the list, and the order is kept for later sessions.
  - 2. Moving a scene never changes the scene, its level or its files.
  - 3. The order is kept on the device and is not synced.
  - 4. The app never moves a scene on the user's behalf after a play.
  - 5. A test asserts the order is kept.
  - 6. A test asserts the level is unchanged.
  - 7. A test asserts no automatic move.
- **Data:** scene order.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** scene list.
- **Dependencies:** AMB-8800
- **Acceptance:**
  - [ ] Move works.
  - [ ] Order kept.
  - [ ] Nothing else changes.
  - [ ] Never automatic.
- **Test plan:** unit (move), integration (restart).
- **Sources:** our design.
- **Baseline:** `[ ]` no move rule.
- **Arabic and RTL:** The list mirrors.

### AMB-8802 A scene the app can no longer play

- **Parent / sub-features:** child of AMB-8800, children AMB-8802.1 (mark), AMB-8802.2 (place), AMB-8802.3 (limits)
- **What it does:** Keeps a broken scene in its place with a mark, rather than vanishing from a list a user arranged.
- **Rules and edge cases:**
  - 1. A scene that cannot play keeps its place and carries the mark (AMB-8103).
  - 2. The app never removes it from the list on its own.
  - 3. The user can remove it, and the removal asks nothing.
  - 4. The list never hides it and never moves it to the end.
  - 5. A test asserts the place is kept.
  - 6. A test asserts the mark.
  - 7. A test asserts nothing is removed automatically.
- **Data:** scene state.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** scene list.
- **Dependencies:** AMB-8800
- **Acceptance:**
  - [ ] Place kept.
  - [ ] Marked.
  - [ ] Removable.
  - [ ] Never removed automatically.
- **Test plan:** unit (mark), integration (list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for a broken scene.
- **Arabic and RTL:** The mark is translated.

### AMB-8803 The scene list with one scene

- **Parent / sub-features:** child of AMB-8800, children AMB-8803.1 (single), AMB-8803.2 (no move), AMB-8803.3 (limits)
- **What it does:** Keeps a single scene from showing controls that do nothing.
- **Rules and edge cases:**
  - 1. A list with one scene shows it with no move control, since there is nowhere to move it.
  - 2. The list still offers adding another scene.
  - 3. The app never hides the single scene and never shows an empty list instead.
  - 4. The app never pads the list to look fuller.
  - 5. A test asserts no move control with one scene.
  - 6. A test asserts the add action.
  - 7. A test asserts no padding.
- **Data:** scene count.
- **API and events:** none.
- **UI:** the scene list.
- **Repo placement:** scene list.
- **Dependencies:** AMB-8800
- **Acceptance:**
  - [ ] No move control.
  - [ ] Add action shown.
  - [ ] Scene shown.
  - [ ] No padding.
- **Test plan:** unit (single), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for one scene.
- **Arabic and RTL:** Not applicable.

### AMB-8804 What the scene order does not promise

- **Parent / sub-features:** child of AMB-8800, children AMB-8804.1 (no grouping), AMB-8804.2 (wording), AMB-8804.3 (limits)
- **What it does:** Keeps the list from growing folders, groups or a recommended scene.
- **Rules and edge cases:**
  - 1. The list has no folders, groups, tags or favourites.
  - 2. The app never recommends a scene or marks one as suggested.
  - 3. No copy calls the list a library, a collection or a sound pack.
  - 4. The help states that a user can move a scene and that the order is kept, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no grouping field exists.
  - 7. A test asserts no recommendation path exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-8800
- **Acceptance:**
  - [ ] No folders.
  - [ ] No recommendations.
  - [ ] No library wording.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no field).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
