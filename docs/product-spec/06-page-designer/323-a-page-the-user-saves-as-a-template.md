# 06.323 Page designer: a page the user saves as a template

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose own style the user takes from another page is DSG-28200, a block the user duplicates is DSG-31900, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-32300 A page the user saves as a template

- **Parent / sub-features:** child of DSG-28200, children DSG-32300.1 (the template), DSG-32300.2 (the reader), DSG-32300.3 (limits)
- **What it does:** Saves a page's own blocks as a template for new pages, and never changes the page it came from.
- **Rules and edge cases:**
  - 1. A user saves a page's own blocks as a template in one step, on the rule in DSG-28200.
  - 2. The app never changes the page a template came from, on the rule in DSG-32304.
  - 3. A user who saves a template sees its blocks listed in plain words, on the rule in DSG-32300.
  - 4. The app never saves a page's own readers or share link in a template, on the rule in DSG-32300.
  - 5. A user who starts a page from it sees the blocks and no reader's own data, on the rule in DSG-32302.
  - 6. The app never counts a template as a page, on the rule in DSG-32304.
  - 7. A user who deletes a template sees their pages kept, on the rule in DSG-32301.
- **Data:** the template's own blocks.
- **API and events:** none.
- **UI:** the page menu; states: saved as a template.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-28200.
- **Acceptance:**
  - [ ] One step to save.
  - [ ] Original page kept.
  - [ ] Blocks listed.
  - [ ] No readers or links saved.
  - [ ] Pages kept on a delete.
- **Test plan:** unit (template path), manual script (save a template and start two pages from it).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the blocks' own data at commit 37105ab and no rule covers saving a page as a template.
- **Arabic and RTL:** The template's own blocks keep their directions.

### DSG-32301 A template a user changes after pages use it

- **Parent / sub-features:** child of DSG-32300, children DSG-32301.1 (the change), DSG-32301.2 (the reader), DSG-32301.3 (limits)
- **What it does:** Applies a changed template to new pages only, and never changes pages already made from it.
- **Rules and edge cases:**
  - 1. A changed template applies to pages made after the change, on the rule in DSG-32300.
  - 2. The app never changes a page already made from a template, on the rule in DSG-32304.
  - 3. A user who changes a template sees a plain line about pages already made, on the rule in DSG-32301.
  - 4. The app never reaches into a page someone shared, on the rule in DSG-32301.
  - 5. A user who makes a new page sees the changed blocks, on the rule in DSG-32300.
  - 6. The app never counts a changed template as a new one, on the rule in DSG-32304.
  - 7. A user who changes it back sees the next page as before, on the rule in DSG-32301.
- **Data:** the template's own blocks.
- **API and events:** none.
- **UI:** the page menu; states: template changed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-32300.
- **Acceptance:**
  - [ ] New pages changed.
  - [ ] Old pages kept.
  - [ ] Line shown.
  - [ ] Shared pages untouched.
  - [ ] Change back works.
- **Test plan:** unit (change path), manual script (change a template used by two pages).
- **Sources:** our design.
- **Baseline:** no rule covers a template changed after pages use it at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-32302 A page started from a template

- **Parent / sub-features:** child of DSG-32300, children DSG-32302.1 (the new page), DSG-32302.2 (the reader), DSG-32302.3 (limits)
- **What it does:** Starts a page from a template with its own blocks and no link back, and never copies a reader's own data into it.
- **Rules and edge cases:**
  - 1. A page started from a template has its own blocks, on the rule in DSG-32300.
  - 2. The app never keeps a link between a new page and its template, on the rule in DSG-32304.
  - 3. A user who starts a page sees the blocks ready to edit, on the rule in DSG-32302.
  - 4. The app never copies another reader's own ticks or notes into a new page, on the rule in DSG-32302.
  - 5. A reader of the new page sees it as any other, on the rule in DSG-32300.
  - 6. The app never counts a new page as a copy of the template for readers, on the rule in DSG-32304.
  - 7. A user who edits the new page sees the template unchanged, on the rule in DSG-32302.
- **Data:** the new page's own blocks.
- **API and events:** none.
- **UI:** the page; states: started from a template.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-32300.
- **Acceptance:**
  - [ ] Blocks ready.
  - [ ] No link back.
  - [ ] No reader data copied.
  - [ ] New page separate.
  - [ ] Template unchanged.
- **Test plan:** unit (new-page path), manual script (start a page from a template and edit it).
- **Sources:** our design.
- **Baseline:** no rule covers a page started from a template at commit 37105ab.
- **Arabic and RTL:** Direction follows each block's own text.

### DSG-32303 A template a guest can use

- **Parent / sub-features:** child of DSG-32300, children DSG-32303.1 (the guest), DSG-32303.2 (the reader), DSG-32303.3 (limits)
- **What it does:** Lets a guest start their own page from a template the user shares, and never lets the guest change the template.
- **Rules and edge cases:**
  - 1. A guest can start a page from a template the user shares, on the rule in DSG-32300.
  - 2. The app never lets a guest change the user's own template, on the rule in DSG-32304.
  - 3. A guest who starts a page sees it as their own, on the rule in DSG-32303.
  - 4. The app never shows a guest another guest's own page, on the rule in DSG-32303.
  - 5. A user who shares a template sees no guest's own page content, on the rule in DSG-32300.
  - 6. The app never counts a guest's own page as the user's, on the rule in DSG-32304.
  - 7. A user who stops sharing sees no new guest pages, on the rule in DSG-32303.
- **Data:** the template's own blocks.
- **API and events:** none.
- **UI:** the template's own page; states: used by a guest.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-32300.
- **Acceptance:**
  - [ ] Guest can start a page.
  - [ ] Template kept.
  - [ ] Guest's page private.
  - [ ] No content shown to the user.
  - [ ] Stop sharing works.
- **Test plan:** unit (guest path), manual script (share a template and start a page as a guest).
- **Sources:** our design.
- **Baseline:** no rule covers a template a guest can use at commit 37105ab.
- **Arabic and RTL:** Direction follows the guest's own text.

### DSG-32304 What a template never changes

- **Parent / sub-features:** child of DSG-32300, children DSG-32304.1 (the limits), DSG-32304.2 (the reader), DSG-32304.3 (limits)
- **What it does:** Keeps a template a set of blocks to start from, and never a change to the page it came from or to any page made from it.
- **Rules and edge cases:**
  - 1. A template never changes the page it came from, on the rule in DSG-32304.
  - 2. A template never changes a page already made from it, on the rule in DSG-32304.
  - 3. A template never changes another template, on the rule in DSG-32304.
  - 4. A template never changes what a search finds in the user's pages, on the rule in DSG-27900.
  - 5. A template never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 6. A template never changes a reader's own view of any page, on the rule in DSG-32304.
  - 7. A template never changes what the app stores about a reader, on the rule in DSG-32304.
- **Data:** none.
- **API and events:** none.
- **UI:** the page menu; states: any template.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-32300.
- **Acceptance:**
  - [ ] Original kept.
  - [ ] Made pages kept.
  - [ ] Other templates kept.
  - [ ] Search kept.
  - [ ] Style kept.
- **Test plan:** unit (no stored change), manual script (save, change and delete a template and compare the pages).
- **Sources:** our design.
- **Baseline:** no rule covers what a template never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
