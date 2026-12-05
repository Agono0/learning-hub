# 06.319 Page designer: a block the user duplicates and edits on its own

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block copied to another page is DSG-9400, a block the user groups so they move together is DSG-31600, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-31900 A block the user duplicates and edits on its own

- **Parent / sub-features:** child of DSG-9400, children DSG-31900.1 (the copy), DSG-31900.2 (the reader), DSG-31900.3 (limits)
- **What it does:** Makes a copy of a block on the same page and lets the user edit it apart, and never changes the block it came from.
- **Rules and edge cases:**
  - 1. A duplicated block sits right after the block it came from, on the rule in DSG-9400.
  - 2. The app never changes the first block when the copy is edited, on the rule in DSG-31904.
  - 3. A user who duplicates sees the copy in the editor at once, on the rule in DSG-31900.
  - 4. The app never keeps a link between a copy and its first block, on the rule in DSG-31900.
  - 5. A reader sees both blocks in the page's own order, on the rule in DSG-31902.
  - 6. The app never counts a copy as a new page, on the rule in DSG-31904.
  - 7. A user who edits the copy sees the first block as it was, on the rule in DSG-31901.
- **Data:** each block's own data.
- **API and events:** none.
- **UI:** the block editor; states: duplicated.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-9400.
- **Acceptance:**
  - [ ] Copy sits after the first.
  - [ ] First unchanged.
  - [ ] Copy in the editor.
  - [ ] No link kept.
  - [ ] Order for readers.
- **Test plan:** unit (duplicate path), manual script (duplicate a block and edit the copy).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers duplicating a block on the same page.
- **Arabic and RTL:** The copy keeps its own direction.

### DSG-31901 A duplicate the user deletes

- **Parent / sub-features:** child of DSG-31900, children DSG-31901.1 (the delete), DSG-31901.2 (the reader), DSG-31901.3 (limits)
- **What it does:** Deletes a copy without touching the block it came from, and never asks which of the two the user meant.
- **Rules and edge cases:**
  - 1. A deleted copy leaves the first block in place, on the rule in DSG-31900.
  - 2. The app never asks which of two blocks the user meant to delete, on the rule in DSG-31904.
  - 3. A user who deletes a copy sees the page close the gap, on the rule in DSG-31901.
  - 4. The app never deletes the first block with a copy, on the rule in DSG-31901.
  - 5. A reader who reloads sees the first block as it was, on the rule in DSG-31900.
  - 6. The app never counts a deleted copy as a lost block, on the rule in DSG-31904.
  - 7. A user who deletes the first block sees the copy stay, on the rule in DSG-31901.
- **Data:** each block's own data.
- **API and events:** none.
- **UI:** the block editor; states: copy deleted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31900.
- **Acceptance:**
  - [ ] First block kept.
  - [ ] No question asked.
  - [ ] Gap closed.
  - [ ] Copy stays when the first goes.
  - [ ] Page as before on reload.
- **Test plan:** unit (delete path), manual script (duplicate a block and delete each in turn).
- **Sources:** our design.
- **Baseline:** no rule covers a duplicate the user deletes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-31902 A page with many duplicates of one block

- **Parent / sub-features:** child of DSG-31900, children DSG-31902.1 (the many copies), DSG-31902.2 (the reader), DSG-31902.3 (limits)
- **What it does:** Keeps many copies of one block independent, and never lets a change to one reach the others.
- **Rules and edge cases:**
  - 1. A page can hold many copies of one block, on the rule in DSG-31900.
  - 2. The app never lets a change to one copy reach another, on the rule in DSG-31904.
  - 3. A user who edits one copy sees the others as they were, on the rule in DSG-31902.
  - 4. The app never merges copies that look the same, on the rule in DSG-31902.
  - 5. A reader sees each copy with its own words, on the rule in DSG-31900.
  - 6. The app never counts many copies as one block, on the rule in DSG-31904.
  - 7. A user who deletes one copy sees the rest kept, on the rule in DSG-31902.
- **Data:** each block's own data.
- **API and events:** none.
- **UI:** the page; states: many copies.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31900.
- **Acceptance:**
  - [ ] Copies independent.
  - [ ] No change spreading.
  - [ ] No merging.
  - [ ] Own words each.
  - [ ] Others kept on a delete.
- **Test plan:** unit (many-copies path), manual script (make five copies and edit one).
- **Sources:** our design.
- **Baseline:** no rule covers a page with many duplicates at commit 37105ab.
- **Arabic and RTL:** Direction follows each copy's own text.

### DSG-31903 A copy made from a page someone shared

- **Parent / sub-features:** child of DSG-31900, children DSG-31903.1 (the shared page), DSG-31903.2 (the reader), DSG-31903.3 (limits)
- **What it does:** Lets a user duplicate a block on a page someone shared with them, and never changes the shared page itself.
- **Rules and edge cases:**
  - 1. A user duplicates a block on a shared page into their own page, on the rule in DSG-31900.
  - 2. The app never changes the shared page itself, on the rule in DSG-31904.
  - 3. A user who duplicates sees the copy on their own page, on the rule in DSG-31903.
  - 4. The app never sends the copy back to the person who shared, on the rule in DSG-31903.
  - 5. A reader of the shared page sees it as it was, on the rule in DSG-31900.
  - 6. The app never counts a copy as a share of the page, on the rule in DSG-31904.
  - 7. A user who edits the copy sees the shared page unchanged, on the rule in DSG-31903.
- **Data:** each block's own data.
- **API and events:** none.
- **UI:** the block editor; states: copied from a share.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31900.
- **Acceptance:**
  - [ ] Copy on the user's page.
  - [ ] Shared page unchanged.
  - [ ] Nothing sent back.
  - [ ] Reader sees it as it was.
  - [ ] Edits stay local.
- **Test plan:** unit (shared-page path), manual script (duplicate a block from a shared page and edit it).
- **Sources:** our design.
- **Baseline:** no rule covers a copy made from a page someone shared at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own text.

### DSG-31904 What a duplicate never changes

- **Parent / sub-features:** child of DSG-31900, children DSG-31904.1 (the limits), DSG-31904.2 (the reader), DSG-31904.3 (limits)
- **What it does:** Keeps a duplicate a second block of the user's own, and never a change to the first block or the page around it.
- **Rules and edge cases:**
  - 1. A duplicate never changes the first block's own words, on the rule in DSG-31904.
  - 2. A duplicate never changes the first block's own settings, on the rule in DSG-31904.
  - 3. A duplicate never changes another block's own place on the page, on the rule in DSG-31904.
  - 4. A duplicate never changes what a search finds in the page, on the rule in DSG-27900.
  - 5. A duplicate never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A duplicate never changes a guest's own view of the page, on the rule in DSG-31904.
  - 7. A duplicate never changes what the app stores about a reader, on the rule in DSG-31904.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any duplicate.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-31900.
- **Acceptance:**
  - [ ] First block kept.
  - [ ] Settings kept.
  - [ ] Other places kept.
  - [ ] Search kept.
  - [ ] Guest view kept.
- **Test plan:** unit (no stored change), manual script (duplicate and delete and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a duplicate never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
