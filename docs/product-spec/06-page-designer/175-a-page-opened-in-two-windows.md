# 06.175 Page designer: a page opened in two windows

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Editing text in place is DSG-3400 and the history is DSG-2200. A page is read through `packages/db/src/repos/canvas.ts`.

### DSG-17500 A page opened in two windows

- **Parent / sub-features:** child of DSG-3400, children DSG-17500.1 (the second window), DSG-17500.2 (the text), DSG-17500.3 (limits)
- **What it does:** Keeps a page usable when the same user has it open in two windows at once.
- **Rules and edge cases:**
  - 1. A page opened in a second window shows the page as it stands when the window opens and the app never leaves the second window empty.
  - 2. A change made in one window appears in the other within a few seconds and the app never shows the two windows as the same page without the change.
  - 3. The app never blocks the second window and the app never asks the user to close it.
  - 4. The app never shows a line about another window.
  - 5. A page the user may not edit opens read only in both windows, on the rule in DSG-4200.
  - 6. The app keeps the user's own place in each window and the app never moves the other window's scroll.
  - 7. The app records one history entry per change and the app never records the same change twice, on the rule in DSG-2200.
- **Data:** the page and its blocks.
- **API and events:** none.
- **UI:** the page screen; states: one window, two windows, change arriving.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`, page screen (path unknown at 37105ab).
- **Dependencies:** DSG-3400, DSG-2200, DSG-4200.
- **Acceptance:**
  - [ ] Second window shows the page.
  - [ ] Change appears in both.
  - [ ] Second window not blocked.
  - [ ] No line shown.
  - [ ] One history entry per change.
- **Test plan:** unit (page read for a second window), manual script (open the same page in two windows and type in one).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` reads and writes blocks at commit 37105ab and no rule covers two windows on one page.
- **Arabic and RTL:** Each window keeps the page's own direction.

### DSG-17501 A block the second window does not have

- **Parent / sub-features:** child of DSG-17500, children DSG-17501.1 (the block), DSG-17501.2 (the place), DSG-17501.3 (limits)
- **What it does:** Places a block added in one window into the other window's page in the right order.
- **Rules and edge cases:**
  - 1. A block added in one window appears in the other at its own place in the page and the app never puts it at the end.
  - 2. The app never duplicates the block for the user who added it.
  - 3. The app keeps the block's own text as the first window wrote it.
  - 4. The app never shows the block twice while it arrives.
  - 5. The app keeps the other window's cursor where the user left it and the app never jumps it to the new block.
  - 6. The app never shows a line about a new block.
  - 7. A block the user cannot see in the other window stays hidden there, on the rule in DSG-14103.
- **Data:** the block and its position.
- **API and events:** none.
- **UI:** the page screen; states: block arriving.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17500, DSG-14103.
- **Acceptance:**
  - [ ] Block in the right place.
  - [ ] Not duplicated.
  - [ ] Text kept.
  - [ ] Cursor kept.
  - [ ] No line shown.
- **Test plan:** unit (block arrival order), manual script (add a block in one window and watch the other).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a block arriving in a second window at commit 37105ab.
- **Arabic and RTL:** The block takes the page's direction.

### DSG-17502 A change made in both windows

- **Parent / sub-features:** child of DSG-17500, children DSG-17502.1 (the clash), DSG-17502.2 (the text), DSG-17502.3 (limits)
- **What it does:** Keeps both versions of a block's text when the user types in two windows at once.
- **Rules and edge cases:**
  - 1. A block changed in both windows keeps the text of the window that saved last and the app never drops the other text silently.
  - 2. The app keeps the other text where the user can reach it and the app never hides it, on the rule in DSG-11200.
  - 3. The app never merges two texts word by word.
  - 4. The app never shows a line about a clash in the page itself.
  - 5. The app records one history entry for the kept text.
  - 6. The app keeps the block's own place in the page.
  - 7. A guest's change and the owner's change are kept on the same rule, on the rule in DSG-2900.
- **Data:** the block's text and its earlier version.
- **API and events:** none.
- **UI:** the page screen; states: one version, two versions.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17500, DSG-11200, DSG-2900.
- **Acceptance:**
  - [ ] Last text kept.
  - [ ] Other text reachable.
  - [ ] No word merge.
  - [ ] No line in the page.
  - [ ] One history entry.
- **Test plan:** unit (two writers on one block), manual script (type in both windows and save).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two writers on one block at commit 37105ab.
- **Arabic and RTL:** Each kept text keeps its own direction.

### DSG-17503 Undo in the second window

- **Parent / sub-features:** child of DSG-17500, children DSG-17503.1 (the undo), DSG-17503.2 (the history), DSG-17503.3 (limits)
- **What it does:** Keeps an undo in one window from removing another window's change.
- **Rules and edge cases:**
  - 1. An undo in one window removes that window's own last change and the app never removes the other window's change.
  - 2. The app keeps the other window's change in the history and the app never rewrites it.
  - 3. The app never undoes a change made before the window opened.
  - 4. The app keeps the redo of an undone change for that window alone.
  - 5. The app never shows a line about an undo in the other window.
  - 6. The app keeps the page's own order of history entries, on the rule in DSG-2200.
  - 7. A page a guest may not edit has no undo in either window, on the rule in DSG-4200.
- **Data:** the history entries.
- **API and events:** none.
- **UI:** the page screen; states: undo available, undo of another window.
- **Repo placement:** db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** DSG-17500, DSG-2200, DSG-4200.
- **Acceptance:**
  - [ ] Own change undone.
  - [ ] Other change kept.
  - [ ] Older change not undone.
  - [ ] Redo kept per window.
  - [ ] No line shown.
- **Test plan:** unit (undo with two windows), manual script (change in both windows and undo in one).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers an undo across two windows at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-17504 What a second window never does

- **Parent / sub-features:** child of DSG-17500, children DSG-17504.1 (no lock), DSG-17504.2 (no report), DSG-17504.3 (limits)
- **What it does:** Keeps a second window from locking the page, reporting the user or losing their place.
- **Rules and edge cases:**
  - 1. A second window never locks a block against the first window and the app never shows a lock at all.
  - 2. The app never reports how many windows a user keeps open.
  - 3. The app never counts a page as read twice because it is open twice, on the rule in DSG-9500.
  - 4. The app never tells a guest that another window is open.
  - 5. The app never closes the older window when a newer one opens.
  - 6. The app never loses a change because a window was closed without a save, on the rule in DSG-11200.
  - 7. The help states in one sentence that a page can be open in more than one window.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** DSG-17500, DSG-9500, DSG-11200.
- **Acceptance:**
  - [ ] No lock.
  - [ ] Nothing reported.
  - [ ] Not counted twice.
  - [ ] Older window kept.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (open two windows and read the help).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what a second window may not do at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
