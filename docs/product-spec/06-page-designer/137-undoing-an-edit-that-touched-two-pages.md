# 06.137 Page designer: undoing an edit that touched two pages

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Page and block rows are written through `packages/db/src/repos/canvas.ts`. The copy of a block is DSG-13100 and the page list is DSG-13000.

### DSG-13700 An edit undone on the page it was made

- **Parent / sub-features:** child of DSG-4000, children DSG-13700.1 (the undo), DSG-13700.2 (the page), DSG-13700.3 (limits)
- **What it does:** Takes back the last change to a page when the user asks, with the page showing what it showed before the change.
- **Rules and edge cases:**
  - 1. An undo takes back the last change and the app never takes back an older one while a newer one stands.
  - 2. The app puts the page back as it stood before the change, including a block's place in the page.
  - 3. An undo after a change the app made on its own, such as a block's appearance from tokens, takes back that change too.
  - 4. The app never undoes a change the user made on another page, on the rule in DSG-13701.
  - 5. An undo on a page the user has closed and opened again works the same way.
  - 6. The app keeps the page's own text as the user typed it and never re-derives it from a saved version.
  - 7. The app never shows a line after an undo.
- **Data:** an edit stack kept with the open page, no column, memory only.
- **API and events:** none; the app sends the page as it stands after the undo.
- **UI:** the page body; states: change made, undone, nothing left to undo (the key does nothing).
- **Repo placement:** core page module `packages/core/src/canvas/` (new), web page canvas route (path unknown at 37105ab).
- **Dependencies:** DSG-4000, `packages/db/src/repos/canvas.ts`.
- **Acceptance:**
  - [ ] Last change taken back.
  - [ ] Block place restored.
  - [ ] App-made change taken back.
  - [ ] Other pages untouched.
  - [ ] No line shown.
- **Test plan:** unit (edit stack), UI (undo key), manual script (type, undo, reopen the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no undo rule for a page exists at commit 37105ab, and `packages/db/src/repos/canvas.ts` writes blocks without a version history.
- **Arabic and RTL:** The undo key is the same in both directions, and the page keeps its direction after an undo.

### DSG-13701 An undo that reaches a page the user is not looking at

- **Parent / sub-features:** child of DSG-13700, children DSG-13701.1 (the other page), DSG-13701.2 (the words), DSG-13701.3 (limits)
- **What it does:** Keeps an undo from changing a page the user cannot see, so a change never disappears from a page they are not on.
- **Rules and edge cases:**
  - 1. An undo never changes a page the user is not looking at and the app never reaches across pages.
  - 2. A change made on another page stays in that page's own stack and the app never folds two pages into one stack.
  - 3. A block copied to another page is a new block there, on the rule in DSG-13100, and an undo of the copy removes only the new block.
  - 4. The app never takes back a change to a page the user has closed, even when that page was the last one changed.
  - 5. The app never shows a line naming the page that holds the change.
  - 6. The app never offers the user a list of changes across pages.
  - 7. A page's stack is emptied when the user closes the page and the app never keeps it for later.
- **Data:** edit stack per open page, memory only.
- **API and events:** none.
- **UI:** the page body; states: nothing to undo on this page (the key does nothing), undo works on this page.
- **Repo placement:** core page module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-13700, DSG-13100.
- **Acceptance:**
  - [ ] Other page untouched.
  - [ ] Separate stacks.
  - [ ] Copied block undone alone.
  - [ ] Closed page untouched.
  - [ ] Stack dropped on close.
- **Test plan:** unit (two pages open, undo on one), UI (copy then undo), manual script (change page A, undo on page B).
- **Sources:** our design.
- **Baseline:** `[ ]` no cross page rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13702 An undo after the app was closed

- **Parent / sub-features:** child of DSG-13700, children DSG-13702.1 (the stack), DSG-13702.2 (the saved page), DSG-13702.3 (limits)
- **What it does:** Tells the user plainly that an undo stops at the app being closed, so nobody waits for a key that will not work.
- **Rules and edge cases:**
  - 1. An undo after the app was closed does nothing and the app never restores a version from before the close.
  - 2. The app keeps the page as it was saved when the app closed and never puts back an older state.
  - 3. The app never keeps the edit stack on disk and never sends it anywhere.
  - 4. A page the user changed while the app was closing keeps the change that was saved and the app never drops it on the next open.
  - 5. The app never shows a line offering to restore a page from before the close.
  - 6. The app never keeps more than the open page's own stack.
  - 7. The help states in one sentence that undo covers the time since the page was opened.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help; the page body after a reopen.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-13700, DSG-13701.
- **Acceptance:**
  - [ ] Undo does nothing after a reopen.
  - [ ] Saved page kept.
  - [ ] Stack not stored.
  - [ ] No restore offer.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (edit, close, reopen, press undo), check nothing is written to disk.
- **Sources:** our design.
- **Baseline:** `[ ]` no undo and no help sentence exist at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.

### DSG-13703 A redo after an undo

- **Parent / sub-features:** child of DSG-13700, children DSG-13703.1 (the redo), DSG-13703.2 (a new change), DSG-13703.3 (limits)
- **What it does:** Lets the user put back a change they took back, until they make a new change on that page.
- **Rules and edge cases:**
  - 1. A redo puts back the change the last undo took away and the app never puts back a different one.
  - 2. A new change after an undo clears the redo and the app never puts back a change that no longer fits the page.
  - 3. The app never redoes a change that was made on another page, on the rule in DSG-13701.
  - 4. A redo of a block deletion puts the block back where it stood and the app never puts it at the page's end.
  - 5. The app never shows a line after a redo.
  - 6. A redo works on the page the user is on and the app never moves the user to another page.
  - 7. The app never offers a redo across pages in a list.
- **Data:** edit stack with an undo position, memory only.
- **API and events:** none.
- **UI:** the page body; states: redo available, redo cleared by a new change.
- **Repo placement:** core page module (new), web page canvas route (path unknown).
- **Dependencies:** DSG-13700, DSG-13701.
- **Acceptance:**
  - [ ] Redo restores the undone change.
  - [ ] New change clears redo.
  - [ ] Deleted block back in place.
  - [ ] No line shown.
  - [ ] Stays on the same page.
- **Test plan:** unit (undo then redo, then a new change), UI (redo key), manual script (delete a block, undo, redo).
- **Sources:** our design.
- **Baseline:** `[ ]` no redo rule exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-13704 What an undo never restores

- **Parent / sub-features:** child of DSG-13700, children DSG-13704.1 (no older version), DSG-13704.2 (no other page), DSG-13704.3 (limits)
- **What it does:** Draws the edge of undo so nobody expects it to bring back a page from last week or a change made elsewhere.
- **Rules and edge cases:**
  - 1. An undo never brings back a page's older version and the app keeps no page history for it.
  - 2. An undo never restores a page the user deleted, on the rule in DSG-9600.
  - 3. An undo never changes a page's title, its place in the list or its width.
  - 4. An undo never changes what another page holds.
  - 5. The app never shows an undo button for a page the user cannot edit.
  - 6. The app never keeps a copy of a page's text for undo beyond the open page.
  - 7. The help states in one sentence what undo covers and what it does not.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-13700, DSG-9600.
- **Acceptance:**
  - [ ] No older version.
  - [ ] Deleted page not back.
  - [ ] Title and width untouched.
  - [ ] Other page untouched.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (undo after changing a page's title).
- **Sources:** our design.
- **Baseline:** `[ ]` no page history exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
