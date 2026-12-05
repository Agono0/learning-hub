# 06.233 Page designer: a block the user duplicates many times

**Status:** reachable - `packages/core/src/archive-limits.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Copying a block to another page is DSG-9400, splitting a block is DSG-14800, and blocks are stored through `packages/db/src/repos/canvas.ts`.

### DSG-23300 A block the user duplicates many times

- **Parent / sub-features:** child of DSG-21101, children DSG-23300.1 (the copies), DSG-23300.2 (the user), DSG-23300.3 (limits)
- **What it does:** Lets a user make many copies of one block in a row, and never makes each copy a separate change they have to undo one by one.
- **Rules and edge cases:**
  - 1. Many copies made in a row land under the original in the order the user made them and the app never spreads them across the page, on the rule in DSG-21101.
  - 2. The app never gives a copy another block's own place.
  - 3. A user who copies a block twenty times can undo all the copies in one step, on the rule in DSG-4300.
  - 4. The app never copies a block's own comments, on the rule in DSG-20400.
  - 5. A copy keeps the original's own text and appearance and the app never changes it to fit the place it lands.
  - 6. The app never stops the user at a number without telling them, on the rule in DSG-23301.
  - 7. A page whose blocks the user copies many times keeps its own order for everyone who reads it, on the rule in DSG-21101.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: many copies.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-21101.
- **Acceptance:**
  - [ ] Copies in order.
  - [ ] Own places.
  - [ ] One undo.
  - [ ] No comments copied.
  - [ ] Text kept.
- **Test plan:** unit (copies stored in order), manual script (duplicate a block ten times and undo once).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds a page's blocks at commit 37105ab and no rule covers many copies at once.
- **Arabic and RTL:** Direction independent.

### DSG-23301 A page that reaches its own limit of blocks

- **Parent / sub-features:** child of DSG-23300, children DSG-23301.1 (the limit), DSG-23301.2 (the user), DSG-23301.3 (limits)
- **What it does:** Stops a page at the number of blocks it can hold, and never drops a copy to make room.
- **Rules and edge cases:**
  - 1. A page at its own limit of blocks refuses the next copy and the app never drops an older block, on the rule in DSG-23300.
  - 2. The user sees the limit in plain words and the app never shows a number without saying what it is for, on the rule in DSG-16202.
  - 3. The app never counts a block the user deleted towards the limit, on the rule in DSG-4400.
  - 4. A copy the page refused leaves the page exactly as it was.
  - 5. The app never raises the limit for one page over another.
  - 6. A page that holds many copies still opens within the app's own time, on the rule in DSG-16900.
  - 7. The app never shows the limit to a reader who is not changing the page.
- **Data:** the page's own blocks and its own limit.
- **API and events:** none.
- **UI:** the page; states: at the limit.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks; `packages/core/src/archive-limits.ts` for the limit.
- **Dependencies:** DSG-23300.
- **Acceptance:**
  - [ ] Copy refused.
  - [ ] Nothing dropped.
  - [ ] Limit in plain words.
  - [ ] Page unchanged.
  - [ ] Reader not shown it.
- **Test plan:** unit (limit enforced), manual script (copy blocks until the page refuses).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/archive-limits.ts` holds a page's own limits at commit 37105ab and no rule covers a page at its limit of blocks.
- **Arabic and RTL:** Direction independent.

### DSG-23302 A copy the user makes on another page

- **Parent / sub-features:** child of DSG-23300, children DSG-23302.1 (the copy), DSG-23302.2 (the user), DSG-23302.3 (limits)
- **What it does:** Keeps a block copied to another page a copy, and never leaves the two pages sharing one block.
- **Rules and edge cases:**
  - 1. A block copied to another page is its own block there and the app never keeps the two joined, on the rule in DSG-9400.
  - 2. A change to one copy never reaches the other.
  - 3. The app never copies a block into a page the user cannot change, on the rule in DSG-21503.
  - 4. A copy that lands on a page at its own limit is refused and the app never puts it in another place, on the rule in DSG-23301.
  - 5. The app never copies a block's own file twice when the two pages can hold the same file, on the rule in DSG-15000.
  - 6. A user who copies a block and then deletes the original keeps the copy.
  - 7. The app never shows the copy's own page in the original's own history, on the rule in DSG-4300.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** the page; states: copied across pages.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-23300.
- **Acceptance:**
  - [ ] Separate blocks.
  - [ ] No shared change.
  - [ ] No copy into a page the user cannot change.
  - [ ] Refused at the limit.
  - [ ] File not duplicated.
- **Test plan:** unit (two independent blocks), manual script (copy a block to another page and change one).
- **Sources:** our design.
- **Baseline:** no rule covers a copy made on another page at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23303 A copy of a block that holds a link

- **Parent / sub-features:** child of DSG-23300, children DSG-23303.1 (the link), DSG-23303.2 (the user), DSG-23303.3 (limits)
- **What it does:** Keeps a copied block's own links pointing where they pointed, and never points one at the copy itself.
- **Rules and edge cases:**
  - 1. A copied block's own link keeps its own target and the app never rewrites it to the copy, on the rule in DSG-6600.
  - 2. The app never makes a link to a block that has two copies point at either one, on the rule in DSG-2400.
  - 3. A user who copies a block that another page links to keeps that link pointing at the original.
  - 4. The app never breaks a link when the original is deleted and a copy remains, on the rule in DSG-17100.
  - 5. A copied block's own anchor is not copied, on the rule in DSG-2400.
  - 6. The app never shows the reader a link to a copy they cannot open, on the rule in DSG-18100.
  - 7. A copy the user makes inside the same page keeps its own link to the original's target.
- **Data:** the page's own blocks and their links.
- **API and events:** none.
- **UI:** the page; states: copied with a link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-23300.
- **Acceptance:**
  - [ ] Target kept.
  - [ ] Not rewritten.
  - [ ] Original's link kept.
  - [ ] No broken link.
  - [ ] Anchor not copied.
- **Test plan:** unit (link target after copy), manual script (copy a block with a link and press it).
- **Sources:** our design.
- **Baseline:** no rule covers a copied block that holds a link at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-23304 What many copies never change

- **Parent / sub-features:** child of DSG-23300, children DSG-23304.1 (the limits), DSG-23304.2 (the user), DSG-23304.3 (limits)
- **What it does:** Keeps a copy a new block, and never a change to the block it came from or to the page's own record of it.
- **Rules and edge cases:**
  - 1. A copy never changes the original's own text or appearance, on the rule in DSG-9200.
  - 2. A copy never changes the original's own comments, on the rule in DSG-20400.
  - 3. A copy never changes the page's own count of words beyond its own words, on the rule in DSG-16104.
  - 4. A copy never changes the page's own history beyond its own change, on the rule in DSG-4300.
  - 5. A copy never reaches another page, on the rule in DSG-23302.
  - 6. A copy never changes the page's own outline, on the rule in DSG-14500.
  - 7. A copy never changes a reader's own place in the page, on the rule in DSG-21900.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any copy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's blocks.
- **Dependencies:** DSG-23300.
- **Acceptance:**
  - [ ] Original untouched.
  - [ ] Comments untouched.
  - [ ] Count honest.
  - [ ] History honest.
  - [ ] Outline unchanged.
- **Test plan:** unit (original unchanged), manual script (copy a block and read the original).
- **Sources:** our design.
- **Baseline:** no rule covers what many copies never change at commit 37105ab.
- **Arabic and RTL:** Direction independent.
