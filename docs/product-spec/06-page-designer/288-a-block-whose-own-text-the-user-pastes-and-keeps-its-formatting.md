# 06.288 Page designer: a block whose own text the user pastes and keeps its formatting

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Text pasted from a spreadsheet is DSG-26700, text pasted from a chat app is DSG-27300, and text inside blocks is DSG-3400.

### DSG-28800 A block whose own text the user pastes and keeps its formatting

- **Parent / sub-features:** child of DSG-3400, children DSG-28800.1 (the paste), DSG-28800.2 (the reader), DSG-28800.3 (limits)
- **What it does:** Keeps the bold, the lists and the links a user pastes into a block, and never brings the other page's own style with them.
- **Rules and edge cases:**
  - 1. A paste keeps bold, italics, lists and links from the copied text, on the rule in DSG-3400.
  - 2. The app never brings the source page's own fonts or colours with a paste, on the rule in DSG-28804.
  - 3. A user who pastes from a document sees the same list structure they copied, on the rule in DSG-28800.
  - 4. The app never pastes a heading from another page as a block heading, on the rule in DSG-28804.
  - 5. A reader sees the pasted text in the block's own style, on the rule in DSG-28802.
  - 6. The app never pastes an image the copied text carried, on the rule in DSG-26200.
  - 7. A user who pastes text with a table in it sees the table arrive as its own block, on the rule in DSG-28801.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: pasted with formatting.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-3400.
- **Acceptance:**
  - [ ] Bold and lists kept.
  - [ ] No foreign fonts.
  - [ ] No foreign headings.
  - [ ] No images pasted.
  - [ ] Table becomes its own block.
- **Test plan:** unit (rich paste path), manual script (paste from a word processor and from a web page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers a paste that keeps its own formatting.
- **Arabic and RTL:** Pasted text keeps its own direction, and mixed text in one block follows the rule in DSG-6300.

### DSG-28801 A paste that carries more than the block can hold

- **Parent / sub-features:** child of DSG-28800, children DSG-28801.1 (the oversize paste), DSG-28801.2 (the reader), DSG-28801.3 (limits)
- **What it does:** Splits a paste that holds more than one block's worth of text into blocks the page can take, and never drops the end of it.
- **Rules and edge cases:**
  - 1. A paste longer than one block splits at its own headings and paragraphs, on the rule in DSG-28800.
  - 2. The app never drops the end of a long paste, on the rule in DSG-28804.
  - 3. A user who pastes a long document sees how many blocks it became, on the rule in DSG-28801.
  - 4. The app never pastes a whole document into one block, on the rule in DSG-28801.
  - 5. A reader sees the split blocks in the order they were pasted, on the rule in DSG-28802.
  - 6. The app never counts a split paste as many separate pastes, on the rule in DSG-28804.
  - 7. A user who undoes a long paste loses all of it at once, on the rule in DSG-28803.
- **Data:** the block's own text and the page's own blocks.
- **API and events:** none.
- **UI:** the block editor; states: long paste split.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-28800.
- **Acceptance:**
  - [ ] Splits at paragraphs.
  - [ ] Nothing dropped.
  - [ ] Count shown.
  - [ ] Order kept.
  - [ ] One undo removes all.
- **Test plan:** unit (long paste path), manual script (paste a ten page document).
- **Sources:** our design.
- **Baseline:** no rule covers a paste that carries more than the block can hold at commit 37105ab.
- **Arabic and RTL:** Direction follows each pasted run's own text.

### DSG-28802 A paste into a block two people are editing

- **Parent / sub-features:** child of DSG-28800, children DSG-28802.1 (the shared paste), DSG-28802.2 (the reader), DSG-28802.3 (limits)
- **What it does:** Keeps a paste into a block another person is typing in from overwriting their words, and never merges two pastes into one.
- **Rules and edge cases:**
  - 1. A paste into a block another person is typing in lands where the user's own cursor is, on the rule in DSG-7000.
  - 2. The app never overwrites the other person's own words with a paste, on the rule in DSG-28804.
  - 3. A user who pastes while the other person types sees both runs kept, on the rule in DSG-28802.
  - 4. The app never merges two pastes into one run of text, on the rule in DSG-28802.
  - 5. A reader sees the block after both people stop, on the rule in DSG-28800.
  - 6. The app never counts a shared paste as a conflict, on the rule in DSG-28804.
  - 7. A user whose connection drops mid paste sees it land whole or not at all, on the rule in DSG-28803.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: two editors.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-28800.
- **Acceptance:**
  - [ ] Lands at the cursor.
  - [ ] Nothing overwritten.
  - [ ] Both runs kept.
  - [ ] Pastes not merged.
  - [ ] Whole or nothing.
- **Test plan:** unit (shared paste path), manual script (paste into a block another editor is typing in).
- **Sources:** our design.
- **Baseline:** no rule covers a paste into a block two people are editing at commit 37105ab.
- **Arabic and RTL:** Direction follows each run's own text.

### DSG-28803 A paste the user undoes

- **Parent / sub-features:** child of DSG-28800, children DSG-28803.1 (the undo), DSG-28803.2 (the reader), DSG-28803.3 (limits)
- **What it does:** Takes back a paste in one step, and never leaves a half pasted block behind.
- **Rules and edge cases:**
  - 1. One undo takes back a whole paste, on the rule in DSG-28800.
  - 2. The app never leaves half of a paste in the block, on the rule in DSG-28804.
  - 3. A user who undoes a split paste sees all its blocks go, on the rule in DSG-28801.
  - 4. The app never takes back words the user typed before the paste, on the rule in DSG-28803.
  - 5. A reader sees the block as it was before the paste, on the rule in DSG-28802.
  - 6. The app never counts an undo as a new edit in the page's own history, on the rule in DSG-25600.
  - 7. A user who pastes again after an undo sees the new text arrive whole, on the rule in DSG-28800.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: paste undone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-28800.
- **Acceptance:**
  - [ ] One undo.
  - [ ] Nothing half pasted.
  - [ ] Split blocks all gone.
  - [ ] Earlier words kept.
  - [ ] New paste arrives whole.
- **Test plan:** unit (undo path), manual script (paste, undo, and compare the block).
- **Sources:** our design.
- **Baseline:** no rule covers a paste the user undoes at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own text.

### DSG-28804 What a paste never brings

- **Parent / sub-features:** child of DSG-28800, children DSG-28804.1 (the limits), DSG-28804.2 (the reader), DSG-28804.3 (limits)
- **What it does:** Keeps a paste a copy of words, and never a way for another page's own style or code to reach the block.
- **Rules and edge cases:**
  - 1. A paste never brings the source's own fonts or colours, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 2. A paste never brings a script or a hidden field, on the rule in DSG-28804.
  - 3. A paste never brings the source page's own links as anything but plain links, on the rule in DSG-6800.
  - 4. A paste never changes the block's own style, on the rule in DSG-9200.
  - 5. A paste never changes the page's own settings, on the rule in DSG-28804.
  - 6. A paste never brings a file the user did not copy, on the rule in DSG-26200.
  - 7. A paste never changes what a search finds in the block beyond the pasted words, on the rule in DSG-27900.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any paste.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-28800.
- **Acceptance:**
  - [ ] No foreign fonts.
  - [ ] No scripts.
  - [ ] Links plain.
  - [ ] Block style kept.
  - [ ] No extra files.
- **Test plan:** unit (no foreign style stored), manual script (paste from a styled web page and inspect the block).
- **Sources:** our design.
- **Baseline:** no rule covers what a paste never brings at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own text.
