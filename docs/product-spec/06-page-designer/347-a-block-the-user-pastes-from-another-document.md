# 06.347 Page designer: a block the user pastes from another document

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Formatting inside a text block is DSG-31700, a block copied out as plain text is DSG-31100, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-34700 A block the user pastes from another document

- **Parent / sub-features:** child of DSG-31700, children DSG-34700.1 (the paste), DSG-34700.2 (the user), DSG-34700.3 (limits)
- **What it does:** Brings pasted text into a block with its own headings and lists kept, and never brings the other document's styling with it.
- **Rules and edge cases:**
  - 1. A user pastes text and its headings and lists are kept, on the rule in DSG-31700.
  - 2. The app never brings the other document's own styling, on the rule in DSG-34704.
  - 3. A user who pastes sees what came in plain words, on the rule in DSG-34700.
  - 4. The app never changes the pasted words to fit the block, on the rule in DSG-34700.
  - 5. A user who looks sees the page's own styling, on the rule in DSG-34702.
  - 6. The app never counts a paste as a new block, on the rule in DSG-34704.
  - 7. A user who pastes again sees the second paste kept apart from the first, on the rule in DSG-34701.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: pasted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-31700.
- **Acceptance:**
  - [ ] Structure kept.
  - [ ] Foreign styling dropped.
  - [ ] What came in stated.
  - [ ] Words kept.
  - [ ] Page styling kept.
- **Test plan:** unit (paste path), manual script (paste from a document with headings and a list).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` stores page blocks at commit 37105ab and no rule covers pasting from another document.
- **Arabic and RTL:** The pasted text takes the page's own direction, and numbers inside it keep theirs.

### DSG-34701 A paste that brings a picture with it

- **Parent / sub-features:** child of DSG-34700, children DSG-34701.1 (the picture), DSG-34701.2 (the user), DSG-34701.3 (limits)
- **What it does:** Keeps a pasted picture in the block when it comes from the user's own device, and never keeps one it cannot read.
- **Rules and edge cases:**
  - 1. A pasted picture from the user's own device is kept, on the rule in DSG-31700.
  - 2. The app never keeps a picture it cannot read, on the rule in DSG-34704.
  - 3. A user who pastes a picture it cannot read sees one plain line, on the rule in DSG-34701.
  - 4. The app never changes the block's own text for a picture, on the rule in DSG-34701.
  - 5. A user who looks sees the picture where they pasted it, on the rule in DSG-34700.
  - 6. The app never counts a refused picture as a paste, on the rule in DSG-34704.
  - 7. A user who pastes a picture and its words sees both kept, on the rule in DSG-34701.
- **Data:** the block's own text and pictures.
- **API and events:** none.
- **UI:** the block editor; states: picture pasted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34700.
- **Acceptance:**
  - [ ] Picture kept.
  - [ ] Unreadable refused.
  - [ ] Line shown.
  - [ ] Text kept.
  - [ ] Words with a picture kept.
- **Test plan:** unit (picture path), manual script (paste a picture and some text together).
- **Sources:** our design.
- **Baseline:** no rule covers a paste that brings a picture at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-34702 A paste of a very long document

- **Parent / sub-features:** child of DSG-34700, children DSG-34702.1 (the length), DSG-34702.2 (the user), DSG-34702.3 (limits)
- **What it does:** Splits a very long paste into blocks the page can hold, and never drops the end of it.
- **Rules and edge cases:**
  - 1. A very long paste is split into blocks, on the rule in DSG-31700.
  - 2. The app never drops the end of a long paste, on the rule in DSG-34704.
  - 3. A user who pastes sees how many blocks it became, on the rule in DSG-34702.
  - 4. The app never changes the pasted words to fit a block, on the rule in DSG-34702.
  - 5. A user who reads the last block sees the document's own end, on the rule in DSG-34700.
  - 6. The app never counts a split as a lost paste, on the rule in DSG-34704.
  - 7. A user who undoes it sees the page as before in one step, on the rule in DSG-34702.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: long paste split.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34700.
- **Acceptance:**
  - [ ] Split into blocks.
  - [ ] Nothing dropped.
  - [ ] Count shown.
  - [ ] Words kept.
  - [ ] One step undo.
- **Test plan:** unit (long path), manual script (paste ten pages of text).
- **Sources:** our design.
- **Baseline:** no rule covers a very long paste at commit 37105ab.
- **Arabic and RTL:** The split follows the text's own direction.

### DSG-34703 A paste the user wants as plain words

- **Parent / sub-features:** child of DSG-34700, children DSG-34703.1 (the plain paste), DSG-34703.2 (the user), DSG-34703.3 (limits)
- **What it does:** Lets a user paste with no headings and lists kept, and never leaves the structure behind without saying so.
- **Rules and edge cases:**
  - 1. A user pastes as plain words with no structure kept, on the rule in DSG-31100.
  - 2. The app never leaves structure behind without saying so, on the rule in DSG-34704.
  - 3. A user who pastes plainly sees one plain line that the structure went, on the rule in DSG-34703.
  - 4. The app never changes the pasted words to plain, on the rule in DSG-34703.
  - 5. A user who looks sees the words as they were, on the rule in DSG-34700.
  - 6. The app never counts a plain paste as a lost paste, on the rule in DSG-34704.
  - 7. A user who pastes again with structure sees it kept, on the rule in DSG-34703.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the block editor; states: plain paste.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34700.
- **Acceptance:**
  - [ ] Plain paste works.
  - [ ] Loss stated.
  - [ ] Line shown.
  - [ ] Words kept.
  - [ ] Structured paste still works.
- **Test plan:** unit (plain path), manual script (paste with structure off).
- **Sources:** our design.
- **Baseline:** no rule covers a plain paste at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-34704 What a paste never changes

- **Parent / sub-features:** child of DSG-34700, children DSG-34704.1 (the limits), DSG-34704.2 (the user), DSG-34704.3 (limits)
- **What it does:** Keeps a paste a change to one block's text, and never a change to the page's styling, its tokens or another block.
- **Rules and edge cases:**
  - 1. A paste never changes the page's own tokens, on the rule in DSG-28200.
  - 2. A paste never changes another block's own text, on the rule in DSG-34704.
  - 3. A paste never changes the page's own order, on the rule in DSG-34704.
  - 4. A paste never changes the block's own kind, on the rule in DSG-28600.
  - 5. A paste never changes the page's own name or address, on the rule in DSG-34704.
  - 6. A paste never changes the other document the user copied from, on the rule in DSG-34704.
  - 7. A paste never changes what a reader's own search finds, on the rule in DSG-34704.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any paste.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for page blocks.
- **Dependencies:** DSG-34700.
- **Acceptance:**
  - [ ] Tokens kept.
  - [ ] Other blocks kept.
  - [ ] Order kept.
  - [ ] Kind kept.
  - [ ] Source untouched.
- **Test plan:** unit (no stored change), manual script (paste into a block and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a paste never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
