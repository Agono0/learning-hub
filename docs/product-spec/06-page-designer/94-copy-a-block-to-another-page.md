# 06.94 Page designer: taking a block to another page

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the designer routes under `apps/web/app/`. Moving a block inside one page is DSG-7100; giving a block another block's settings is DSG-8600.

### DSG-9400 Copying a block onto another page

- **Parent / sub-features:** child of DSG-7000, children DSG-9400.1 (the copy), DSG-9400.2 (what comes along), DSG-9400.3 (limits)
- **What it does:** Puts a copy of a block on a second page, leaving the first page as it was.
- **Rules and edge cases:**
  - 1. A copy carries the block's kind, its words, its formatting, its surface and its padding, and it lands at the end of the target page.
  - 2. The copy takes a new id and the original keeps its id, so a link to the original still opens it.
  - 3. A block with sub-blocks copies the whole tree, and the copies take new ids at every level.
  - 4. A copied block arrives with no comments and no history, since those belong to the place the block was written.
  - 5. The app never moves the original, and it never asks whether the user meant to move it.
  - 6. Where the target page is the page the block already sits on, the app makes the copy on that page instead of refusing.
  - 7. A copy into a page the user cannot edit is refused with one line, and the block stays where it was.
- **Data:** blocks, pages.
- **API and events:** none.
- **UI:** the block menu, the page picker.
- **Repo placement:** designer routes, block store.
- **Dependencies:** DSG-7000.
- **Acceptance:**
  - [ ] Copy, never a move.
  - [ ] New ids throughout.
  - [ ] Sub-blocks copied.
  - [ ] No comments carried.
  - [ ] Refusal is one line.
- **Test plan:** unit (copy of a nested block), check that the original's id and position are unchanged.
- **Sources:** our design.
- **Baseline:** `[ ]` the designer offers no way to put a block on another page; the block menu handles actions within one page.
- **Arabic and RTL:** The picker is translated and its list reads right to left.

### DSG-9401 A block copied into a page that already has it

- **Parent / sub-features:** child of DSG-9400, children DSG-9401.1 (twins), DSG-9401.2 (editing), DSG-9401.3 (limits)
- **What it does:** Lets the two copies drift apart without the app trying to keep them in step.
- **Rules and edge cases:**
  - 1. Two copies of one block are separate blocks, and editing one changes only that one.
  - 2. The app never links copies, never shows a marker that a block came from somewhere, and never offers to sync them.
  - 3. Undo after a copy removes the copy and leaves the original alone.
  - 4. Where a user copies a block twice into one page, both copies stand and each has its own id.
  - 5. The app never deduplicates blocks with the same words, since two blocks saying the same thing may be intended.
  - 6. A copy of a block that holds a checklist starts with the boxes as the original had them at the copy, not as they stand later.
  - 7. Deleting one copy leaves the other untouched and closes the gap on its page.
- **Data:** blocks.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block store.
- **Dependencies:** DSG-9400.
- **Acceptance:**
  - [ ] Copies are independent.
  - [ ] No link or sync.
  - [ ] Undo removes only the copy.
  - [ ] No dedupe.
  - [ ] Checklist state frozen at copy.
- **Test plan:** unit (edit one copy, read the other), undo check.
- **Sources:** our design.
- **Baseline:** `[ ]` no copy path exists, so nothing links blocks.
- **Arabic and RTL:** Direction independent.

### DSG-9402 Choosing the page from the block menu

- **Parent / sub-features:** child of DSG-9400, children DSG-9402.1 (the list), DSG-9402.2 (search), DSG-9402.3 (limits)
- **What it does:** Lists the user's own pages in one short list with a search, rather than a full page browser.
- **Rules and edge cases:**
  - 1. The picker lists the user's pages by name, most recently opened first, and shows at most eight before the search box is used.
  - 2. The search matches a page's name from its first letters and never its contents, so a page is found by what the user called it.
  - 3. The page the block already sits on appears in the list and is marked as the page it is on.
  - 4. A page shared with the user but not editable by them is left out of the list rather than shown and refused later.
  - 5. The picker never shows another person's pages, and it never offers a page from a workspace the user has left.
  - 6. Where the user has no other page, the picker offers one line and a control to make a page, and the block stays where it was until the page exists.
  - 7. The picker closes on a choice and does not stay open after the copy.
- **Data:** pages.
- **API and events:** none.
- **UI:** the page picker.
- **Repo placement:** designer routes.
- **Dependencies:** DSG-9400.
- **Acceptance:**
  - [ ] Eight pages then search.
  - [ ] Name match only.
  - [ ] Current page marked.
  - [ ] Read-only pages left out.
  - [ ] Closes on choice.
- **Test plan:** unit (search), check the list excludes a read-only shared page.
- **Sources:** our design.
- **Baseline:** `[ ]` no page picker exists in the designer.
- **Arabic and RTL:** The list mirrors and page names in Arabic read right to left.

### DSG-9403 A copied block whose words do not fit

- **Parent / sub-features:** child of DSG-9400, children DSG-9403.1 (long text), DSG-9403.2 (images), DSG-9403.3 (limits)
- **What it does:** Keeps a copy from failing when the target page is narrower or its images are not the user's.
- **Rules and edge cases:**
  - 1. A copied block keeps its words whole, and a narrow page wraps them rather than cutting them.
  - 2. A copied image block points at the same image file as the original, and the app does not upload a second copy of the file.
  - 3. Where an image was attached to the original's page by a person the user no longer shares with, the copy keeps its slot and draws a line saying the image is not available.
  - 4. A copied block never widens the target page or changes its gap.
  - 5. The app never shortens a copied block's words to fit and never asks the user to trim them.
  - 6. A copy of a block that holds a link keeps the link as it was, even where the link pointed at the original page.
  - 7. Where a copy cannot be drawn, the app puts the block on the page anyway and says in one line what is missing.
- **Data:** blocks, images.
- **API and events:** none.
- **UI:** the page grid.
- **Repo placement:** block rendering.
- **Dependencies:** DSG-9400.
- **Acceptance:**
  - [ ] Words wrap, never cut.
  - [ ] Image file reused.
  - [ ] Missing image leaves a slot and a line.
  - [ ] Target page untouched.
  - [ ] Block placed even when partly unavailable.
- **Test plan:** unit (copy into a narrow page), check the image file count stays the same.
- **Sources:** our design.
- **Baseline:** `[ ]` no copy path exists.
- **Arabic and RTL:** Wrapping follows the target page's direction.

### DSG-9404 What copying a block does not do

- **Parent / sub-features:** child of DSG-9400, children DSG-9404.1 (no cross-user), DSG-9404.2 (no templates), DSG-9404.3 (limits)
- **What it does:** Keeps the copy action inside the user's own pages and out of the marketplace.
- **Rules and edge cases:**
  - 1. A block can be copied only into a page the user owns or can edit, and the app never offers another person's page as a target.
  - 2. Copying a block never publishes it, never adds it to the marketplace and never makes it a design others can install.
  - 3. The app has no clipboard that carries a block between devices, and a copy lands in a page the user picks in the same action.
  - 4. A block never leaves the user's account through a copy, and the app never sends a block's words anywhere to make the copy.
  - 5. No copy calls a copied block a template, since a template is a design from the marketplace and this is the user's own block.
  - 6. The app never copies a block into a page in the background after the user closes the picker.
  - 7. The help states in one sentence that copying a block leaves the original where it was.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** DSG-9400.
- **Acceptance:**
  - [ ] Own pages only.
  - [ ] No publishing.
  - [ ] No cross-device clipboard.
  - [ ] Nothing leaves the account.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check no publish call sits on the copy path.
- **Sources:** our design.
- **Baseline:** `[ ]` no copy path exists.
- **Arabic and RTL:** The sentence is translated.
