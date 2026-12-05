# 07.161 Design marketplace: the item page after a reader takes it off the device

**Status:** reachable - `packages/db/src/repos/canvas.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The item page's installed state is MKT-8100 and taking a design off the device is MKT-11100. Items are read through `packages/db/src/repos/online.ts`.

### MKT-16100 The item page after a reader takes it off the device

- **Parent / sub-features:** child of MKT-8100, children MKT-16100.1 (the page), MKT-16100.2 (the button), MKT-16100.3 (limits)
- **What it does:** Shows the item page as a page for an item the reader no longer has, without losing their place.
- **Rules and edge cases:**
  - 1. The page after a removal shows the install button again and the app never leaves it showing installed.
  - 2. The app keeps the reader's place on the page and the app never sends them to the front page.
  - 3. The app keeps the reader's saved item and their note and the app never removes them, on the rule in MKT-9500.
  - 4. The app never shows the item as broken or unavailable after a removal.
  - 5. The app never asks the reader to confirm the removal on this page.
  - 6. The app never shows a line about a removal.
  - 7. The app shows the item's current count and the app never shows the number from before the removal, on the rule in MKT-16000.
- **Data:** item_installs read per reader.
- **API and events:** none.
- **UI:** the item page; states: installed, removed.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-8100, MKT-11100, MKT-16000.
- **Acceptance:**
  - [ ] Install button back.
  - [ ] Place kept.
  - [ ] Saved item kept.
  - [ ] Not shown as broken.
  - [ ] Current count shown.
- **Test plan:** unit (page after removal), manual script (remove an item, return to its page).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/online.ts` holds install rows at commit 37105ab and no rule covers the page after a removal.
- **Arabic and RTL:** Direction independent.

### MKT-16101 A page still holding the removed item's blocks

- **Parent / sub-features:** child of MKT-16100, children MKT-16101.1 (the page), MKT-16101.2 (the blocks), MKT-16101.3 (limits)
- **What it does:** Keeps a page's blocks readable after the item behind them is taken off the device.
- **Rules and edge cases:**
  - 1. A page that used a removed item keeps its blocks and shows them as they were and the app never blanks them.
  - 2. The app never deletes a block for a removal, on the rule in MKT-11100.
  - 3. The app shows the item page's install button to the page's owner and the app never installs it again on its own.
  - 4. The app never marks the blocks as broken in the page's outline.
  - 5. The app keeps the page saveable and the app never blocks a save for a removed item.
  - 6. The app never shows a line about a removed item on the page.
  - 7. The app keeps the blocks' own settings and the app never resets them for a removal.
- **Data:** page items kept after the install goes.
- **API and events:** none.
- **UI:** the page body; states: item installed, item removed.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/canvas.ts`.
- **Dependencies:** MKT-16100, MKT-11100, MKT-9300.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Nothing deleted.
  - [ ] Install offered to the owner.
  - [ ] Save works.
  - [ ] Settings kept.
- **Test plan:** unit (page after removal), manual script (remove an item used on a page, open the page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a page after its item is removed at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16102 The item page opened from a link after a removal

- **Parent / sub-features:** child of MKT-16100, children MKT-16102.1 (the link), MKT-16102.2 (the reader), MKT-16102.3 (limits)
- **What it does:** Keeps a link to an item the reader removed working, and installable again.
- **Rules and edge cases:**
  - 1. A link to an item the reader removed opens its page and the app never shows a page not found, on the rule in MKT-8600.
  - 2. The app shows the install button and the app never shows the item as already installed.
  - 3. The app keeps the reader's saved item and their note if they saved it before.
  - 4. The app never treats the reader as a new reader and never shows them a first visit screen, on the rule in MKT-12900.
  - 5. The app never shows a line about a removal on a link's page.
  - 6. The app keeps the reader's own place in the item's screenshots and the app never resets it.
  - 7. The app never counts a link's open as an install.
- **Data:** none beyond installs and saves.
- **API and events:** the item read returns the current state.
- **UI:** the item page; states: opened from a link.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16100, MKT-8600, MKT-12900.
- **Acceptance:**
  - [ ] Link opens the page.
  - [ ] Install offered.
  - [ ] Saved item kept.
  - [ ] No first visit screen.
  - [ ] Not counted as install.
- **Test plan:** unit (link after removal), manual script (save a link, remove the item, open the link).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers a link to a removed item at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16103 The item page in two tabs after a removal

- **Parent / sub-features:** child of MKT-16100, children MKT-16103.1 (the tabs), MKT-16103.2 (the button), MKT-16103.3 (limits)
- **What it does:** Keeps both tabs right when the reader removes an item in one of them.
- **Rules and edge cases:**
  - 1. A removal in one tab shows the install button in the other and the app never leaves it showing installed, on the rule in MKT-15000.
  - 2. The app never installs the item again because the other tab still shows it installed.
  - 3. The app keeps each tab's own place on the page.
  - 4. The app never shows a line about two tabs.
  - 5. A tap on the stale installed button reads the item again before acting and the app never acts on an old state.
  - 6. The app never counts the stale tap as an install.
  - 7. The app keeps the count right when the reader installs again from either tab, on the rule in MKT-16000.
- **Data:** none beyond installs.
- **API and events:** the removal reaches the other tab.
- **UI:** the item page; states: removed here, stale there.
- **Repo placement:** core marketplace module, db repo `packages/db/src/repos/online.ts`.
- **Dependencies:** MKT-16100, MKT-15000, MKT-16000.
- **Acceptance:**
  - [ ] Both tabs show install.
  - [ ] No automatic reinstall.
  - [ ] Stale tap reads again.
  - [ ] Not counted.
  - [ ] Count right.
- **Test plan:** unit (two tabs after a removal), manual script (remove in one tab, look at the other).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers two tabs after a removal at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-16104 What the page never does after a removal

- **Parent / sub-features:** child of MKT-16100, children MKT-16104.1 (no nag), MKT-16104.2 (no report), MKT-16104.3 (limits)
- **What it does:** Keeps the item page from asking the reader back, reporting them or losing their saved work.
- **Rules and edge cases:**
  - 1. The page never asks the reader to install the item again and the app never shows a line suggesting it.
  - 2. The app never reports a removal from the item page and never counts page opens after one.
  - 3. The app never tells the publisher that a reader removed their item.
  - 4. The app never removes a saved item or a note for a removal, on the rule in MKT-9500.
  - 5. The app never shows the item as unavailable to the reader, on the rule in MKT-16100.
  - 6. The app never keeps the removed item's files for the page's preview.
  - 7. The help states in one sentence that removing an item leaves its page open to install again.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings, help page.
- **Dependencies:** MKT-16100, MKT-9500.
- **Acceptance:**
  - [ ] No prompt to reinstall.
  - [ ] Nothing reported.
  - [ ] Publisher not told.
  - [ ] Saved item kept.
  - [ ] Behaviour stated.
- **Test plan:** copy review, manual script (remove an item and reopen its page).
- **Sources:** our design.
- **Baseline:** `[ ]` no rule covers what the page may not do after a removal at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
