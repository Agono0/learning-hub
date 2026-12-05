# 06.309 Page designer: a page the user has open in two windows

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. An undo after reopening a page is DSG-8200, a page the user cannot save is DSG-28400, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-30900 A page the user has open in two windows

- **Parent / sub-features:** child of DSG-8200, children DSG-30900.1 (the two windows), DSG-30900.2 (the reader), DSG-30900.3 (limits)
- **What it does:** Keeps two windows on one page in step, and never lets the older window write over the newer one without a word.
- **Rules and edge cases:**
  - 1. A page open in two windows shows the same blocks in both, on the rule in DSG-8200.
  - 2. The app never lets the older window write over the newer one without a word, on the rule in DSG-30904.
  - 3. A user who changes a block in one window sees the other catch up, on the rule in DSG-30900.
  - 4. The app never keeps two versions of one block without saying so, on the rule in DSG-30900.
  - 5. A reader sees one version of the page, on the rule in DSG-30902.
  - 6. The app never counts a second window as a second editor, on the rule in DSG-30904.
  - 7. A user who closes one window keeps the changes from both, on the rule in DSG-30901.
- **Data:** the page's own blocks and their versions.
- **API and events:** none.
- **UI:** two windows; states: in step.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-8200.
- **Acceptance:**
  - [ ] Both windows match.
  - [ ] No silent overwrite.
  - [ ] Other window catches up.
  - [ ] One version for readers.
  - [ ] Changes kept on close.
- **Test plan:** unit (two-window path), manual script (edit a page in two windows).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own blocks at commit 37105ab and no rule covers two windows on one page.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-30901 A change made in the second window

- **Parent / sub-features:** child of DSG-30900, children DSG-30901.1 (the change), DSG-30901.2 (the reader), DSG-30901.3 (limits)
- **What it does:** Applies a change from either window, and never asks the user to pick one when the two do not touch the same block.
- **Rules and edge cases:**
  - 1. A change made in the second window reaches the page, on the rule in DSG-30900.
  - 2. The app never asks the user to choose when the two changes touch different blocks, on the rule in DSG-30904.
  - 3. A user who changes two different blocks sees both kept, on the rule in DSG-30901.
  - 4. The app never drops a change because the other window was open, on the rule in DSG-30901.
  - 5. A reader sees both changes after a reload, on the rule in DSG-30900.
  - 6. The app never counts a second change as a conflict, on the rule in DSG-30904.
  - 7. A user who undoes in one window sees the undo in both, on the rule in DSG-8200.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** two windows; states: change applied.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-30900.
- **Acceptance:**
  - [ ] Change applied.
  - [ ] No choice asked.
  - [ ] Both kept.
  - [ ] Nothing dropped.
  - [ ] Undo seen in both.
- **Test plan:** unit (change path), manual script (change two blocks, one per window).
- **Sources:** our design.
- **Baseline:** no rule covers a change made in the second window at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-30902 Two windows that change the same block

- **Parent / sub-features:** child of DSG-30900, children DSG-30902.1 (the clash), DSG-30902.2 (the reader), DSG-30902.3 (limits)
- **What it does:** Shows the user both versions of one block when two windows changed it, and never picks one for them.
- **Rules and edge cases:**
  - 1. A block changed in both windows shows the user both versions side by side in plain words, on the rule in DSG-30900.
  - 2. The app never picks one version for the user, on the rule in DSG-30904.
  - 3. A user who picks one sees it on the page at once, on the rule in DSG-30902.
  - 4. The app never merges two versions of one block on its own, on the rule in DSG-30902.
  - 5. A reader sees one version, the one the user picked, on the rule in DSG-30900.
  - 6. The app never counts a clash as a lost block, on the rule in DSG-30904.
  - 7. A user who leaves the page without picking sees both versions kept for the next open, on the rule in DSG-30902.
- **Data:** the block's own versions.
- **API and events:** none.
- **UI:** two windows; states: clash shown.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-30900.
- **Acceptance:**
  - [ ] Both versions shown.
  - [ ] No pick made.
  - [ ] Pick applied at once.
  - [ ] No merge.
  - [ ] Both kept on leaving.
- **Test plan:** unit (clash path), manual script (change one block in both windows).
- **Sources:** our design.
- **Baseline:** no rule covers two windows that change the same block at commit 37105ab.
- **Arabic and RTL:** Both versions read in the page's own direction.

### DSG-30903 A page open on two devices

- **Parent / sub-features:** child of DSG-30900, children DSG-30903.1 (the second device), DSG-30903.2 (the reader), DSG-30903.3 (limits)
- **What it does:** Keeps a page in step across a laptop and a phone, and never lets a device that was offline overwrite newer work.
- **Rules and edge cases:**
  - 1. A page open on a laptop and a phone shows the same blocks, on the rule in DSG-30900.
  - 2. The app never lets a device that was offline overwrite newer work, on the rule in DSG-30904.
  - 3. A user who edits on the phone sees the laptop catch up, on the rule in DSG-30903.
  - 4. The app never asks the user to sync by hand, on the rule in DSG-30903.
  - 5. A reader sees the newer work on either device, on the rule in DSG-30900.
  - 6. The app never counts a second device as a second page, on the rule in DSG-30904.
  - 7. A user who was offline sees their own changes offered, not applied, on the rule in DSG-30903.
- **Data:** the page's own blocks.
- **API and events:** none.
- **UI:** two devices; states: in step.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-30900.
- **Acceptance:**
  - [ ] Same blocks on both.
  - [ ] No stale overwrite.
  - [ ] Other device catches up.
  - [ ] No manual sync.
  - [ ] Offline changes offered.
- **Test plan:** unit (device path), manual script (edit the same page on a laptop and a phone, one offline).
- **Sources:** our design.
- **Baseline:** no rule covers a page open on two devices at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-30904 What a second window never changes

- **Parent / sub-features:** child of DSG-30900, children DSG-30904.1 (the limits), DSG-30904.2 (the reader), DSG-30904.3 (limits)
- **What it does:** Keeps a second window a view of one page, and never a second page, a second guest link or a second set of settings.
- **Rules and edge cases:**
  - 1. A second window never creates a second page, on the rule in DSG-30904.
  - 2. A second window never changes the page's own guest link, on the rule in DSG-26800.
  - 3. A second window never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 4. A second window never changes another page's own blocks, on the rule in DSG-30904.
  - 5. A second window never changes what a search finds in the page, on the rule in DSG-27900.
  - 6. A second window never changes what a reader sees while it is open, on the rule in DSG-30904.
  - 7. A second window never changes what the app stores about the user, on the rule in DSG-30904.
- **Data:** none.
- **API and events:** none.
- **UI:** two windows; states: any.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own blocks.
- **Dependencies:** DSG-30900.
- **Acceptance:**
  - [ ] One page only.
  - [ ] Guest link kept.
  - [ ] Style kept.
  - [ ] Other pages kept.
  - [ ] Reader's view steady.
- **Test plan:** unit (no stored change), manual script (open a page twice and compare the page's own settings).
- **Sources:** our design.
- **Baseline:** no rule covers what a second window never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
