# 06.71 Page designer: the first visit to an empty page

Repo checked at commit 01ccc63c. Template: `../00-entry-template.md`. Baseline read from the designer shell and the page list. Everything below is our design unless a Sources line says otherwise. The empty state for a page with no blocks is DSG-020 and the starter is DSG-100s; this covers what a reader sees before they make anything.

### DSG-7100 What an empty page shows

- **Parent / sub-features:** child of DSG-020, children DSG-7100.1 (text), DSG-7100.2 (actions), DSG-7100.3 (limits)
- **What it does:** Gives an empty page one short line and two ways to start, since a blank grid with nothing on it is a wall.
- **Rules and edge cases:**
  - 1. The page shows one line saying the page is empty and that blocks can be added, in the user's language.
  - 2. It offers two actions: add a block, and use a starter (DSG-100).
  - 3. The line is the only text on the page, and no tour, no tooltip sequence and no modal covers the grid.
  - 4. The line is gone as soon as the page has one block, and never comes back for that page.
  - 5. A test asserts the line and both actions appear on an empty page.
  - 6. A test asserts the line is gone after one block is added.
  - 7. A test asserts no modal or tour is rendered.
- **Data:** block count.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-020.
- **Acceptance:**
  - [ ] One line.
  - [ ] Two actions.
  - [ ] No tour or modal.
  - [ ] Gone after one block.
- **Test plan:** unit (empty state), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` empty page shows nothing.
- **Arabic and RTL:** The line is translated and the grid stays mirrored.

### DSG-7101 Adding the first block

- **Parent / sub-features:** child of DSG-7100, children DSG-7101.1 (insert), DSG-7101.2 (where), DSG-7101.3 (limits)
- **What it does:** Makes the first block land where a reader expects, since a block in a strange place is the first thing they judge.
- **Rules and edge cases:**
  - 1. The first block is added at the top left of the grid, which is the right side in a mirrored layout.
  - 2. The block picker opens at that position and closes after one pick.
  - 3. Adding the first block never asks the user to name the page first.
  - 4. A page with one block can be saved and left, and the block is there on return.
  - 5. A test asserts the first block lands at the grid origin in both directions.
  - 6. A test asserts the page saves with one block.
  - 7. A test asserts no naming step is required.
- **Data:** block position.
- **API and events:** none.
- **UI:** the block picker.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7100.
- **Acceptance:**
  - [ ] First block at the origin.
  - [ ] Picker closes after one pick.
  - [ ] No naming step.
  - [ ] Saved and restored.
- **Test plan:** unit (position), integration (save and return).
- **Sources:** our design.
- **Baseline:** `[ ]` position of a first block unstated.
- **Arabic and RTL:** The origin mirrors.

### DSG-7102 An empty page left alone

- **Parent / sub-features:** child of DSG-7100, children DSG-7102.1 (kept), DSG-7102.2 (list), DSG-7102.3 (limits)
- **What it does:** Keeps an empty page a page, since deleting something a reader made on purpose is not the app's call.
- **Rules and edge cases:**
  - 1. An empty page is kept as a page, and the app never deletes it for being empty.
  - 2. It appears in the page list with its name and an empty mark.
  - 3. Opening it later shows the same empty state, with the same two actions.
  - 4. A page is only removed when the user deletes it, and the confirmation names the page.
  - 5. A test asserts an empty page survives a week of no edits in a time-shifted test.
  - 6. A test asserts the list shows the empty mark.
  - 7. A test asserts nothing deletes a page except the user.
- **Data:** page list.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7100.
- **Acceptance:**
  - [ ] Empty page kept.
  - [ ] Empty mark in the list.
  - [ ] Same state on return.
  - [ ] Only the user deletes.
- **Test plan:** unit (no cleanup path), integration (list).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for an empty page.
- **Arabic and RTL:** The mark is a label, translated.

### DSG-7103 An empty page and the page's address

- **Parent / sub-features:** child of DSG-7100, children DSG-7103.1 (address), DSG-7103.2 (opening), DSG-7103.3 (limits)
- **What it does:** Keeps a link to an empty page working, since a link someone shared should not open a missing page.
- **Rules and edge cases:**
  - 1. An empty page has an address as soon as it exists, and the address does not change when blocks are added.
  - 2. Opening that address shows the empty state and never a not found page.
  - 3. An address for a page that was deleted shows a not found page that says the page was deleted, not that it never existed.
  - 4. No address is reused for another page.
  - 5. A test asserts an empty page's address resolves.
  - 6. A test asserts a deleted page's address does not resolve to another page.
  - 7. A test asserts the two not found messages differ.
- **Data:** page address.
- **API and events:** none.
- **UI:** the page and its not found page.
- **Repo placement:** designer shell, routes.
- **Dependencies:** DSG-7100.
- **Acceptance:**
  - [ ] Address from creation.
  - [ ] Empty page resolves.
  - [ ] Deleted page says deleted.
  - [ ] No address reuse.
- **Test plan:** integration (address resolution), unit (no reuse).
- **Sources:** our design.
- **Baseline:** `[ ]` address for an empty page unstated.
- **Arabic and RTL:** Not applicable.

### DSG-7104 What the first visit does not do

- **Parent / sub-features:** child of DSG-7100, children DSG-7104.1 (no auto content), DSG-7104.2 (wording), DSG-7104.3 (limits)
- **What it does:** Keeps the app from filling a page for the reader, since a page full of someone else's blocks is not theirs.
- **Rules and edge cases:**
  - 1. No block is added automatically, and no page arrives with content the user did not add.
  - 2. The app never suggests a layout, a template or a block on its own.
  - 3. The starter is offered, never applied, and applying it asks first (DSG-100 rule 2).
  - 4. No copy calls an empty page a draft, a scratch page or a good start.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts a new page has no blocks.
  - 7. A test asserts no suggestion path exists.
- **Data:** none.
- **API and events:** none.
- **UI:** the empty page.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-7100.
- **Acceptance:**
  - [ ] No automatic blocks.
  - [ ] No suggestions.
  - [ ] Starter asks first.
  - [ ] No cheerleading copy.
- **Test plan:** unit (new page), copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Not applicable.
