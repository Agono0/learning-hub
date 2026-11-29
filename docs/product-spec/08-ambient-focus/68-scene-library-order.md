# 08.68 Ambient focus: the order and grouping of the scene library

Repo checked at commit 4ac509ef. Template: `../00-entry-template.md`. Baseline read from the scene library code and the scene count limits. Everything below is our design unless a Sources line says otherwise. Accessibility of the list is AMB-5000s in file 50; this covers how the list is ordered.

### AMB-6600 The default order of the scene list

- **Parent / sub-features:** child of AMB-4900, children AMB-6600.1 (order), AMB-6600.2 (groups), AMB-6600.3 (limits)
- **What it does:** Gives the list a stable order a user can learn, since a list that reshuffles is hard to use with a screen reader.
- **Rules and edge cases:**
  - 1. Installed scenes are listed first, ordered by the user's own arrangement, which starts as the order they installed them.
  - 2. Scenes available to install follow, ordered by name.
  - 3. The minimal scene always sits first in the installed group, since it cannot be removed (AMB-4902 rule 1).
  - 4. The list never reorders by use count, by how recently a scene was played or by any measure the app derives.
  - 5. A newly installed scene goes to the end of the installed group and is not moved to the front.
  - 6. A test asserts the order is install order and that the minimal scene is first.
  - 7. A test asserts a new install lands at the end.
- **Data:** scene list.
- **API and events:** none.
- **UI:** the scene library.
- **Repo placement:** scene library.
- **Dependencies:** AMB-4900.
- **Acceptance:**
  - [ ] Installed first, then available.
  - [ ] Minimal scene first.
  - [ ] Never reordered by use.
  - [ ] New installs at the end.
- **Test plan:** unit (order), integration (install then check position).
- **Sources:** our design.
- **Baseline:** `[ ]` no order rule.
- **Arabic and RTL:** Available scenes sort with locale collation.

### AMB-6601 Arranging the list by hand

- **Parent / sub-features:** child of AMB-6600, children AMB-6601.1 (move), AMB-6601.2 (storage), AMB-6601.3 (limits)
- **What it does:** Lets a user put the scenes they use most where they can reach them, since order is a personal choice.
- **Rules and edge cases:**
  - 1. A user can move an installed scene up or down in the list, and the move is saved.
  - 2. The arrangement is kept on the account, so it follows the user to a new device.
  - 3. The minimal scene cannot be moved from the top and its row states why.
  - 4. Removing a scene closes the gap without changing the relative order of the rest.
  - 5. Reinstalling a removed scene puts it back at the end rather than its old place, and the list states that once.
  - 6. A test asserts the arrangement follows the account and that the minimal scene cannot move.
  - 7. A test asserts a reinstalled scene lands at the end.
- **Data:** scene order.
- **API and events:** none.
- **UI:** move actions per row.
- **Repo placement:** scene library.
- **Dependencies:** AMB-6600.
- **Acceptance:**
  - [ ] Hand arrangement saved.
  - [ ] Follows the account.
  - [ ] Minimal scene fixed.
  - [ ] Reinstall lands at the end.
- **Test plan:** unit (move and remove), integration (two devices).
- **Sources:** our design.
- **Baseline:** `[ ]` no arrangement rule.
- **Arabic and RTL:** Move labels are translated.

### AMB-6602 Filtering the list by kind

- **Parent / sub-features:** child of AMB-6600, children AMB-6602.1 (filter), AMB-6602.2 (state), AMB-6602.3 (limits)
- **What it does:** Lets a user narrow a long list by the kind of sound, since a library of forty scenes is not browsable in one scroll.
- **Rules and edge cases:**
  - 1. The list can be filtered by kind, using the kinds the marketplace uses for scene packs, and one filter applies at a time.
  - 2. Filtering keeps the list's order and hides rows rather than regrouping them.
  - 3. The list states how many scenes matched and offers to clear the filter.
  - 4. An empty filter result states which filter produced it and never says the library is empty.
  - 5. The filter is not kept after the app closes, and the list returns to the full arrangement.
  - 6. A test asserts filtering keeps order and that the count is stated.
  - 7. A test asserts an empty result names the filter.
- **Data:** scene kinds.
- **API and events:** none.
- **UI:** a filter control.
- **Repo placement:** scene library.
- **Dependencies:** AMB-6600.
- **Acceptance:**
  - [ ] Filter by kind.
  - [ ] Order kept.
  - [ ] Count and clear.
  - [ ] Empty names the filter.
- **Test plan:** unit (filter), integration (filter to nothing).
- **Sources:** our design.
- **Baseline:** `[ ]` no filter rule.
- **Arabic and RTL:** Kind names are translated.

### AMB-6603 What the order never shows

- **Parent / sub-features:** child of AMB-6600, children AMB-6603.1 (no counts), AMB-6603.2 (no recommendations), AMB-6603.3 (limits)
- **What it does:** Keeps the library from becoming a ranking of scenes, since a ranking would imply the app knows what helps.
- **Rules and edge cases:**
  - 1. No row shows how many times a scene was played, how long it was played or when it was last played.
  - 2. The library never marks a scene as recommended, suggested or best for a time of day.
  - 3. There is no section of scenes the app thinks the user would like.
  - 4. No copy calls a scene popular, trending or a favourite of others.
  - 5. The app never infers a preference for a scene from session length or from the time of day.
  - 6. A test asserts no play count or last played field is rendered.
  - 7. A test asserts no recommendation section exists.
- **Data:** scene list.
- **API and events:** none.
- **UI:** the scene library.
- **Repo placement:** scene library.
- **Dependencies:** AMB-6600.
- **Acceptance:**
  - [ ] No play counts.
  - [ ] No recommendation marks.
  - [ ] No inferred preference.
  - [ ] No popularity wording.
- **Test plan:** unit (row fields), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no rule against counts.
- **Arabic and RTL:** Not applicable.

### AMB-6604 What the library does not promise

- **Parent / sub-features:** child of AMB-6600, children AMB-6604.1 (no sync claim), AMB-6604.2 (wording), AMB-6604.3 (limits)
- **What it does:** Keeps the order and the filter from being read as a recommendation or as a live sync feature.
- **Rules and edge cases:**
  - 1. No copy says the library learns the user's habits, adapts or improves over time.
  - 2. No copy says a filter is a curated selection.
  - 3. The arrangement follows the account, and no copy calls the library synced in a way that implies live updates between devices.
  - 4. There is no search field in the library, since the filter and the arrangement are enough, and the designer's block library search is a different feature (DSG-5900).
  - 5. The help states that scenes are ordered the way the user arranged them, in one sentence.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no learning or adapting claim and no search field.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-6600.
- **Acceptance:**
  - [ ] No learning claim.
  - [ ] No curated filter.
  - [ ] No live sync claim.
  - [ ] Arrangement stated.
- **Test plan:** copy review, unit (no search field).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
