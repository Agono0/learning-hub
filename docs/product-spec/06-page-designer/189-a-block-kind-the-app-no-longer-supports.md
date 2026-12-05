# 06.189 Page designer: a block kind the app no longer supports

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The list of block kinds is DSG-8800 and one block that will not draw is DSG-7300. Blocks are read through `packages/db/src/repos/canvas.ts`.

### DSG-18900 A block kind the app no longer supports

- **Parent / sub-features:** child of DSG-8800, children DSG-18900.1 (the block), DSG-18900.2 (the page), DSG-18900.3 (limits)
- **What it does:** Keeps an old block's own text readable on a page the app still opens.
- **Rules and edge cases:**
  - 1. A block of a kind the app no longer supports shows its own text as plain text and the app never drops it, on the rule in DSG-7300.
  - 2. The app keeps the block's own place among the page's blocks.
  - 3. The app never converts the block to another kind.
  - 4. The app never shows a line about an old block on the page.
  - 5. The app keeps the block's own text saveable where the user may edit the page.
  - 6. The app never blocks the page from opening for one old block.
  - 7. A page with two old blocks shows both as plain text and the app never shows one.
- **Data:** the block and its own kind.
- **API and events:** none.
- **UI:** the page screen; states: supported, old kind.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-8800, DSG-7300.
- **Acceptance:**
  - [ ] Text shown.
  - [ ] Place kept.
  - [ ] No conversion.
  - [ ] Page opens.
  - [ ] Both old blocks shown.
- **Test plan:** unit (unknown block kind), manual script (open a page holding a block of a removed kind).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` reads block kinds at commit 37105ab and no rule covers a kind the app no longer supports.
- **Arabic and RTL:** The text keeps its own direction.

### DSG-18901 An old block a user tries to edit

- **Parent / sub-features:** child of DSG-18900, children DSG-18901.1 (the edit), DSG-18901.2 (the block), DSG-18901.3 (limits)
- **What it does:** Keeps an old block's own text editable as plain text without losing what it held.
- **Rules and edge cases:**
  - 1. A user who edits an old block changes its plain text and the app never loses the text it held before.
  - 2. The app keeps the block's own kind so a later app version can read it again.
  - 3. The app never turns an edit into a new block of a supported kind without the user.
  - 4. The app records the edit in the page's history once, on the rule in DSG-2200.
  - 5. The app never shows a line about an old kind during an edit.
  - 6. The app keeps the block's own place after an edit.
  - 7. A user who deletes an old block loses only that block and the app keeps the page's other blocks.
- **Data:** the block's own kind and text.
- **API and events:** none.
- **UI:** the page screen; states: old block edited.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18900, DSG-2200.
- **Acceptance:**
  - [ ] Plain text edited.
  - [ ] Kind kept.
  - [ ] No silent conversion.
  - [ ] One history entry.
  - [ ] Other blocks kept.
- **Test plan:** unit (edit an old block), manual script (edit and save a block of a removed kind).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers editing an old block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18902 An old block a guest reads

- **Parent / sub-features:** child of DSG-18900, children DSG-18902.1 (the guest), DSG-18902.2 (the block), DSG-18902.3 (limits)
- **What it does:** Keeps a guest's page readable when it holds a block kind their app does not know.
- **Rules and edge cases:**
  - 1. A guest whose app is older sees an unknown block's own text as plain text and the app never shows an empty place, on the rule in DSG-18900.
  - 2. The app keeps the guest's own reading place.
  - 3. The app never shows the block's own raw data to a guest.
  - 4. The app never asks the guest to update the app to read the page.
  - 5. The app never shows a line about a version to a guest.
  - 6. The app keeps the page's other blocks as they were.
  - 7. A guest who copies the page's text gets the old block's own text.
- **Data:** none.
- **API and events:** none.
- **UI:** the guest page; states: unknown block.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18900.
- **Acceptance:**
  - [ ] Text shown.
  - [ ] No empty place.
  - [ ] No raw data shown.
  - [ ] No update asked.
  - [ ] Copied text holds it.
- **Test plan:** unit (guest with an older app), manual script (open a page with an old block as a guest).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a guest reading an old block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-18903 An old block in a page's own search

- **Parent / sub-features:** child of DSG-18900, children DSG-18903.1 (the search), DSG-18903.2 (the block), DSG-18903.3 (limits)
- **What it does:** Keeps an old block's own text findable by the page's own search.
- **Rules and edge cases:**
  - 1. A search over a page finds the text an old block holds, on the rule in DSG-12000.
  - 2. The app shows the block's own place in the page for a match.
  - 3. The app never skips an old block in a search.
  - 4. The app never reorders blocks for a match.
  - 5. The app never shows a line about an old kind in a search result.
  - 6. The app keeps a match's own highlighting on the plain text.
  - 7. A search with no match shows no match and the app never shows the old block instead.
- **Data:** none.
- **API and events:** none.
- **UI:** the page screen; states: match in an old block.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-18900, DSG-12000.
- **Acceptance:**
  - [ ] Text found.
  - [ ] Place shown.
  - [ ] No block skipped.
  - [ ] Highlight on the text.
  - [ ] No match stays empty.
- **Test plan:** unit (search over old blocks), manual script (search a word held in an old block).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a search finding an old block at commit 37105ab.
- **Arabic and RTL:** The highlight follows the text's own direction.

### DSG-18904 What an old block never does

- **Parent / sub-features:** child of DSG-18900, children DSG-18904.1 (no drop), DSG-18904.2 (no report), DSG-18904.3 (limits)
- **What it does:** Keeps an old block from being deleted, sent out or turned into something else.
- **Rules and edge cases:**
  - 1. An old block is never deleted from a page for its kind.
  - 2. The app never sends a block's own raw data anywhere.
  - 3. The app never reports how many old blocks a user's pages hold.
  - 4. The app never converts an old block on a page open.
  - 5. The app never hides an old block from a page's count of blocks, on the rule in DSG-8800.
  - 6. The app never blocks a page from being shared for holding an old block.
  - 7. The help states in one sentence that a page keeps every block it holds.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-18900, DSG-8800.
- **Acceptance:**
  - [ ] Block kept.
  - [ ] Nothing sent.
  - [ ] Nothing reported.
  - [ ] No conversion on open.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open a page with an old block and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what an old block may not cause at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
