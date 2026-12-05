# 06.211 Page designer: a block the user collapses

**Status:** reachable - `apps/web/src/lib/query-keys.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A block is stored through `packages/db/src/repos/canvas.ts`, a block the user locks in place is DSG-15000, and the page's outline is DSG-14500.

### DSG-21100 A block the user collapses

- **Parent / sub-features:** child of DSG-15000, children DSG-21100.1 (the block), DSG-21100.2 (the reader), DSG-21100.3 (limits)
- **What it does:** Lets a user hide a block's body while keeping its first line on the page, and never hides the block from anyone else.
- **Rules and edge cases:**
  - 1. A collapsed block shows its first line and a sign that there is more and the app never shows it empty.
  - 2. The collapse belongs to the reader who made it and the app never shows the block collapsed to the page's other readers.
  - 3. The app never deletes the block's text and never changes the page's own saved content.
  - 4. The app never collapses a block that holds a single line, because there is nothing to hide.
  - 5. A block the user collapses keeps its place in the page and the app never moves it to the end.
  - 6. The app never keeps a collapsed block collapsed after the user opens it again.
  - 7. The app never shows the collapse in the page's history, on the rule in DSG-4300.
- **Data:** the reader's own collapsed state for a block.
- **API and events:** none.
- **UI:** the page; states: open, collapsed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the block; `apps/web/src/lib/query-keys.ts` for the page's cache.
- **Dependencies:** DSG-15000.
- **Acceptance:**
  - [ ] First line shown.
  - [ ] Only the reader sees it.
  - [ ] Text kept.
  - [ ] Place kept.
  - [ ] Nothing in history.
- **Test plan:** unit (collapse state), manual script (collapse a long block and read the page in another account).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the blocks at commit 37105ab and no rule covers a block the reader collapses.
- **Arabic and RTL:** The sign sits on the side the page's direction puts it.

### DSG-21101 A collapsed block in a page's search

- **Parent / sub-features:** child of DSG-21100, children DSG-21101.1 (the search), DSG-21101.2 (the reader), DSG-21101.3 (limits)
- **What it does:** Finds words inside a collapsed block and opens the block when the reader jumps to them, and never leaves a reader on a hidden line.
- **Rules and edge cases:**
  - 1. A search inside a page finds a word in a collapsed block and the app never skips the block's hidden text.
  - 2. The app opens the block when the reader moves to a match inside it.
  - 3. The app never counts a match in a collapsed block as a match the reader cannot reach.
  - 4. A reader who moves past the match leaves the block open and the app never closes it behind them.
  - 5. The app never shows the number of matches differently for a collapsed block.
  - 6. A search for a word that appears only in a collapsed block shows that block's own line in the result, on the rule in DSG-21100.
  - 7. The app never collapses a block the reader just searched in, on their behalf.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: match in a collapsed block, opened.
- **Repo placement:** `apps/web/src/lib/query-keys.ts` for the page's cache; `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-21100.
- **Acceptance:**
  - [ ] Hidden text found.
  - [ ] Block opens.
  - [ ] Counts match.
  - [ ] Block stays open.
  - [ ] Nothing collapsed behind the reader.
- **Test plan:** unit (search across a collapsed block), manual script (search a word only in a collapsed block).
- **Sources:** our design.
- **Baseline:** no rule covers a search inside a collapsed block at commit 37105ab.
- **Arabic and RTL:** The search follows the reader's own direction.

### DSG-21102 A collapsed block and the page's outline

- **Parent / sub-features:** child of DSG-21100, children DSG-21102.1 (the outline), DSG-21102.2 (the reader), DSG-21102.3 (limits)
- **What it does:** Keeps a collapsed block's heading in the page's outline and never shows an outline entry that leads nowhere.
- **Rules and edge cases:**
  - 1. A collapsed block's heading stays in the page's outline, on the rule in DSG-14500.
  - 2. The app never hides an outline entry because its block is collapsed.
  - 3. A reader who picks the entry opens the block and lands on its heading.
  - 4. The app never shows the outline with fewer entries for the reader who collapsed a block.
  - 5. A block whose heading the reader collapsed still counts toward the outline's own numbering, on the rule in DSG-19802.
  - 6. The app never reorders the outline because a block is collapsed.
  - 7. The app never shows the collapse inside the outline entry's own text.
- **Data:** none.
- **API and events:** none.
- **UI:** the outline; states: entry for a collapsed block.
- **Repo placement:** `apps/web/src/lib/query-keys.ts` for the page's cache; the outline in `apps/web/src/components`.
- **Dependencies:** DSG-21100.
- **Acceptance:**
  - [ ] Entry kept.
  - [ ] Picking it opens the block.
  - [ ] Count unchanged.
  - [ ] Order unchanged.
  - [ ] Text unchanged.
- **Test plan:** unit (outline with a collapsed block), manual script (collapse a heading and use the outline).
- **Sources:** our design.
- **Baseline:** no rule covers the outline and a collapsed block at commit 37105ab.
- **Arabic and RTL:** The outline follows the page's direction.

### DSG-21103 A collapsed block in a copy or a printout

- **Parent / sub-features:** child of DSG-21100, children DSG-21103.1 (the copy), DSG-21103.2 (the reader), DSG-21103.3 (limits)
- **What it does:** Copies and prints a collapsed block in full, and never passes a reader's own collapse on to anyone else.
- **Rules and edge cases:**
  - 1. A copy of a page holds the block's whole text and the app never copies a block collapsed.
  - 2. A printed page shows the block's whole text, on the rule in DSG-20104.
  - 3. The app never prints the sign that says there is more.
  - 4. A block the reader copied keeps its own first line and its own place in the copy.
  - 5. The app never copies the reader's collapsed state into a page they share, on the rule in DSG-21100.
  - 6. A page exported with a collapsed block exports the whole block, on the rule in DSG-17802.
  - 7. The app never leaves a blank space in the copy where a collapsed block was.
- **Data:** the page's own content.
- **API and events:** none.
- **UI:** the page; states: copied, printed.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the blocks; the print path in `apps/web/src/components`.
- **Dependencies:** DSG-21100.
- **Acceptance:**
  - [ ] Copy holds the text.
  - [ ] Print holds the text.
  - [ ] No sign printed.
  - [ ] Nothing carried to others.
  - [ ] No blank space.
- **Test plan:** unit (copy of a collapsed block), manual script (print a page with a collapsed block).
- **Sources:** our design.
- **Baseline:** no rule covers copying or printing a collapsed block at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### DSG-21104 A block that opens collapsed for a reader

- **Parent / sub-features:** child of DSG-21100, children DSG-21104.1 (the block), DSG-21104.2 (the reader), DSG-21104.3 (limits)
- **What it does:** Shows a reader a long block closed until they open it, and never hides a short block behind the same control.
- **Rules and edge cases:**
  - 1. A block longer than a set number of lines opens closed and the app never shows the whole of it at once.
  - 2. A block at or under that number of lines opens in full and the app never shows the control on it.
  - 3. The app never counts the closed block as unread and never shows the reader a count of blocks they have not opened.
  - 4. The reader's own open state stays while they read the page and the app never closes the block again on its own.
  - 5. The app never applies this to a block the page's author marked as short.
  - 6. A reader who opens a closed block sees it in full and the app never shows it in two steps.
  - 7. The app never shows a closed block to a guest in a different way, on the rule in DSG-21100.
- **Data:** the reader's own open state.
- **API and events:** none.
- **UI:** the page; states: closed, open.
- **Repo placement:** `apps/web/app/globals.css` for the closed block's height; `packages/db/src/repos/canvas.ts` for the blocks.
- **Dependencies:** DSG-21100.
- **Acceptance:**
  - [ ] Long block closed.
  - [ ] Short block in full.
  - [ ] No unread count.
  - [ ] Stays open.
  - [ ] Guest sees the same.
- **Test plan:** unit (closed by length), manual script (open a page with a long block).
- **Sources:** our design.
- **Baseline:** no rule covers a block that opens closed at commit 37105ab.
- **Arabic and RTL:** The closed height follows the page's direction and never cuts a line in half.
