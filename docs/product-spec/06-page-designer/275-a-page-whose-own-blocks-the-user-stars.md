# 06.275 Page designer: a page whose own blocks the user stars

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose blocks the user marks as reviewed is DSG-24100, the blocks a user used recently are DSG-8900, and blocks live in `packages/db/src/repos/canvas.ts`.

### DSG-27500 A page whose own blocks the user stars

- **Parent / sub-features:** child of DSG-24100, children DSG-27500.1 (the star), DSG-27500.2 (the user), DSG-27500.3 (limits)
- **What it does:** Lets a user star a block to find it again, and never shows the star to anyone else on the page.
- **Rules and edge cases:**
  - 1. A star belongs to the user who set it, on the rule in DSG-24100.
  - 2. The app never shows one user's own star to another person on the page, on the rule in DSG-27504.
  - 3. A user who stars a block sees it in their own list of starred blocks, on the rule in DSG-27500.
  - 4. The app never stars a block on the user's behalf, on the rule in DSG-27504.
  - 5. A user who unstars a block sees it leave the list at once, on the rule in DSG-27500.
  - 6. The app never counts a star as a change to the page, on the rule in `packages/db/src/repos/canvas.ts`.
  - 7. A user who stars a block another person deletes sees the star go with it, on the rule in DSG-27501.
- **Data:** the user's own stars.
- **API and events:** none.
- **UI:** the block menu; states: starred.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the user's own stars.
- **Dependencies:** DSG-24100.
- **Acceptance:**
  - [ ] Star is private.
  - [ ] Starred list holds it.
  - [ ] Nothing starred alone.
  - [ ] Unstar removes it.
  - [ ] Star goes with a deleted block.
- **Test plan:** unit (star path), manual script (star a block and read the page as another person).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the user's own marks at commit 37105ab and no rule covers starring a block.
- **Arabic and RTL:** Direction independent.

### DSG-27501 A starred block that another person deletes

- **Parent / sub-features:** child of DSG-27500, children DSG-27501.1 (the deleted star), DSG-27501.2 (the user), DSG-27501.3 (limits)
- **What it does:** Takes a star out of the user's own list when the block it names is deleted, and never leaves a star that leads nowhere.
- **Rules and edge cases:**
  - 1. A star whose block is deleted leaves the user's own list, on the rule in DSG-27500.
  - 2. The app never keeps a star that leads to nothing, on the rule in DSG-27504.
  - 3. A user who opens the list after a delete sees the remaining stars only, on the rule in DSG-27501.
  - 4. The app never restores a star when the block is undone back into the page, on the rule in DSG-27501.
  - 5. A user who stars a block that is later moved to another page keeps the star, on the rule in DSG-27500.
  - 6. The app never tells the user who deleted the block, on the rule in DSG-27501.
  - 7. A user who stars a block in a page they lose reach on keeps their own list entry until it is deleted, on the rule in DSG-6600.
- **Data:** the user's own stars.
- **API and events:** none.
- **UI:** the starred list; states: block deleted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the user's own stars.
- **Dependencies:** DSG-27500.
- **Acceptance:**
  - [ ] Star removed.
  - [ ] Nothing dangling.
  - [ ] Remaining stars shown.
  - [ ] No restore on undo.
  - [ ] Star follows a moved block.
- **Test plan:** unit (delete path), manual script (star a block and have another person delete it).
- **Sources:** our design.
- **Baseline:** no rule covers a starred block that another person deletes at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27502 A star the user keeps across pages

- **Parent / sub-features:** child of DSG-27500, children DSG-27502.1 (the list), DSG-27502.2 (the user), DSG-27502.3 (limits)
- **What it does:** Shows stars from every page in one list with the page each block belongs to, and never mixes two pages' blocks without saying which is which.
- **Rules and edge cases:**
  - 1. A star from any page appears in one list, on the rule in DSG-27500.
  - 2. The app never shows a starred block without its page's own name, on the rule in DSG-27504.
  - 3. A user who opens a star lands on the block in its page, on the rule in DSG-27502.
  - 4. The app never opens a page the user can no longer see through a star, on the rule in DSG-6600.
  - 5. A user who stars blocks in two pages with the same name sees each page's own date, on the rule in DSG-23900.
  - 6. The app never orders the list by anything but the user's own stars, on the rule in DSG-27502.
  - 7. A user who unstars every block sees an empty list with a plain line, on the rule in DSG-27500.
- **Data:** the user's own stars.
- **API and events:** none.
- **UI:** the starred list; states: stars from several pages.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the user's own stars.
- **Dependencies:** DSG-27500.
- **Acceptance:**
  - [ ] One list.
  - [ ] Page named for each.
  - [ ] Landing on the block.
  - [ ] No page the user cannot see.
  - [ ] Empty list line.
- **Test plan:** unit (list path), manual script (star blocks in three pages and open the list).
- **Sources:** our design.
- **Baseline:** no rule covers a star the user keeps across pages at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27503 A starred block in a page a guest opens

- **Parent / sub-features:** child of DSG-27500, children DSG-27503.1 (the guest), DSG-27503.2 (the user), DSG-27503.3 (limits)
- **What it does:** Keeps stars out of what a guest sees, and never lets a guest star a block.
- **Rules and edge cases:**
  - 1. A guest sees no stars on a page, on the rule in DSG-27500.
  - 2. The app never offers a star to a guest, on the rule in DSG-27504.
  - 3. A guest who reads a page the user starred sees the page as any other, on the rule in DSG-27503.
  - 4. The app never counts a guest's own view as a star, on the rule in DSG-27503.
  - 5. A user who stars a block after sharing sees no change for the guest, on the rule in DSG-27500.
  - 6. The app never shows a star in the page's own printed output, on the rule in DSG-27504.
  - 7. A guest who becomes an editor later starts with no stars of their own, on the rule in DSG-27503.
- **Data:** the user's own stars.
- **API and events:** none.
- **UI:** the guest view; states: page with stars.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the user's own stars.
- **Dependencies:** DSG-27500.
- **Acceptance:**
  - [ ] No stars for guests.
  - [ ] No star offered.
  - [ ] Page as any other.
  - [ ] Nothing in print.
  - [ ] New editor starts empty.
- **Test plan:** unit (guest path), manual script (star a block and open the page as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a starred block in a page a guest opens at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-27504 What a star never changes

- **Parent / sub-features:** child of DSG-27500, children DSG-27504.1 (the limits), DSG-27504.2 (the user), DSG-27504.3 (limits)
- **What it does:** Keeps a star a private mark of the user's own, and never a change to the block, the page, or what anyone else sees.
- **Rules and edge cases:**
  - 1. A star never changes the block's own text or its settings, on the rule in DSG-27500.
  - 2. A star never changes the page's own blocks or their order, on the rule in `packages/db/src/repos/canvas.ts`.
  - 3. A star never changes what another person sees on the page, on the rule in DSG-27503.
  - 4. A star never changes the page's own history, on the rule in DSG-27504.
  - 5. A star never changes the user's own record of what they edited, on the rule in DSG-27500.
  - 6. A star never changes the blocks a user used recently, on the rule in DSG-8900.
  - 7. A star never changes the page's own reach, on the rule in DSG-6600.
- **Data:** none.
- **API and events:** none.
- **UI:** the block menu; states: any star.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the user's own stars.
- **Dependencies:** DSG-27500.
- **Acceptance:**
  - [ ] Block kept.
  - [ ] Page kept.
  - [ ] Others untouched.
  - [ ] History kept.
  - [ ] Reach kept.
- **Test plan:** unit (no stored change beyond the star), manual script (star a block and compare the page as another person).
- **Sources:** our design.
- **Baseline:** no rule covers what a star never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
