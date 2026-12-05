# 06.83 Page designer: finding text on a page

Repo checked at commit e8b2e70c. Template: `../00-entry-template.md`. Baseline read from the designer shell and the text block. Everything below is our design unless a Sources line says otherwise. Text blocks are DSG-1100s and search across pages is DSG-200s; this covers finding a word on one page.

### DSG-8300 Finding a word on the page

- **Parent / sub-features:** child of DSG-200, children DSG-8300.1 (open), DSG-8300.2 (matches), DSG-8300.3 (limits)
- **What it does:** Lets a user jump to a word on a long page, since scrolling to find one line is slow.
- **Rules and edge cases:**
  - 1. Find opens from a shortcut and from the page menu, and it holds one field.
  - 2. Matches are marked on the page and the view scrolls to the first one.
  - 3. The count states how many matches there are and which one is shown, in the user's digits.
  - 4. Find never changes the page and never selects text for editing.
  - 5. A test asserts matches are marked.
  - 6. A test asserts the count and the current match.
  - 7. A test asserts the page is unchanged.
- **Data:** block text.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-200.
- **Acceptance:**
  - [ ] Opens by shortcut and menu.
  - [ ] Matches marked.
  - [ ] Count and current match.
  - [ ] Page unchanged.
- **Test plan:** unit (match set), integration (find).
- **Sources:** our design.
- **Baseline:** `[ ]` no find on a page.
- **Arabic and RTL:** Count uses locale digits; marks mirror.

### DSG-8301 What find searches

- **Parent / sub-features:** child of DSG-8300, children DSG-8301.1 (text), DSG-8301.2 (not searched), DSG-8301.3 (limits)
- **What it does:** States what is searched, so a user is not surprised by a match in a place they cannot see.
- **Rules and edge cases:**
  - 1. Find searches the text inside blocks on the page that is open.
  - 2. Find does not search a block's settings, a page name, another page or a note.
  - 3. Find searches text that is drawn, so a block not yet drawn is still searched and a match in it brings the block into view.
  - 4. Find never searches a block's hidden content, since a block on this page has none.
  - 5. A test asserts a settings value is not matched.
  - 6. A test asserts another page is not searched.
  - 7. A test asserts a match in an undrawn block is found.
- **Data:** block text.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8300.
- **Acceptance:**
  - [ ] Page text only.
  - [ ] No settings or other pages.
  - [ ] Undrawn blocks searched.
  - [ ] Match scrolls into view.
- **Test plan:** unit (scope), integration (long page).
- **Sources:** our design.
- **Baseline:** `[ ]` scope unstated.
- **Arabic and RTL:** Not applicable.

### DSG-8302 Matching in a right to left page

- **Parent / sub-features:** child of DSG-8300, children DSG-8302.1 (direction), DSG-8302.2 (digits), DSG-8302.3 (limits)
- **What it does:** Keeps find working the same way in a mirrored layout and with Arabic text.
- **Rules and edge cases:**
  - 1. Find matches text in its own direction, so an Arabic word matches an Arabic word and a Latin word matches a Latin word.
  - 2. A search for a number matches the digits as drawn, so a user typing locale digits finds locale digits.
  - 3. The field itself mirrors, and the marks follow the text's direction.
  - 4. Find never normalises a word to another script.
  - 5. A test asserts an Arabic word matches.
  - 6. A test asserts locale digits match.
  - 7. A test asserts no script normalisation occurs.
- **Data:** block text.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8300.
- **Acceptance:**
  - [ ] Matches per direction.
  - [ ] Locale digits match.
  - [ ] Field mirrors.
  - [ ] No normalisation.
- **Test plan:** unit (matching), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` direction rules unstated.
- **Arabic and RTL:** Field and marks mirror.

### DSG-8303 Find with no matches

- **Parent / sub-features:** child of DSG-8300, children DSG-8303.1 (message), DSG-8303.2 (no suggestions), DSG-8303.3 (limits)
- **What it does:** Says there is no match without guessing what the user meant.
- **Rules and edge cases:**
  - 1. A search with no match states that the page holds no match for the word.
  - 2. The page does not move and no block is marked.
  - 3. The app never offers a similar word, a correction or a search on other pages.
  - 4. The field keeps what the user typed, so they can change it.
  - 5. A test asserts the message.
  - 6. A test asserts the page does not move.
  - 7. A test asserts no suggestion path exists.
- **Data:** block text.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer shell.
- **Dependencies:** DSG-8300.
- **Acceptance:**
  - [ ] Message shown.
  - [ ] Page still.
  - [ ] No suggestions.
  - [ ] Text kept.
- **Test plan:** unit (no match), integration (find).
- **Sources:** our design.
- **Baseline:** `[ ]` no match message unstated.
- **Arabic and RTL:** The message is translated.

### DSG-8304 What find does not promise

- **Parent / sub-features:** child of DSG-8300, children DSG-8304.1 (no replace), DSG-8304.2 (wording), DSG-8304.3 (limits)
- **What it does:** Keeps find from growing into a replace tool nobody asked for.
- **Rules and edge cases:**
  - 1. There is no replace, no replace all and no way to edit from the find field.
  - 2. Find never records what was searched and keeps no history of searches.
  - 3. No copy calls find a search across the user's pages.
  - 4. The help states that find searches the open page, in one sentence.
  - 5. Wording is checked by the prohibited terms test used in this folder.
  - 6. A test asserts no replace path exists.
  - 7. A test asserts no search history store exists.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-8300.
- **Acceptance:**
  - [ ] No replace.
  - [ ] No search history.
  - [ ] Not called a global search.
  - [ ] Scope stated.
- **Test plan:** copy review, unit (no path).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** The sentence is translated.
