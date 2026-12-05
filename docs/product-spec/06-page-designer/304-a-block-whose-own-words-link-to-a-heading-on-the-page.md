# 06.304 Page designer: a block whose own words link to a heading on the page

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A link in a block is DSG-10000, a page's own links the user checks before sharing is DSG-29700, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-30400 A block whose own words link to a heading on the page

- **Parent / sub-features:** child of DSG-10000, children DSG-30400.1 (the jump), DSG-30400.2 (the reader), DSG-30400.3 (limits)
- **What it does:** Lets the user point words at a heading on the same page, and never sends a reader to a heading that is gone.
- **Rules and edge cases:**
  - 1. Words the user links to a heading jump to that heading on the same page, on the rule in DSG-10000.
  - 2. The app never sends a reader to a heading the user removed, on the rule in DSG-30404.
  - 3. A user who links words sees the heading's own title in the editor, on the rule in DSG-30400.
  - 4. The app never links to a heading in another page through this rule, on the rule in DSG-30400.
  - 5. A reader who taps the words sees the heading at the top of their screen, on the rule in DSG-30402.
  - 6. The app never counts a jump as a page view, on the rule in DSG-30404.
  - 7. A user who renames a heading sees the link still work, on the rule in DSG-30401.
- **Data:** the words' own target heading.
- **API and events:** none.
- **UI:** the block editor; states: link set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-10000.
- **Acceptance:**
  - [ ] Jump works.
  - [ ] No jump to a removed heading.
  - [ ] Heading title shown.
  - [ ] Same page only.
  - [ ] Link survives a rename.
- **Test plan:** unit (jump path), manual script (link words to a heading and tap them as a reader).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the block's own data at commit 37105ab and no rule covers words linking to a heading on the same page.
- **Arabic and RTL:** The jump keeps its own place whatever the page's direction is.

### DSG-30401 A heading the user renames after linking to it

- **Parent / sub-features:** child of DSG-30400, children DSG-30401.1 (the rename), DSG-30401.2 (the reader), DSG-30401.3 (limits)
- **What it does:** Keeps a link working when its heading is renamed, and never leaves the words pointing at a title that no longer exists.
- **Rules and edge cases:**
  - 1. A renamed heading keeps every link to it working, on the rule in DSG-30400.
  - 2. The app never leaves words pointing at an old title, on the rule in DSG-30404.
  - 3. A user who renames a heading sees the link's own title change with it, on the rule in DSG-30401.
  - 4. The app never breaks a link for a reader with the page already open, on the rule in DSG-30401.
  - 5. A reader who taps the words after a rename lands on the heading, on the rule in DSG-30400.
  - 6. The app never counts a rename as a new link, on the rule in DSG-30404.
  - 7. A user who renames a heading twice sees one title in the editor, on the rule in DSG-30401.
- **Data:** the words' own target heading.
- **API and events:** none.
- **UI:** the block editor; states: heading renamed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30400.
- **Acceptance:**
  - [ ] Links still work.
  - [ ] New title shown.
  - [ ] Open pages unaffected.
  - [ ] Reader lands on the heading.
  - [ ] One title in the editor.
- **Test plan:** unit (rename path), manual script (rename a linked heading and tap the words).
- **Sources:** our design.
- **Baseline:** no rule covers a heading the user renames after linking at commit 37105ab.
- **Arabic and RTL:** The title reads in the page's own direction.

### DSG-30402 A jump a reader makes on a long page

- **Parent / sub-features:** child of DSG-30400, children DSG-30402.1 (the long page), DSG-30402.2 (the reader), DSG-30402.3 (limits)
- **What it does:** Puts the heading at the top of a reader's screen on a long page, and never loses their own place with no way back.
- **Rules and edge cases:**
  - 1. A jump on a long page puts the heading at the top of the reader's screen, on the rule in DSG-30400.
  - 2. The app never loses the reader's own place without a way back, on the rule in DSG-30402.
  - 3. A reader who jumps sees a plain way back to where they were, on the rule in DSG-30402.
  - 4. The app never scrolls a reader past the heading, on the rule in DSG-30404.
  - 5. A user who tests the jump sees the same result as a reader, on the rule in DSG-30400.
  - 6. The app never counts a jump as a view of the heading's own block, on the rule in DSG-30404.
  - 7. A reader who jumps twice sees the second heading at the top, on the rule in DSG-30402.
- **Data:** the words' own target heading.
- **API and events:** none.
- **UI:** the block for a reader; states: jumped.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30400.
- **Acceptance:**
  - [ ] Heading at the top.
  - [ ] Way back shown.
  - [ ] Nothing scrolled past.
  - [ ] Same result for the user.
  - [ ] Second jump works.
- **Test plan:** unit (long page path), manual script (jump on a page of many screens and return).
- **Sources:** our design.
- **Baseline:** no rule covers a jump a reader makes on a long page at commit 37105ab.
- **Arabic and RTL:** Direction follows the page's own text.

### DSG-30403 A link whose heading the user deletes

- **Parent / sub-features:** child of DSG-30400, children DSG-30403.1 (the deleted heading), DSG-30403.2 (the reader), DSG-30403.3 (limits)
- **What it does:** Warns the user before a heading they link to is deleted, and never leaves words that go nowhere.
- **Rules and edge cases:**
  - 1. A user who deletes a linked heading sees a plain warning first, on the rule in DSG-30400.
  - 2. The app never leaves words that go nowhere after a delete, on the rule in DSG-30404.
  - 3. A user who deletes anyway sees the words become plain text, on the rule in DSG-30403.
  - 4. The app never deletes the heading on its own, on the rule in DSG-30403.
  - 5. A reader sees no jump on words that lost their heading, on the rule in DSG-30400.
  - 6. The app never counts a lost heading as a broken page, on the rule in DSG-30404.
  - 7. A user who puts the heading back sees the words link again, on the rule in DSG-30403.
- **Data:** the words' own target heading.
- **API and events:** none.
- **UI:** the block editor; states: heading deleted.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30400.
- **Acceptance:**
  - [ ] Warning first.
  - [ ] No dead words.
  - [ ] Words become plain text.
  - [ ] No jump left.
  - [ ] Link back on restore.
- **Test plan:** unit (delete path), manual script (delete a linked heading and open the page).
- **Sources:** our design.
- **Baseline:** no rule covers a link whose heading the user deletes at commit 37105ab.
- **Arabic and RTL:** Direction follows the words' own text.

### DSG-30404 What a same-page link never does

- **Parent / sub-features:** child of DSG-30400, children DSG-30404.1 (the limits), DSG-30404.2 (the reader), DSG-30404.3 (limits)
- **What it does:** Keeps a same-page link a jump inside the page, and never a way out of it or a change to the page's own words.
- **Rules and edge cases:**
  - 1. A same-page link never sends a reader to another page, on the rule in DSG-10000.
  - 2. A same-page link never opens a new window, on the rule in DSG-30404.
  - 3. A same-page link never changes the heading's own words, on the rule in DSG-30400.
  - 4. A same-page link never changes the block's own position on the page, on the rule in DSG-30404.
  - 5. A same-page link never changes what a search finds in the page beyond the words' own text, on the rule in DSG-27900.
  - 6. A same-page link never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 7. A same-page link never changes what the app stores about the reader, on the rule in DSG-30404.
- **Data:** none.
- **API and events:** none.
- **UI:** the block; states: any same-page link.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block's own data.
- **Dependencies:** DSG-30400.
- **Acceptance:**
  - [ ] Nothing leaves the page.
  - [ ] No new window.
  - [ ] Heading words kept.
  - [ ] Position kept.
  - [ ] Style kept.
- **Test plan:** unit (no stored change), manual script (tap a same-page link and check nothing else opened).
- **Sources:** our design.
- **Baseline:** no rule covers what a same-page link never does at commit 37105ab.
- **Arabic and RTL:** Direction independent.
