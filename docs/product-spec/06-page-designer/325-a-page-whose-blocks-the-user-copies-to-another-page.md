# 06.325 Page designer: a page whose own blocks the user copies to another page

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block the user duplicates on one page is DSG-31900, a page whose style the user takes from another page is DSG-28200, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-32500 A page whose own blocks the user copies to another page

- **Parent / sub-features:** child of DSG-31900, children DSG-32500.1 (the copy), DSG-32500.2 (the reader), DSG-32500.3 (limits)
- **What it does:** Copies blocks from one of the user's own pages onto another, and never changes the page they came from.
- **Rules and edge cases:**
  - 1. A user copies blocks from one of their own pages onto another, on the rule in DSG-31900.
  - 2. The app never changes the page a block was copied from, on the rule in DSG-32504.
  - 3. A user who copies sees the blocks land in the order they picked them, on the rule in DSG-32500.
  - 4. The app never copies a block the user did not pick, on the rule in DSG-32500.
  - 5. A reader of the second page sees the copied blocks as any other, on the rule in DSG-32502.
  - 6. The app never counts a copied block as a link between pages, on the rule in DSG-32504.
  - 7. A user who edits a copy sees the original kept, on the rule in DSG-32501.
- **Data:** the second page's own blocks.
- **API and events:** none.
- **UI:** the page menu; states: copied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-31900.
- **Acceptance:**
  - [ ] Copy across pages.
  - [ ] Original kept.
  - [ ] Order kept.
  - [ ] Only picked blocks.
  - [ ] Edits stay apart.
- **Test plan:** unit (copy path), manual script (copy three blocks between two pages).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the blocks' own data at commit 37105ab and no rule covers copying blocks between pages.
- **Arabic and RTL:** Each copied block keeps its own direction.

### DSG-32501 A copy that lands on a page someone else edits

- **Parent / sub-features:** child of DSG-32500, children DSG-32501.1 (the clash), DSG-32501.2 (the reader), DSG-32501.3 (limits)
- **What it does:** Adds the copied blocks without touching blocks someone else is editing, and never overwrites another person's work.
- **Rules and edge cases:**
  - 1. Copied blocks land beside what another person has, on the rule in DSG-31900.
  - 2. The app never overwrites a block another person is editing, on the rule in DSG-32504.
  - 3. A user who copies onto a page being edited sees one plain line that it changed, on the rule in DSG-32501.
  - 4. The app never changes the other person's own place in the page, on the rule in DSG-32501.
  - 5. A reader who reloads sees both sets of blocks, on the rule in DSG-32500.
  - 6. The app never counts the copy as a conflict, on the rule in DSG-32504.
  - 7. A user who copies again sees the new blocks added below, on the rule in DSG-32501.
- **Data:** the second page's own blocks.
- **API and events:** none.
- **UI:** the page; states: copied onto a busy page.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-32500.
- **Acceptance:**
  - [ ] Both sets kept.
  - [ ] Nothing overwritten.
  - [ ] Line shown.
  - [ ] Other person's place kept.
  - [ ] Second copy appends.
- **Test plan:** unit (clash path), manual script (copy onto a page open in two windows).
- **Sources:** our design.
- **Baseline:** no rule covers a copy that lands on a page someone else edits at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-32502 A block the user copies without its picture

- **Parent / sub-features:** child of DSG-32500, children DSG-32502.1 (the picture), DSG-32502.2 (the reader), DSG-32502.3 (limits)
- **What it does:** Says plainly when a copied block's picture did not come with it, and never leaves a gap that looks like a picture.
- **Rules and edge cases:**
  - 1. A copied block whose picture did not come says so in one plain line, on the rule in DSG-31900.
  - 2. The app never shows an empty frame where a picture should be, on the rule in DSG-32504.
  - 3. A user who sees the line can add the picture again on the second page, on the rule in DSG-32502.
  - 4. The app never swaps in another picture, on the rule in DSG-32502.
  - 5. A reader of the second page sees the block's words without the picture, on the rule in DSG-32500.
  - 6. The app never counts a missing picture as a broken block, on the rule in DSG-32504.
  - 7. A user who adds it sees the block whole, on the rule in DSG-32502.
- **Data:** the second page's own blocks.
- **API and events:** none.
- **UI:** the page; states: picture missing.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-32500.
- **Acceptance:**
  - [ ] Line shown.
  - [ ] No empty frame.
  - [ ] Picture addable.
  - [ ] Nothing swapped.
  - [ ] Block whole after.
- **Test plan:** unit (picture path), manual script (copy a block whose picture is large).
- **Sources:** our design.
- **Baseline:** no rule covers a copied block without its picture at commit 37105ab.
- **Arabic and RTL:** Direction follows the block's own text.

### DSG-32503 A block the user copies from a page they no longer own

- **Parent / sub-features:** child of DSG-32500, children DSG-32503.1 (the old page), DSG-32503.2 (the reader), DSG-32503.3 (limits)
- **What it does:** Copies only what the user still owns, and never copies a block from a page taken back from them.
- **Rules and edge cases:**
  - 1. A user copies from a page they still own, on the rule in DSG-31900.
  - 2. The app never copies a block from a page taken back from the user, on the rule in DSG-32504.
  - 3. A user who tries sees one plain line that the page is not theirs, on the rule in DSG-32503.
  - 4. The app never keeps a copy made before the page was taken back, on the rule in DSG-32503.
  - 5. A reader of the second page sees nothing from the old page, on the rule in DSG-32500.
  - 6. The app never counts a refused copy as a deletion, on the rule in DSG-32504.
  - 7. A user who copies from their own page again sees it work, on the rule in DSG-32503.
- **Data:** the second page's own blocks.
- **API and events:** none.
- **UI:** the page menu; states: page not the user's.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-32500.
- **Acceptance:**
  - [ ] Refusal stated.
  - [ ] Nothing copied.
  - [ ] No leftover copy.
  - [ ] Second page clean.
  - [ ] Own page works.
- **Test plan:** unit (ownership path), manual script (copy from a page the user was removed from).
- **Sources:** our design.
- **Baseline:** no rule covers a copy from a page the user no longer owns at commit 37105ab.
- **Arabic and RTL:** The line reads in the user's own direction.

### DSG-32504 What a copy between pages never changes

- **Parent / sub-features:** child of DSG-32500, children DSG-32504.1 (the limits), DSG-32504.2 (the reader), DSG-32504.3 (limits)
- **What it does:** Keeps a copy a way to reuse blocks, and never a change to the first page, its readers or the second page's own style.
- **Rules and edge cases:**
  - 1. A copy never changes the first page's own blocks, on the rule in DSG-32504.
  - 2. A copy never changes the first page's own readers, on the rule in DSG-32504.
  - 3. A copy never changes the second page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 4. A copy never changes the second page's own order for the blocks already there, on the rule in DSG-31900.
  - 5. A copy never changes what a search finds in either page, on the rule in DSG-27900.
  - 6. A copy never changes a reader's own view of the first page, on the rule in DSG-32504.
  - 7. A copy never changes what the app stores about a reader, on the rule in DSG-32504.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any copy.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks' own data.
- **Dependencies:** DSG-32500.
- **Acceptance:**
  - [ ] First page kept.
  - [ ] Readers kept.
  - [ ] Style kept.
  - [ ] Order kept.
  - [ ] Search kept.
- **Test plan:** unit (no stored change), manual script (copy blocks and compare both pages).
- **Sources:** our design.
- **Baseline:** no rule covers what a copy between pages never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
