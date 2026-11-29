# 06.91 Page designer: a block with nothing in it

Repo checked at commit 32dacb64. Template: `../00-entry-template.md`. Baseline read from the text block code and the designer shell. Everything below is our design unless a Sources line says otherwise. Text blocks are DSG-1100s and formatting is DSG-8700; this covers a block a user has added and not filled.

### DSG-9100 A block with no content

- **Parent / sub-features:** child of DSG-1100, children DSG-9100.1 (shows), DSG-9100.2 (save), DSG-9100.3 (limits)
- **What it does:** Keeps an empty block visible and editable, since a block a user added should not vanish.
- **Rules and edge cases:**
  - 1. An empty block keeps its place on the page and shows its own empty state inside its own size.
  - 2. The empty state is a line of placeholder text that is not saved as the block's content.
  - 3. The page saves with an empty block, and it is there on return.
  - 4. The app never removes an empty block on its own and never merges it with a neighbour.
  - 5. A test asserts the empty state renders.
  - 6. A test asserts the placeholder is not saved.
  - 7. A test asserts the block survives a save.
- **Data:** block, block text.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** text block, designer shell.
- **Dependencies:** DSG-1100
- **Acceptance:**
  - [ ] Place kept.
  - [ ] Placeholder not saved.
  - [ ] Saved and restored.
  - [ ] Never removed.
- **Test plan:** unit (save), integration (page).
- **Sources:** our design.
- **Baseline:** `[ ]` empty state unstated.
- **Arabic and RTL:** The placeholder is translated.

### DSG-9101 Typing into an empty block

- **Parent / sub-features:** child of DSG-9100, children DSG-9101.1 (focus), DSG-9101.2 (placeholder), DSG-9101.3 (limits)
- **What it does:** Keeps the first keystroke from being eaten by the placeholder.
- **Rules and edge cases:**
  - 1. Tapping or focusing an empty block puts the caret in it and the placeholder goes at once.
  - 2. The first character typed is kept and never dropped.
  - 3. Leaving the block with nothing typed brings the placeholder back.
  - 4. The app never inserts the placeholder text as content on focus or on blur.
  - 5. A test asserts the first character is kept.
  - 6. A test asserts the placeholder returns.
  - 7. A test asserts nothing is inserted.
- **Data:** block text.
- **API and events:** none.
- **UI:** the text block.
- **Repo placement:** text block.
- **Dependencies:** DSG-9100
- **Acceptance:**
  - [ ] Caret on focus.
  - [ ] First character kept.
  - [ ] Placeholder returns.
  - [ ] Never inserted.
- **Test plan:** unit (focus), integration (editor).
- **Sources:** our design.
- **Baseline:** `[ ]` no focus rule.
- **Arabic and RTL:** Not applicable.

### DSG-9102 A page of empty blocks

- **Parent / sub-features:** child of DSG-9100, children DSG-9102.1 (allowed), DSG-9102.2 (list), DSG-9102.3 (limits)
- **What it does:** Lets a user lay out a page before filling it, since building a shape first is a normal way to work.
- **Rules and edge cases:**
  - 1. A page may hold empty blocks only, and it saves and opens as any page does.
  - 2. The page list shows such a page with no warning and no empty mark beyond the block count.
  - 3. The app never fills an empty block with a suggestion or a sample text.
  - 4. The app never tells the user a page has empty blocks.
  - 5. A test asserts a page of empty blocks saves.
  - 6. A test asserts no suggestion appears.
  - 7. A test asserts no warning string exists.
- **Data:** block count.
- **API and events:** none.
- **UI:** the page grid and list.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-9100
- **Acceptance:**
  - [ ] Saves and opens.
  - [ ] No warning.
  - [ ] No suggestions.
  - [ ] No empty mark.
- **Test plan:** unit (save), integration (page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule for empty pages.
- **Arabic and RTL:** Not applicable.

### DSG-9103 An empty block on a shared page

- **Parent / sub-features:** child of DSG-9100, children DSG-9103.1 (visitor), DSG-9103.2 (size), DSG-9103.3 (limits)
- **What it does:** Keeps a visitor from seeing the owner's placeholder text, which is not content.
- **Rules and edge cases:**
  - 1. A visitor sees an empty block as its size with nothing in it, and never sees the placeholder text.
  - 2. The block keeps its size, so the page's shape is the same for the visitor as for the owner.
  - 3. The page never shows the visitor a note about the empty block.
  - 4. The app never hides an empty block from a visitor.
  - 5. A test asserts no placeholder for a visitor.
  - 6. A test asserts the size is kept.
  - 7. A test asserts no note appears.
- **Data:** block, block text.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** share route.
- **Dependencies:** DSG-9100
- **Acceptance:**
  - [ ] No placeholder for visitors.
  - [ ] Size kept.
  - [ ] No note.
  - [ ] Block not hidden.
- **Test plan:** integration (shared page), unit (render).
- **Sources:** our design.
- **Baseline:** `[ ]` shared empty state unstated.
- **Arabic and RTL:** Not applicable.

### DSG-9104 What an empty block does not do

- **Parent / sub-features:** child of DSG-9100, children DSG-9104.1 (no prompt), DSG-9104.2 (wording), DSG-9104.3 (limits)
- **What it does:** Keeps the app from nagging a user about a block they have not filled.
- **Rules and edge cases:**
  - 1. The app never prompts a user to fill an empty block and never marks it as needing attention.
  - 2. The page never states how many blocks are empty.
  - 3. No copy calls an empty block unfinished, a placeholder or a slot.
  - 4. The help states that a block can be left empty, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no prompt path exists.
  - 7. A test asserts no empty count is rendered.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-9100
- **Acceptance:**
  - [ ] No prompts.
  - [ ] No empty count.
  - [ ] No unfinished wording.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
