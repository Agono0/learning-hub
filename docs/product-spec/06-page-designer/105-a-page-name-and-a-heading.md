# 06.105 Page designer: a page's name and its first heading

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/`. A page's address is DSG-10100; the page list order is DSG-10800.

### DSG-10600 A page's name

- **Parent / sub-features:** child of DSG-6000, children DSG-10600.1 (where it shows), DSG-10600.2 (length), DSG-10600.3 (limits)
- **What it does:** Keeps a page's name in the app's own places and out of the page's blocks.
- **Rules and edge cases:**
  - 1. A page's name shows in the page list, in the page header and in a printed sheet's top line, and never inside the page's blocks.
  - 2. A name holds at most one hundred characters and one line, and the app cuts a longer name at the field's edge rather than saving it.
  - 3. The app never draws a page's name as a block, so deleting every block leaves the name as it was.
  - 4. Renaming a page never changes a block's words and never changes the page's address, on the rule in DSG-10100.
  - 5. A page with no name shows one line saying it is unnamed in the list, and the app never fills the name from the first block.
  - 6. Two pages may hold the same name, and the app never refuses a name for being taken.
  - 7. A name is the user's own words and never the app's, so no name is ever suggested.
- **Data:** page.
- **API and events:** none.
- **UI:** the page header, the page list.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-6000.
- **Acceptance:**
  - [ ] Name outside the blocks.
  - [ ] Hundred character cap.
  - [ ] No name block.
  - [ ] Rename leaves blocks alone.
  - [ ] No name filled from a block.
- **Test plan:** unit (rename a page, read the blocks), check the printed top line.
- **Sources:** our design.
- **Baseline:** `[ ]` the designer keeps a page's name and draws it in the header, and nothing ties the name to a block.
- **Arabic and RTL:** A name in Arabic reads right to left in the header and the list.

### DSG-10601 A heading as the page's first block

- **Parent / sub-features:** child of DSG-10600, children DSG-10601.1 (two titles), DSG-10601.2 (the list), DSG-10601.3 (limits)
- **What it does:** Lets a page carry a heading that reads as its title without the app merging the two.
- **Rules and edge cases:**
  - 1. A heading block at the top of a page draws as a heading and never replaces the page's name in the header.
  - 2. A reader of a shared page sees both the page's name and the heading, and the app never hides either.
  - 3. The app never copies a heading's words into the page's name and never offers to.
  - 4. A page whose heading differs from its name keeps both, and the app says nothing about the difference.
  - 5. The page list shows the page's name and never its first heading.
  - 6. A printed sheet shows the page's name at the top and the heading where the block stands, on the rule in DSG-9500.
  - 7. Deleting the heading leaves the page's name as it was, and the app does not promote the next block.
- **Data:** page, blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10600.
- **Acceptance:**
  - [ ] Heading never replaces the name.
  - [ ] Both shown to a reader.
  - [ ] No copy into the name.
  - [ ] List shows the name.
  - [ ] Deleting the heading changes nothing else.
- **Test plan:** unit (page with a heading and a different name), visual check of a shared page and a print.
- **Sources:** our design.
- **Baseline:** `[ ]` no heading block kind is tied to a page's name, and the header draws the name alone.
- **Arabic and RTL:** Both read right to left on an Arabic page.

### DSG-10602 A page renamed while shared

- **Parent / sub-features:** child of DSG-10600, children DSG-10602.1 (the reader), DSG-10602.2 (the address), DSG-10602.3 (limits)
- **What it does:** Keeps a shared page's reader seeing the name the owner gave it now.
- **Rules and edge cases:**
  - 1. A reader's copy shows the page's name as it stood when they opened the page, on the rule in DSG-10301.
  - 2. A reader who opens the page again sees the new name, and the app never sends a notice about the rename.
  - 3. The page's address does not change with its name, on the rule in DSG-10100, so a reader's link keeps working.
  - 4. The app never names a page after the reader who opened it and never adds a reader's name to the header.
  - 5. A printed sheet keeps the name it was printed with, on the rule in DSG-10103.
  - 6. The app never tells the owner that a reader saw the old name.
  - 7. A page renamed twice before a reader opens it shows the newest name to that reader.
- **Data:** page, shares.
- **API and events:** none.
- **UI:** the shared page.
- **Repo placement:** share route.
- **Dependencies:** DSG-10600.
- **Acceptance:**
  - [ ] Reader's copy keeps its name.
  - [ ] Fresh on reopen.
  - [ ] Address unchanged.
  - [ ] No reader name added.
  - [ ] No notice to the owner.
- **Test plan:** unit (rename while a reader's copy is open), check the reader's link after a rename.
- **Sources:** our design.
- **Baseline:** `[ ]` no share route exists.
- **Arabic and RTL:** Direction follows the page.

### DSG-10603 A page name in a long list

- **Parent / sub-features:** child of DSG-10600, children DSG-10603.1 (cutting), DSG-10603.2 (searching), DSG-10603.3 (limits)
- **What it does:** Keeps long names readable in the page list without the app writing a second, shorter name.
- **Rules and edge cases:**
  - 1. A long name in the list is cut with a mark at the row's edge, and the app never wraps it to a second row.
  - 2. A press on a page's row opens the page, where the header shows the name in full.
  - 3. The app never makes a short name from a long one and never shows initials in place of a name.
  - 4. The list's search matches a name from its first letters, on the rule in DSG-9402 for the page picker.
  - 5. The app never sorts the list by name length or by the day a name changed.
  - 6. A name in a script the list's font does not draw shows its letters as they are, and the app never substitutes another script.
  - 7. A page with no name shows the unnamed line and never an empty row.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page list.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-10600.
- **Acceptance:**
  - [ ] Cut with a mark.
  - [ ] Full name in the header.
  - [ ] No short names or initials.
  - [ ] Search by first letters.
  - [ ] Unnamed page has its line.
- **Test plan:** unit (list with a long name and an unnamed page), visual check on a phone.
- **Sources:** our design.
- **Baseline:** `[ ]` the page list draws names and nothing sets a cutting rule.
- **Arabic and RTL:** The list mirrors and names read right to left.

### DSG-10604 What a page's name does not carry

- **Parent / sub-features:** child of DSG-10600, children DSG-10604.1 (no dates), DSG-10604.2 (no marks), DSG-10604.3 (limits)
- **What it does:** Keeps the app from adding anything of its own to a page's name.
- **Rules and edge cases:**
  - 1. The app never adds a date, a number or a word to a name, and a second page of the same name keeps the name as the user wrote it.
  - 2. A name carries no mark for being shared, archived or edited, and those states show elsewhere.
  - 3. The app never draws a page's name in capitals and never adds a prefix such as draft.
  - 4. A name is never trimmed of its spaces by the app, and a name of spaces only is treated as no name.
  - 5. The app never renames a page after its address or its address after its name once the address is set.
  - 6. No copy says a page's name is unique, since two pages may hold one name.
  - 7. The help states in one sentence that a page's name shows in the list and the header and is the user's own words.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-10600.
- **Acceptance:**
  - [ ] Nothing added to a name.
  - [ ] No state marks.
  - [ ] No capitals or prefixes.
  - [ ] Spaces kept.
  - [ ] Behaviour stated.
- **Test plan:** copy review, unit (two pages of one name, a name of spaces).
- **Sources:** our design.
- **Baseline:** `[ ]` no naming rules exist.
- **Arabic and RTL:** The sentence is translated.
