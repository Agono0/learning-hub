# 06.192 Page designer: a page pasted from another app

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Pasting a link into a block is DSG-10000 and the list of block kinds is DSG-8800. Blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-19200 A page pasted from another app

- **Parent / sub-features:** child of DSG-10000, children DSG-19200.1 (the paste), DSG-19200.2 (the page), DSG-19200.3 (limits)
- **What it does:** Keeps pasted text readable without carrying the other app's own styling into the page.
- **Rules and edge cases:**
  - 1. Pasted text arrives as the page's own text and the app never carries the other app's font or colour.
  - 2. The app keeps the pasted words and their own paragraph breaks.
  - 3. The app never keeps a picture from the paste on its own and the app never shows a broken one, on the rule in DSG-17801.
  - 4. The app never shows a line about a paste.
  - 5. The app keeps the paste in one block unless the user splits it.
  - 6. The app never pastes a block the app does not support, on the rule in DSG-18900.
  - 7. A paste of a table arrives as text and the app never turns it into a table block on its own.
- **Data:** the page's blocks.
- **API and events:** none.
- **UI:** the page screen; states: pasted.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-10000, DSG-8800, DSG-18900.
- **Acceptance:**
  - [ ] Page's own styling used.
  - [ ] Words and breaks kept.
  - [ ] No broken picture.
  - [ ] One block.
  - [ ] Table stays text.
- **Test plan:** unit (paste handling), manual script (paste text from another app into a page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` writes blocks at commit 37105ab and no rule covers pasted text.
- **Arabic and RTL:** Pasted text keeps its own direction inside the page's direction.

### DSG-19201 A paste that is very long

- **Parent / sub-features:** child of DSG-19200, children DSG-19201.1 (the length), DSG-19201.2 (the block), DSG-19201.3 (limits)
- **What it does:** Keeps a long paste in one block the user can still work with.
- **Rules and edge cases:**
  - 1. A very long paste arrives in one block and the app never splits it into several on its own.
  - 2. The app keeps the block's own scroll and its own place on the page.
  - 3. The app never cuts the paste short without telling the user.
  - 4. The app keeps the user's own cursor at the end of the paste.
  - 5. The app never shows a line about a long paste.
  - 6. The app records the paste in the page's history once, on the rule in DSG-2200.
  - 7. A user who undoes a paste gets the page as it was before it.
- **Data:** the block's own text.
- **API and events:** none.
- **UI:** the page screen; states: long paste.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19200, DSG-2200.
- **Acceptance:**
  - [ ] One block.
  - [ ] Nothing cut.
  - [ ] Cursor at the end.
  - [ ] One history entry.
  - [ ] Undo restores the page.
- **Test plan:** unit (long paste), manual script (paste a long document into one block).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a very long paste at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19202 A paste from a page the user copied

- **Parent / sub-features:** child of DSG-19200, children DSG-19202.1 (the copy), DSG-19202.2 (the paste), DSG-19202.3 (limits)
- **What it does:** Keeps a copy of one page from carrying its links and comments into another.
- **Rules and edge cases:**
  - 1. A paste copied from another page keeps its words and the app never carries the other page's comments, on the rule in DSG-2100.
  - 2. The app never carries a guest link from the copied page, on the rule in DSG-2900.
  - 3. The app keeps a link's own address as text and the app never makes it open on a press, on the rule in DSG-18300.
  - 4. The app never carries the other page's own name into the block.
  - 5. The app never shows a line about a copy.
  - 6. The app keeps the pasted text's own order.
  - 7. A user who pastes into a page they may not edit finds nothing changed, on the rule in DSG-18701.
- **Data:** the page's blocks.
- **API and events:** none.
- **UI:** the page screen; states: paste from a page.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19200, DSG-2100, DSG-2900.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] No comments carried.
  - [ ] No guest link carried.
  - [ ] Links stay text.
  - [ ] No change on a read only page.
- **Test plan:** unit (copy from a page), manual script (copy text from one page and paste it into another).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a paste from another page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19203 A paste the user undoes

- **Parent / sub-features:** child of DSG-19200, children DSG-19203.1 (the undo), DSG-19203.2 (the page), DSG-19203.3 (limits)
- **What it does:** Keeps an undone paste from leaving a part of itself behind.
- **Rules and edge cases:**
  - 1. An undone paste leaves the page as it was before it and the app never leaves a piece of the text.
  - 2. The app keeps the block's own place on the page.
  - 3. The app keeps the page's other blocks as they were.
  - 4. The app records the undo in the page's history once, on the rule in DSG-2200.
  - 5. The app never shows a line after an undo.
  - 6. The app keeps the user's own cursor where it was before the paste.
  - 7. A user who pastes again after an undo gets the whole text again.
- **Data:** none.
- **API and events:** none.
- **UI:** the page screen; states: paste undone.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-19200, DSG-2200.
- **Acceptance:**
  - [ ] Page restored.
  - [ ] No leftover text.
  - [ ] Place kept.
  - [ ] One history entry.
  - [ ] Paste again works.
- **Test plan:** unit (undo a paste), manual script (paste text and undo at once).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an undone paste at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-19204 What a paste never does

- **Parent / sub-features:** child of DSG-19200, children DSG-19204.1 (no styling), DSG-19204.2 (no report), DSG-19204.3 (limits)
- **What it does:** Keeps a paste from bringing styling, tracking or hidden text into a page.
- **Rules and edge cases:**
  - 1. A paste never carries the other app's styling, its fonts or its own colours.
  - 2. The app never carries a hidden link or a hidden character from a paste.
  - 3. The app never reports what a user pasted.
  - 4. The app never sends pasted text to another service.
  - 5. The app never pastes a picture from a clipboard without the user.
  - 6. The app never pastes a block that holds a script or a form.
  - 7. The help states in one sentence that pasted text arrives as the page's own text.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-19200.
- **Acceptance:**
  - [ ] No styling carried.
  - [ ] No hidden content.
  - [ ] Nothing reported.
  - [ ] No picture pasted alone.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (paste from a styled app and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a paste may not carry at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
