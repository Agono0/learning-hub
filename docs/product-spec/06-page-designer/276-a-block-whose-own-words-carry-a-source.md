# 06.276 Page designer: a block whose own words carry a source

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block that holds a quotation is DSG-13300, a block that holds a list of links is DSG-14000, and the block's own text lives in `packages/db/src/repos/canvas.ts`.

### DSG-27600 A block whose own words carry a source

- **Parent / sub-features:** child of DSG-13300, children DSG-27600.1 (the source), DSG-27600.2 (the user), DSG-27600.3 (limits)
- **What it does:** Lets a user add a source line under words they quote, and never writes a source the user did not give.
- **Rules and edge cases:**
  - 1. A source line sits under the words it belongs to in the same block, on the rule in DSG-13300.
  - 2. The app never writes a source for words the user did not give one for, on the rule in DSG-27604.
  - 3. A user who adds a source sees it in the block before saving, on the rule in DSG-27600.
  - 4. The app never fetches the page a source names, on the rule in DSG-27604.
  - 5. A user who edits a source sees the words it belongs to stay as they were, on the rule in DSG-27600.
  - 6. The app never counts a source line as part of the quoted words, on the rule in DSG-27604.
  - 7. A user who adds a source with a link sees the link work in the page, on the rule in DSG-14000.
- **Data:** the block's own text and its source line.
- **API and events:** none.
- **UI:** the block editor; states: source added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-13300.
- **Acceptance:**
  - [ ] Source under the words.
  - [ ] Nothing invented.
  - [ ] Seen before saving.
  - [ ] Nothing fetched.
  - [ ] Link works.
- **Test plan:** unit (source path), manual script (quote a sentence and add a source line).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a block's own text at commit 37105ab and no rule covers a source line under quoted words.
- **Arabic and RTL:** A source line in either direction sits under the words in the block's own direction, and a Latin source inside a right to left line keeps its own order.

### DSG-27601 A source the user cannot verify

- **Parent / sub-features:** child of DSG-27600, children DSG-27601.1 (the unverified), DSG-27601.2 (the user), DSG-27601.3 (limits)
- **What it does:** Marks a source the user says they could not check, and never presents it as checked.
- **Rules and edge cases:**
  - 1. A source the user marks as unchecked carries that mark in the block, on the rule in DSG-27600.
  - 2. The app never presents an unchecked source as a checked one, on the rule in DSG-27604.
  - 3. A user who marks a source unchecked sees the mark in their own view, on the rule in DSG-27601.
  - 4. The app never removes the mark without the user saying so, on the rule in DSG-27601.
  - 5. A user who checks the source later removes the mark in one step, on the rule in DSG-27600.
  - 6. The app never checks a source by fetching it, on the rule in DSG-27604.
  - 7. A guest who reads an unchecked source sees the mark, on the rule in DSG-27601.
- **Data:** the block's own source line.
- **API and events:** none.
- **UI:** the block editor; states: source unchecked.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27600.
- **Acceptance:**
  - [ ] Mark shown.
  - [ ] Nothing presented as checked.
  - [ ] Mark kept until removed.
  - [ ] One step to remove.
  - [ ] Guests see the mark.
- **Test plan:** unit (unchecked path), manual script (add a source and mark it unchecked).
- **Sources:** our design.
- **Baseline:** no rule covers a source the user cannot verify at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27602 A source that points at another page

- **Parent / sub-features:** child of DSG-27600, children DSG-27602.1 (the inner source), DSG-27602.2 (the user), DSG-27602.3 (limits)
- **What it does:** Points a source at a block in another page of the same workspace, and never breaks the source when that page changes.
- **Rules and edge cases:**
  - 1. A source can point at a block in another page, on the rule in DSG-27600.
  - 2. The app never breaks a source when the other page's own title changes, on the rule in DSG-27602.
  - 3. A user who opens a source that points at a page lands on the block, on the rule in DSG-20100.
  - 4. The app never changes the quoted words when the other page changes, on the rule in DSG-27604.
  - 5. A user whose source page is deleted sees the source marked plainly, on the rule in DSG-27602.
  - 6. The app never shows a source pointing at a page the guest cannot open, on the rule in DSG-27602.
  - 7. A user who moves the block a source points at keeps the source working, on the rule in DSG-27600.
- **Data:** the block's own source line.
- **API and events:** none.
- **UI:** the block editor; states: inner source.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27600.
- **Acceptance:**
  - [ ] Source survives a rename.
  - [ ] Lands on the block.
  - [ ] Words kept.
  - [ ] Deleted page marked.
  - [ ] Moved block still found.
- **Test plan:** unit (inner source path), manual script (point a source at a block and rename its page).
- **Sources:** our design.
- **Baseline:** no rule covers a source that points at another page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27603 A source added to words from another app

- **Parent / sub-features:** child of DSG-27600, children DSG-27603.1 (the pasted source), DSG-27603.2 (the user), DSG-27603.3 (limits)
- **What it does:** Keeps a source line the user pastes with the words it came with, and never takes the pasted app's own words for a source.
- **Rules and edge cases:**
  - 1. A pasted source line stays with the words it came with, on the rule in DSG-4300.
  - 2. The app never treats a pasted app's own footer as a source, on the rule in DSG-27604.
  - 3. A user who pastes words and a source sees both in the block, on the rule in DSG-27603.
  - 4. The app never links a pasted source to the app it came from, on the rule in DSG-27604.
  - 5. A user who pastes only the words gets no source line, on the rule in DSG-27600.
  - 6. The app never counts a pasted source as checked, on the rule in DSG-27601.
  - 7. A user who edits a pasted source sees the words stay as they were, on the rule in DSG-27603.
- **Data:** the block's own text and its source line.
- **API and events:** none.
- **UI:** the block editor; states: source pasted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27600.
- **Acceptance:**
  - [ ] Source kept with its words.
  - [ ] Nothing taken from a footer.
  - [ ] Both in the block.
  - [ ] No app link.
  - [ ] Words only means no source.
- **Test plan:** unit (paste path), manual script (paste a quote and its source from another app).
- **Sources:** our design.
- **Baseline:** no rule covers a source added to words from another app at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27604 What a source never changes

- **Parent / sub-features:** child of DSG-27600, children DSG-27604.1 (the limits), DSG-27604.2 (the user), DSG-27604.3 (limits)
- **What it does:** Keeps a source a line under words, and never a change to the words, the page's own layout, or another block.
- **Rules and edge cases:**
  - 1. A source never changes the quoted words, on the rule in DSG-27600.
  - 2. A source never changes the block's own place or size, on the rule in DSG-27600.
  - 3. A source never changes the page's own layout or its reading order, on the rule in `packages/db/src/repos/canvas.ts`.
  - 4. A source never changes another block's own text, on the rule in DSG-13300.
  - 5. A source never fetches or stores the page it names, on the rule in DSG-27604.
  - 6. A source never changes what a guest sees beyond the line itself, on the rule in DSG-27601.
  - 7. A source never changes the page's own history beyond one entry, on the rule in DSG-27604.
- **Data:** none.
- **API and events:** none.
- **UI:** the block editor; states: any source.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own text.
- **Dependencies:** DSG-27600.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Place kept.
  - [ ] Layout kept.
  - [ ] Nothing fetched.
  - [ ] One history entry.
- **Test plan:** unit (no stored change beyond the line), manual script (add a source and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a source never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
