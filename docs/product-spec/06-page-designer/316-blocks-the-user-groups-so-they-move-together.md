# 06.316 Page designer: blocks the user groups so they move together

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Blocks the user drags with a finger are DSG-28700, a block copied to another page is DSG-9400, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-31600 Blocks the user groups so they move together

- **Parent / sub-features:** child of DSG-28700, children DSG-31600.1 (the group), DSG-31600.2 (the reader), DSG-31600.3 (limits)
- **What it does:** Moves a group of blocks as one while the user drags them, and never reorders them inside the group.
- **Rules and edge cases:**
  - 1. A group of blocks moves as one when the user drags it, on the rule in DSG-28700.
  - 2. The app never reorders blocks inside a group on its own, on the rule in DSG-31604.
  - 3. A user who groups blocks sees one plain mark around them, on the rule in DSG-31600.
  - 4. The app never groups a block the user did not pick, on the rule in DSG-31600.
  - 5. A reader sees the group's own blocks in the order the user left them, on the rule in DSG-31602.
  - 6. The app never counts a group as one block, on the rule in DSG-31604.
  - 7. A user who ungroups sees the blocks apart again, on the rule in DSG-31601.
- **Data:** the group's own blocks and their order.
- **API and events:** none.
- **UI:** the block editor; states: grouped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-28700.
- **Acceptance:**
  - [ ] Moves as one.
  - [ ] Order kept.
  - [ ] Mark shown.
  - [ ] Only picked blocks.
  - [ ] Ungroup works.
- **Test plan:** unit (group path), manual script (group three blocks and drag them).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the blocks' own data at commit 37105ab and no rule covers a group of blocks.
- **Arabic and RTL:** The group keeps its own order whatever the page's direction is.

### DSG-31601 A group the user adds a block to

- **Parent / sub-features:** child of DSG-31600, children DSG-31601.1 (the addition), DSG-31601.2 (the reader), DSG-31601.3 (limits)
- **What it does:** Adds a block to a group where the user drops it, and never moves the other blocks.
- **Rules and edge cases:**
  - 1. A block added to a group takes the place the user dropped it in, on the rule in DSG-31600.
  - 2. The app never moves the group's other blocks for an addition, on the rule in DSG-31604.
  - 3. A user who adds a block sees it inside the group's own mark, on the rule in DSG-31601.
  - 4. The app never adds a block to two groups at once, on the rule in DSG-31601.
  - 5. A reader sees the new block in its own place, on the rule in DSG-31600.
  - 6. The app never counts an addition as a new group, on the rule in DSG-31604.
  - 7. A user who moves the block out sees it leave the group, on the rule in DSG-31601.
- **Data:** the group's own blocks.
- **API and events:** none.
- **UI:** the block editor; states: block added.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-31600.
- **Acceptance:**
  - [ ] Dropped place used.
  - [ ] Others still.
  - [ ] Mark includes it.
  - [ ] One group only.
  - [ ] Moving out works.
- **Test plan:** unit (addition path), manual script (add a block to a group and drag it out).
- **Sources:** our design.
- **Baseline:** no rule covers a group the user adds a block to at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-31602 A group on a phone

- **Parent / sub-features:** child of DSG-31600, children DSG-31602.1 (the small screen), DSG-31602.2 (the reader), DSG-31602.3 (limits)
- **What it does:** Keeps a group's own blocks stacked on a phone, and never turns them into a row that does not fit.
- **Rules and edge cases:**
  - 1. A group's blocks stack on a phone as on a wide screen, on the rule in DSG-31600.
  - 2. The app never turns a group into a row on a phone, on the rule in DSG-31604.
  - 3. A reader on a phone sees the group's own order kept, on the rule in DSG-31602.
  - 4. The app never hides a block to make a group fit, on the rule in DSG-31602.
  - 5. A user who drags a group on a phone sees the blocks move together, on the rule in DSG-28700.
  - 6. The app never counts a phone as a new layout, on the rule in DSG-31604.
  - 7. A reader who turns the phone sideways sees the same order, on the rule in DSG-31602.
- **Data:** the group's own blocks.
- **API and events:** none.
- **UI:** the page for a reader; states: on a phone.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-31600.
- **Acceptance:**
  - [ ] Stacked on a phone.
  - [ ] No row.
  - [ ] Order kept.
  - [ ] Nothing hidden.
  - [ ] Same sideways.
- **Test plan:** unit (phone path), manual script (open a page with a group on a phone).
- **Sources:** our design.
- **Baseline:** no rule covers a group on a phone at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-31603 A group the user copies to another page

- **Parent / sub-features:** child of DSG-31600, children DSG-31603.1 (the copy), DSG-31603.2 (the reader), DSG-31603.3 (limits)
- **What it does:** Copies a group's own blocks to another page in their order, and never leaves a link back to the first page.
- **Rules and edge cases:**
  - 1. A copied group arrives on the other page in its own order, on the rule in DSG-9400.
  - 2. The app never leaves a link between the copied group and the first page, on the rule in DSG-31604.
  - 3. A user who copies sees the group as one on the other page, on the rule in DSG-31603.
  - 4. The app never copies a block's own hidden part with a group, on the rule in DSG-31603.
  - 5. A reader of the second page sees the group as any other, on the rule in DSG-31600.
  - 6. The app never counts a copy as a new page, on the rule in DSG-31604.
  - 7. A user who edits the copy sees the first page unchanged, on the rule in DSG-31603.
- **Data:** the group's own blocks.
- **API and events:** none.
- **UI:** the block editor; states: group copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-31600.
- **Acceptance:**
  - [ ] Order kept.
  - [ ] No link back.
  - [ ] Group kept.
  - [ ] Nothing hidden copied.
  - [ ] First page unchanged.
- **Test plan:** unit (copy path), manual script (copy a group to another page and edit it).
- **Sources:** our design.
- **Baseline:** no rule covers a group copied to another page at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-31604 What a group never changes

- **Parent / sub-features:** child of DSG-31600, children DSG-31604.1 (the limits), DSG-31604.2 (the reader), DSG-31604.3 (limits)
- **What it does:** Keeps a group a way to move blocks together, and never a change to their words, their settings or a reader's own view.
- **Rules and edge cases:**
  - 1. A group never changes a block's own words, on the rule in DSG-31604.
  - 2. A group never changes a block's own settings, on the rule in DSG-31604.
  - 3. A group never changes what a search finds in the page, on the rule in DSG-27900.
  - 4. A group never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 5. A group never changes a reader's own printed copy, on the rule in DSG-9500.
  - 6. A group never changes another page's own blocks, on the rule in DSG-31604.
  - 7. A group never changes what the app stores about a reader, on the rule in DSG-31604.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any group.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-31600.
- **Acceptance:**
  - [ ] Words kept.
  - [ ] Settings kept.
  - [ ] Search kept.
  - [ ] Style kept.
  - [ ] Other pages kept.
- **Test plan:** unit (no stored change), manual script (group and ungroup and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a group never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
