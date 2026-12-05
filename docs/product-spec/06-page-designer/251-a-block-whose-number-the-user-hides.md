# 06.251 Page designer: a block whose own number the user hides

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block's own kind and text are DSG-9200, a block's own formatting is DSG-8700, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-25100 A block whose own number the user hides

- **Parent / sub-features:** child of DSG-8700, children DSG-25100.1 (the number), DSG-25100.2 (the user), DSG-25100.3 (limits)
- **What it does:** Lets a user keep a numbered block's own number off the page while the block stays in the page's own order.
- **Rules and edge cases:**
  - 1. A hidden number leaves the block's own place in the order untouched, on the rule in DSG-21101.
  - 2. The app never removes a block from the page because its number is hidden, on the rule in DSG-9200.
  - 3. A user who hides a number sees the block at once with the number gone, on the rule in DSG-8700.
  - 4. The app never changes the block's own text when the number goes, on the rule in DSG-9200.
  - 5. A page with one hidden number counts its blocks the same as before, on the rule in DSG-16104.
  - 6. The app never renumbers the other blocks because one number went, on the rule in DSG-25101.
  - 7. A block whose own number is hidden keeps its own kind as a numbered block, on the rule in DSG-8700.
- **Data:** the block's own number setting.
- **API and events:** none.
- **UI:** the page; states: number hidden.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own setting.
- **Dependencies:** DSG-8700.
- **Acceptance:**
  - [ ] Number gone.
  - [ ] Place kept.
  - [ ] Text unchanged.
  - [ ] Count unchanged.
  - [ ] Others not renumbered.
- **Test plan:** unit (setting stored), manual script (hide a number on a numbered block).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's blocks at commit 37105ab and no rule covers a hidden number.
- **Arabic and RTL:** Direction independent.

### DSG-25101 A number hidden in a block the user copies

- **Parent / sub-features:** child of DSG-25100, children DSG-25101.1 (the copy), DSG-25101.2 (the user), DSG-25101.3 (limits)
- **What it does:** Keeps a hidden number hidden when a block is copied and never carries the setting to a block the user did not copy.
- **Rules and edge cases:**
  - 1. A copied block keeps the hidden number, on the rule in DSG-25100.
  - 2. The app never applies one block's own hidden number to another block, on the rule in DSG-9200.
  - 3. A user who copies a hidden number block into another page finds it hidden there, on the rule in DSG-9400.
  - 4. The app never changes the source block when its copy is made, on the rule in DSG-9200.
  - 5. A copied block whose own number was shown shows its number in the new place, on the rule in DSG-25100.
  - 6. The app never numbers a copied block after the page it came from, on the rule in DSG-21101.
  - 7. A block copied twice carries one hidden number setting, on the rule in DSG-25100.
- **Data:** the block's own number setting.
- **API and events:** none.
- **UI:** the page; states: copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own setting.
- **Dependencies:** DSG-25100.
- **Acceptance:**
  - [ ] Copy keeps it.
  - [ ] Others untouched.
  - [ ] Hidden in the new page.
  - [ ] Source untouched.
  - [ ] Shown stays shown.
- **Test plan:** unit (copy path), manual script (copy a block with a hidden number).
- **Sources:** our design.
- **Baseline:** no rule covers a hidden number in a copied block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25102 A hidden number in a printed page

- **Parent / sub-features:** child of DSG-25100, children DSG-25102.1 (the print), DSG-25102.2 (the user), DSG-25102.3 (limits)
- **What it does:** Prints a page with its hidden numbers still hidden and never puts them back on the paper.
- **Rules and edge cases:**
  - 1. A printed page leaves a hidden number off, on the rule in DSG-20104.
  - 2. The app never puts a hidden number back for print, on the rule in DSG-25100.
  - 3. A user who prints a page with one hidden number sees the rest numbered, on the rule in DSG-8700.
  - 4. The app never changes the page's own margins because a number went, on the rule in DSG-20104.
  - 5. A hidden number stays hidden in a copy of the page's own text, on the rule in DSG-21304.
  - 6. The app never counts a printed hidden number in the page's own count, on the rule in DSG-16104.
  - 7. A page printed twice leaves the number off both times, on the rule in DSG-25100.
- **Data:** the block's own number setting.
- **API and events:** none.
- **UI:** the page; states: printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own setting.
- **Dependencies:** DSG-25100.
- **Acceptance:**
  - [ ] Number left off.
  - [ ] Others numbered.
  - [ ] Margins unchanged.
  - [ ] Copy keeps it hidden.
  - [ ] Twice the same.
- **Test plan:** unit (print path), manual script (print a page with a hidden number).
- **Sources:** our design.
- **Baseline:** no rule covers a hidden number in a printed page at commit 37105ab.
- **Arabic and RTL:** The number sits on the side the page's direction puts it.

### DSG-25103 Hiding numbers across a whole page

- **Parent / sub-features:** child of DSG-25100, children DSG-25103.1 (the page), DSG-25103.2 (the user), DSG-25103.3 (limits)
- **What it does:** Lets a user hide every number on a page at once and never loses the per block choices they already made.
- **Rules and edge cases:**
  - 1. A user hides every number on a page with one action, on the rule in DSG-25100.
  - 2. The app never forgets which blocks the user had already hidden, on the rule in DSG-25100.
  - 3. A user who shows numbers again gets back only the ones that were shown, on the rule in DSG-25103.
  - 4. The app never changes the page's own order through a page wide hide, on the rule in DSG-21101.
  - 5. A page whose own blocks are not numbered shows nothing to hide, on the rule in DSG-8700.
  - 6. The app never counts a page wide hide as a change per block, on the rule in DSG-4300.
  - 7. A page wide hide leaves a block the user hides later the same as the rest, on the rule in DSG-25100.
- **Data:** the page's own blocks and their number settings.
- **API and events:** none.
- **UI:** the page; states: numbers off.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-25100.
- **Acceptance:**
  - [ ] All hidden.
  - [ ] Choices remembered.
  - [ ] Shown back correctly.
  - [ ] Order unchanged.
  - [ ] One history entry.
- **Test plan:** unit (page wide setting), manual script (hide all numbers and show them again).
- **Sources:** our design.
- **Baseline:** no rule covers hiding numbers across a page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-25104 What hiding a number never changes

- **Parent / sub-features:** child of DSG-25100, children DSG-25104.1 (the limits), DSG-25104.2 (the user), DSG-25104.3 (limits)
- **What it does:** Keeps a hidden number a display choice, and never a change to the block's own text, its place, or the page's own record.
- **Rules and edge cases:**
  - 1. Hiding a number never changes the block's own text, on the rule in DSG-9200.
  - 2. Hiding a number never changes the block's own place in the order, on the rule in DSG-21101.
  - 3. Hiding a number never changes the page's own count of blocks, on the rule in DSG-16104.
  - 4. Hiding a number never changes the page's own outline, on the rule in DSG-14500.
  - 5. Hiding a number never changes what another reader sees on a page the user did not hide it on, on the rule in DSG-25102.
  - 6. Hiding a number never changes a block's own links, on the rule in DSG-6600.
  - 7. Hiding a number never changes the block's own kind, on the rule in DSG-8700.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any hidden number.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own setting.
- **Dependencies:** DSG-25100.
- **Acceptance:**
  - [ ] Text untouched.
  - [ ] Order untouched.
  - [ ] Count unchanged.
  - [ ] Outline unchanged.
  - [ ] Kind unchanged.
- **Test plan:** unit (no stored change beyond the setting), manual script (hide a number and read the page).
- **Sources:** our design.
- **Baseline:** no rule covers what hiding a number never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
